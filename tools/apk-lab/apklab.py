#!/usr/bin/env python3
"""apk-lab: decompile, analyze, rebuild and sign Android APKs.

Needs Python 3.9+ and a JDK. The engines (apktool, jadx, apksig) are downloaded
once, at pinned versions checked by SHA-256 against deps.lock.json.
"""
import argparse
import hashlib
import http.client
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import analyzer
import zipalign

HERE = Path(__file__).resolve().parent
HOME = Path(os.environ.get("APKLAB_HOME") or Path.home() / ".apk-lab")
MIN_JAVA = 11
CENTRAL = "https://repo1.maven.org/maven2/"
CENTRAL_MIRROR = "https://maven-central.storage-download.googleapis.com/maven2/"


class LabError(Exception):
    """An expected failure, shown without a traceback."""


def say(message):
    print(message, file=sys.stderr, flush=True)


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(1 << 20):
            digest.update(chunk)
    return digest.hexdigest()


# --- engines ---------------------------------------------------------------

def download(url, target, expected):
    """Fetch a pinned file. The checksum decides, so a mirror is as good as the original."""
    target.parent.mkdir(parents=True, exist_ok=True)
    part = target.with_name(f"{target.name}.{os.getpid()}.part")
    sources = [url]
    if url.startswith(CENTRAL):
        sources.append(CENTRAL_MIRROR + url[len(CENTRAL):])
    error = None
    try:
        # Every error is retried, 404 too: Maven Central sometimes sends it for files that exist.
        for attempt in range(3):
            for source in sources:
                try:
                    request = urllib.request.Request(source, headers={"User-Agent": "apk-lab"})
                    with urllib.request.urlopen(request, timeout=60) as response, open(part, "wb") as f:
                        shutil.copyfileobj(response, f)
                except (OSError, http.client.HTTPException) as e:
                    error = str(e)
                    continue
                if sha256(part) == expected:
                    os.replace(part, target)
                    return
                error = "checksum mismatch"
            if attempt < 2:
                time.sleep(2 + 6 * attempt)
        raise LabError(f"cannot download {url}: {error}")
    finally:
        part.unlink(missing_ok=True)


def classpath(engine):
    lock = json.loads((HERE / "deps.lock.json").read_text("utf-8"))
    jars = {HOME / "jars" / f"{jar['sha256'][:12]}-{jar['url'].rsplit('/', 1)[1]}": jar for jar in lock[engine]}
    missing = {target: jar for target, jar in jars.items() if not target.exists()}
    if missing:
        say(f"downloading {engine} ({len(missing)} files, first use only)")
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(lambda item: download(item[1]["url"], item[0], item[1]["sha256"]), missing.items()))
    return os.pathsep.join(map(str, jars))


def jdk_tool(name):
    home = os.environ.get("JAVA_HOME")
    found = (home and shutil.which(name, path=str(Path(home) / "bin"))) or shutil.which(name)
    if not found:
        raise LabError(f"'{name}' was not found: install a JDK ({MIN_JAVA} or newer), "
                       "for example from https://adoptium.net, or set JAVA_HOME")
    return found


def check_java():
    text = subprocess.run([jdk_tool("java"), "-version"], capture_output=True, text=True).stderr
    m = re.search(r'version "(?:1\.)?(\d+)', text)
    if m and int(m.group(1)) < MIN_JAVA:
        raise LabError(f"Java {m.group(1)} is too old; {MIN_JAVA} or newer is needed")


def run_engine(engine, main, args, **kwargs):
    # stdout stays free for apk-lab's own results.
    kwargs.setdefault("stdout", sys.stderr)
    return subprocess.run([jdk_tool("java"), "-cp", classpath(engine), main, *map(str, args)], **kwargs)


def apktool(*args):
    if run_engine("apktool", "brut.apktool.Main", args).returncode:
        raise LabError("apktool failed; its message is above")


def signer(*args, env=None):
    result = run_engine("apksig", str(HERE / "Signer.java"), args, env={**os.environ, **(env or {})},
                        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode:
        lines = [l for l in result.stderr.splitlines() if l and not l.startswith("Picked up ")]
        raise LabError("signing tool: " + "\n".join(lines))
    return result.stdout


# --- helpers ---------------------------------------------------------------

def check_apk(path):
    if not path.is_file():
        raise LabError(f"no such file: {path}")
    try:
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
    except zipfile.BadZipFile:
        raise LabError(f"{path} is not an APK (not a zip file)") from None
    if "AndroidManifest.xml" not in names:
        inner = [n for n in names if n.endswith(".apk")]
        if inner:
            raise LabError(f"{path} is a bundle of split APKs. Unzip it and use the base one: {', '.join(inner[:8])}")
        raise LabError(f"{path} has no AndroidManifest.xml, so it is not an APK")


def find_project(path):
    for candidate in (path, path / "project"):
        if (candidate / "apktool.yml").is_file():
            return candidate
    raise LabError(f"{path} is not a decompiled project (no apktool.yml)")


def decode(apk, target):
    say(f"decoding {apk.name} with apktool")
    apktool("d", apk, "-o", target, "-p", HOME / "framework")


def signature_of(apk):
    info = {"verified": False, "v1": False, "v2": False, "v3": False, "certificates": [], "errors": []}
    try:
        output = signer("verify", apk)
    except LabError as e:
        info["errors"].append(str(e))
        return info
    for line in output.splitlines():
        key, _, value = line.partition("=")
        if key in ("verified", "v1", "v2", "v3"):
            info[key] = value == "true"
        elif key == "subject":
            info["certificates"].append({"subject": value})
        elif key in ("sha256", "expires"):
            info["certificates"][-1][key] = value
        elif key == "error":
            info["errors"].append(value)
    return info


def make_report(project, apk=None):
    say("analyzing")
    try:
        report = analyzer.analyze(project)
    except ValueError as e:
        raise LabError(str(e)) from e
    if apk:
        report["file"] = {"name": apk.name, "size": apk.stat().st_size, "sha256": sha256(apk)}
        analyzer.add_signature(report, signature_of(apk))
    return report


def write_json(path, report):
    path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", "utf-8")


def debug_keystore():
    path = HOME / "debug.keystore"
    if not path.exists():
        say(f"creating a debug key in {path}")
        HOME.mkdir(parents=True, exist_ok=True)
        result = subprocess.run(
            [jdk_tool("keytool"), "-genkeypair", "-keystore", str(path), "-storetype", "PKCS12",
             "-storepass", "android", "-alias", "androiddebugkey", "-keyalg", "RSA", "-keysize", "2048",
             "-validity", "10950", "-dname", "CN=Android Debug,O=Android,C=US"],
            capture_output=True, text=True)
        if result.returncode:
            raise LabError(f"keytool failed: {result.stdout}{result.stderr}")
        path.chmod(0o600)
    return path


def align_and_sign(source, output, args):
    if args.keystore:
        keystore, alias = args.keystore, args.alias or ""
        if not keystore.is_file():
            raise LabError(f"no such keystore: {keystore}")
        if "APKLAB_KS_PASS" not in os.environ:
            raise LabError("set the keystore password in the APKLAB_KS_PASS environment variable")
        env = {}
    else:
        keystore, alias = debug_keystore(), "androiddebugkey"
        env = {"APKLAB_KS_PASS": "android", "APKLAB_KEY_PASS": "android"}
    output.parent.mkdir(parents=True, exist_ok=True)
    # Finish in a temporary folder beside the output, so a failure never leaves a broken APK there.
    with tempfile.TemporaryDirectory(prefix=".apklab-", dir=output.parent) as tmp:
        aligned, signed = Path(tmp) / "aligned.apk", Path(tmp) / "signed.apk"
        say("aligning and signing")
        try:
            zipalign.align(source, aligned)
        except zipalign.AlignError as e:
            raise LabError(f"cannot align the APK: {e}") from e
        signer("sign", aligned, signed, keystore, alias, env=env)
        signature = signature_of(signed)
        if not signature["verified"]:
            raise LabError("the signed APK does not verify: " + "; ".join(signature["errors"]))
        if wrong := zipalign.misaligned(signed):
            raise LabError(f"the signed APK is not aligned: {wrong[:5]}")
        os.replace(signed, output)
    print(output)
    say("done. Install it with: adb install -r " + str(output))


# --- commands --------------------------------------------------------------

def cmd_setup(args):
    check_java()
    for engine in ("apktool", "jadx", "apksig"):
        classpath(engine)
    say(f"ready; everything is in {HOME}")


def cmd_decompile(args):
    check_apk(args.apk)
    out = args.output or Path(args.apk.stem + "-src")
    if out.exists() and (not out.is_dir() or any(out.iterdir())):
        if not args.force:
            raise LabError(f"{out} already exists; use --force to replace it (your edits there would be lost)")
        if not (out / "project" / "apktool.yml").is_file():
            raise LabError(f"{out} was not made by apk-lab, so --force will not delete it")
        shutil.rmtree(out)
    out.mkdir(parents=True, exist_ok=True)
    decode(args.apk, out / "project")
    if not args.no_java:
        say("decompiling to Java with jadx")
        result = run_engine("jadx", "jadx.cli.JadxCLI", ["--no-res", "-d", out / "java", args.apk])
        if not any((out / "java").rglob("*.java")):
            say("warning: jadx produced no Java code")
        elif result.returncode:
            say("warning: jadx could not fully decompile some classes; they carry comments saying so")
    report = make_report(out / "project", args.apk)
    write_json(out / "report.json", report)
    (out / "report.txt").write_text(analyzer.render(report), "utf-8")
    print(out)
    say(f"edit {out / 'project'}, then run: apklab.py build {out}")


def cmd_analyze(args):
    if args.target.is_dir():
        report = make_report(find_project(args.target))
    else:
        check_apk(args.target)
        with tempfile.TemporaryDirectory(prefix="apklab-") as tmp:
            decode(args.target, Path(tmp) / "project")
            report = make_report(Path(tmp) / "project", args.target)
    if args.json:
        write_json(args.json, report)
    print(analyzer.render(report), end="")


def cmd_build(args):
    project = find_project(args.project)
    root = project.parent if project != args.project else project
    output = args.output or root.with_name(root.resolve().name + "-rebuilt.apk")
    with tempfile.TemporaryDirectory(prefix="apklab-") as tmp:
        unsigned = Path(tmp) / "unsigned.apk"
        say("building with apktool")
        apktool("b", project, "-o", unsigned, "-p", HOME / "framework",
                *(["--debuggable"] if args.debuggable else []))
        align_and_sign(unsigned, output, args)


def cmd_sign(args):
    check_apk(args.apk)
    align_and_sign(args.apk, args.output or args.apk.with_name(args.apk.stem + "-signed.apk"), args)


def main(argv=None):
    parser = argparse.ArgumentParser(prog="apklab.py", description=__doc__.split("\n")[0])
    commands = parser.add_subparsers(dest="command", required=True)

    def command(name, function, text):
        sub = commands.add_parser(name, help=text, description=text)
        sub.set_defaults(function=function)
        return sub

    def signing(sub):
        sub.add_argument("-o", "--output", type=Path, help="APK to write")
        sub.add_argument("--keystore", type=Path,
                         help="your keystore (password in APKLAB_KS_PASS, and APKLAB_KEY_PASS if the key has "
                              "its own); default: a local debug key")
        sub.add_argument("--alias", help="key in the keystore, when it has several")

    command("setup", cmd_setup, "download the engines now (otherwise they download on first use)")
    sub = command("decompile", cmd_decompile, "turn an APK into an editable project, Java code and a report")
    sub.add_argument("apk", type=Path)
    sub.add_argument("-o", "--output", type=Path, help="folder to write (default: <apk name>-src)")
    sub.add_argument("--no-java", action="store_true", help="skip the Java code (faster)")
    sub.add_argument("-f", "--force", action="store_true", help="replace an earlier decompile")
    sub = command("analyze", cmd_analyze, "report on an APK or a decompiled project")
    sub.add_argument("target", type=Path)
    sub.add_argument("--json", type=Path, help="also write the report as JSON")
    sub = command("build", cmd_build, "rebuild a decompiled project into a signed, installable APK")
    sub.add_argument("project", type=Path)
    sub.add_argument("--debuggable", action="store_true", help="make the rebuilt app debuggable")
    signing(sub)
    sub = command("sign", cmd_sign, "align and sign an existing APK")
    sub.add_argument("apk", type=Path)
    signing(sub)

    args = parser.parse_args(argv)
    try:
        args.function(args)
    except LabError as e:
        say(f"error: {e}")
        return 1
    except KeyboardInterrupt:
        return 130
    return 0


if __name__ == "__main__":
    sys.exit(main())
