"""Static analysis of a project decoded by apktool (manifest, resources, smali)."""
import re
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

A = "{http://schemas.android.com/apk/res/android}"
LEVELS = ["high", "medium", "low", "info"]

SENSITIVE_PERMISSIONS = {
    "READ_CALENDAR", "WRITE_CALENDAR", "CAMERA", "READ_CONTACTS", "WRITE_CONTACTS", "GET_ACCOUNTS",
    "ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "ACCESS_BACKGROUND_LOCATION", "RECORD_AUDIO",
    "READ_PHONE_STATE", "READ_PHONE_NUMBERS", "CALL_PHONE", "ANSWER_PHONE_CALLS", "READ_CALL_LOG",
    "WRITE_CALL_LOG", "PROCESS_OUTGOING_CALLS", "BODY_SENSORS", "SEND_SMS", "RECEIVE_SMS", "READ_SMS",
    "RECEIVE_MMS", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE", "MANAGE_EXTERNAL_STORAGE",
    "READ_MEDIA_IMAGES", "READ_MEDIA_VIDEO", "READ_MEDIA_AUDIO", "BLUETOOTH_SCAN", "BLUETOOTH_CONNECT",
    "NEARBY_WIFI_DEVICES", "ACTIVITY_RECOGNITION", "POST_NOTIFICATIONS",
    "SYSTEM_ALERT_WINDOW", "REQUEST_INSTALL_PACKAGES", "QUERY_ALL_PACKAGES", "WRITE_SETTINGS",
    "BIND_ACCESSIBILITY_SERVICE", "BIND_DEVICE_ADMIN", "BIND_NOTIFICATION_LISTENER_SERVICE",
    "PACKAGE_USAGE_STATS",
}

SDKS = {
    "com/google/firebase/analytics": "Firebase Analytics",
    "com/google/firebase/crashlytics": "Firebase Crashlytics",
    "com/google/firebase/messaging": "Firebase Cloud Messaging",
    "com/google/android/gms/ads": "Google Ads",
    "com/facebook/appevents": "Facebook App Events",
    "com/facebook/ads": "Meta Audience Network",
    "com/adjust/sdk": "Adjust",
    "com/appsflyer": "AppsFlyer",
    "com/amplitude": "Amplitude",
    "com/mixpanel": "Mixpanel",
    "com/unity3d/ads": "Unity Ads",
    "com/unity3d/player": "Unity engine",
    "com/applovin": "AppLovin",
    "com/onesignal": "OneSignal",
    "com/yandex/metrica": "Yandex AppMetrica",
    "io/appmetrica": "AppMetrica",
    "com/huawei/hms": "Huawei Mobile Services",
    "io/sentry": "Sentry",
    "io/flutter": "Flutter",
    "com/facebook/react": "React Native",
    "org/apache/cordova": "Cordova",
    "okhttp3": "OkHttp",
    "retrofit2": "Retrofit",
    "com/squareup/picasso": "Picasso",
    "com/bumptech/glide": "Glide",
    "kotlin": "Kotlin",
    "androidx/compose": "Jetpack Compose",
}

SECRETS = [
    ("Google API key", re.compile(r"\bAIza[0-9A-Za-z_\-]{35}")),
    ("AWS access key id", re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("GitHub token", re.compile(r"\bgh[pousr]_[0-9A-Za-z]{36}\b")),
    ("Slack token", re.compile(r"\bxox[abprs]-[0-9A-Za-z\-]{10,}")),
    ("Stripe live key", re.compile(r"\b[sr]k_live_[0-9A-Za-z]{16,}")),
    ("Private key", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")),
]

URL = re.compile(r"https?://[A-Za-z0-9\[][^\s\"'<>\\`|^{}]*")
# Namespaces and documentation hosts that are identifiers, not endpoints.
NOT_ENDPOINTS = ("schemas.android.com", "www.w3.org", "ns.adobe.com", "schemas.xmlsoap.org", "xml.org",
                 "xmlpull.org", "java.sun.com", "xml.apache.org", "schemas.microsoft.com")

# (level, title, pattern) searched in each smali file.
CODE_PATTERNS = [
    ("high", "WebView continues after TLS certificate errors",
     re.compile(r"Landroid/webkit/SslErrorHandler;->proceed\(")),
    ("medium", "WebView lets file:// pages read any origin",
     re.compile(r"->setAllowUniversalAccessFromFileURLs\(")),
    ("medium", "Weak cipher (DES, RC4 or ECB mode)",
     re.compile(r'const-string(?:/jumbo)? [vp]\d+, "(?:(?:DES|DESede|RC4|ARCFOUR)(?:/[^"]*)?|AES/ECB/[^"]*)"')),
    ("info", "Exposes Java objects to WebView JavaScript", re.compile(r"->addJavascriptInterface\(")),
    ("info", "Loads code at runtime (DexClassLoader)",
     re.compile(r"Ldalvik/system/(?:InMemory)?DexClassLoader;-><init>\(")),
    ("info", "Runs system commands",
     re.compile(r"Ljava/lang/Runtime;->exec\(|Ljava/lang/ProcessBuilder;->start\(")),
]

METHOD = re.compile(r"^\.method [^\n]*?(\S+)\n(.*?)^\.end method", re.M | re.S)
TRUST_CHECK = "checkServerTrusted([Ljava/security/cert/X509Certificate;Ljava/lang/String;)V"
HOST_CHECK = "verify(Ljava/lang/String;Ljavax/net/ssl/SSLSession;)Z"
RETURN_TRUE = re.compile(r"const/4 ([vp]\d+), 0x1 return \1")

TEXT_ASSETS = {".json", ".xml", ".properties", ".txt", ".js", ".html", ".htm", ".yml", ".yaml",
               ".cfg", ".conf", ".ini", ".env", ".pem", ".key"}
MAX_TEXT = 5 * 1024 * 1024
MAX_PLACES = 10


def read_apktool_yml(path):
    """The nested scalar values of apktool.yml, as {'sdkInfo.minSdkVersion': '21', ...}."""
    values, section = {}, ""
    if not path.is_file():
        return values
    for line in path.read_text("utf-8", "replace").splitlines():
        m = re.match(r"( *)([A-Za-z]+): ?(.*)$", line)
        if not m:
            continue
        indent, key, value = m.groups()
        value = value.strip().strip("'\"")
        if not indent:
            section = key
            values[key] = value
        else:
            values[f"{section}.{key}"] = value
    return values


def to_int(value):
    try:
        return int(value, 0)
    except (TypeError, ValueError):
        return None


def _instructions(body):
    """A method body as one line, without directives, annotations and blank lines."""
    body = re.sub(r"\.annotation.*?\.end annotation", "", body, flags=re.S)
    lines = (line.strip() for line in body.splitlines())
    return " ".join(line for line in lines if line and line[0] not in ".:#")


class Analysis:
    def __init__(self, project):
        self.root = Path(project)
        self.findings = {}
        self.urls = {}

    def add(self, level, title, place=None):
        entry = self.findings.setdefault((level, title), {"count": 0, "places": []})
        entry["count"] += 1
        if place and place not in entry["places"] and len(entry["places"]) < MAX_PLACES:
            entry["places"].append(place)

    def run(self):
        manifest = self.root / "AndroidManifest.xml"
        try:
            self.manifest = ET.parse(manifest).getroot()
        except (OSError, ET.ParseError) as e:
            raise ValueError(f"cannot read {manifest}: {e}") from e
        report = self._app()
        report["permissions"] = self._permissions()
        report["components"] = self._components(report["target_sdk"])
        self._application(report)
        report["code"] = self._code()
        self._text_files()
        report["native_libs"] = self._native()
        report["urls"] = dict(sorted(self.urls.items()))
        report["findings"] = [
            {"level": level, "title": title, **data}
            for (level, title), data in sorted(self.findings.items(), key=lambda f: LEVELS.index(f[0][0]))]
        return report

    def _app(self):
        yml = read_apktool_yml(self.root / "apktool.yml")
        sdk = self.manifest.find("uses-sdk")
        sdk = sdk.attrib if sdk is not None else {}
        min_sdk = to_int(yml.get("sdkInfo.minSdkVersion") or sdk.get(A + "minSdkVersion")) or 1
        target = to_int(yml.get("sdkInfo.targetSdkVersion") or sdk.get(A + "targetSdkVersion")) or min_sdk
        return {
            "package": self.manifest.get("package"),
            "version_name": yml.get("versionInfo.versionName") or self.manifest.get(A + "versionName"),
            "version_code": yml.get("versionInfo.versionCode") or self.manifest.get(A + "versionCode"),
            "min_sdk": min_sdk,
            "target_sdk": target,
        }

    def _permissions(self):
        names = {p.get(A + "name") for tag in ("uses-permission", "uses-permission-sdk-23")
                 for p in self.manifest.iter(tag)} - {None}
        return [{"name": n, "sensitive": n.startswith("android.permission.")
                 and n.rsplit(".", 1)[1] in SENSITIVE_PERMISSIONS} for n in sorted(names)]

    def _components(self, target):
        app = self.manifest.find("application")
        result = []
        for node in app if app is not None else []:
            if node.tag not in ("activity", "activity-alias", "service", "receiver", "provider"):
                continue
            filters = node.findall("intent-filter")
            exported = node.get(A + "exported")
            if exported is not None:
                is_exported = exported == "true"
            elif node.tag == "provider":
                is_exported = target < 17
            else:
                is_exported = bool(filters)
            permission = node.get(A + "permission") or app.get(A + "permission")
            if node.tag == "provider":
                # Guarded only when both directions are.
                read = node.get(A + "readPermission") or permission
                write = node.get(A + "writePermission") or permission
                permission = f"{read} / {write}" if read and write and read != write else (read and write)
            launcher = any(c.get(A + "name") == "android.intent.category.LAUNCHER"
                           for f in filters for c in f.findall("category"))
            links = sorted({f"{d.get(A + 'scheme')}://{d.get(A + 'host', '')}"
                            for f in filters for d in f.findall("data") if d.get(A + "scheme")})
            name = node.get(A + "name", "?")
            if name.startswith("."):
                name = self.manifest.get("package", "") + name
            result.append({"type": node.tag, "name": name, "exported": is_exported,
                           "permission": permission, "launcher": launcher, "links": links})
            if is_exported and not permission and not launcher:
                level = "medium" if node.tag == "provider" else "low"
                self.add(level, f"Exported {node.tag} that any app can reach", name)
        return result

    def _application(self, report):
        app = self.manifest.find("application")
        if app is None:
            return
        target = report["target_sdk"]
        if app.get(A + "debuggable") == "true":
            self.add("high", "App is debuggable")
        if app.get(A + "allowBackup") != "false":
            self.add("low", "App data can be backed up (allowBackup is not false)")
        config = app.get(A + "networkSecurityConfig", "")
        config_file = self.root / "res" / (config.lstrip("@") + ".xml") if config.startswith("@xml/") else None
        if config_file and config_file.is_file():
            self._network_config(config_file)
        elif app.get(A + "usesCleartextTraffic", "true" if target < 28 else "false") == "true":
            self.add("medium", "Unencrypted HTTP traffic is allowed", "AndroidManifest.xml")
        if report["min_sdk"] < 24:
            self.add("low", f"Runs on old Android versions (minSdk {report['min_sdk']}) that trust user CA certificates")

    def _network_config(self, path):
        place = path.relative_to(self.root).as_posix()
        try:
            config = ET.parse(path).getroot()
        except ET.ParseError:
            return
        for tag in ("base-config", "domain-config"):
            for node in config.iter(tag):
                if node.get("cleartextTrafficPermitted") == "true":
                    self.add("medium", "Unencrypted HTTP traffic is allowed", place)
                if any(c.get("src") == "user" for c in node.iter("certificates")):
                    self.add("medium", "Trusts user-installed CA certificates", place)

    def _scan_strings(self, text, place):
        for url in URL.findall(text):
            url = url.rstrip(".,;:)")
            host = url.split("/")[2]
            if host not in NOT_ENDPOINTS:
                self.urls.setdefault(url, place)
        for name, pattern in SECRETS:
            for m in pattern.finditer(text):
                value = m.group()
                shown = value if value.startswith("-----") else f"{value[:8]}…{value[-3:]}"
                line = text.count("\n", 0, m.start()) + 1
                self.add("medium", f"{name} in the app", f"{place}:{line} ({shown})")

    def _code(self):
        classes = short = 0
        packages, sdks = Counter(), set()
        for folder in sorted(self.root.glob("smali*")):
            for path in folder.rglob("*.smali"):
                name = path.relative_to(folder).as_posix()
                place = path.relative_to(self.root).as_posix()
                classes += 1
                short += len(path.stem.split("$")[0]) <= 2
                packages["/".join(name.split("/")[:-1][:3])] += 1
                sdks.update(label for prefix, label in SDKS.items() if name.startswith(prefix + "/"))
                self._smali(path.read_text("utf-8", "replace"), place)
        ratio = short / classes if classes else 0
        if ratio > 0.3:
            self.add("info", f"Code looks obfuscated ({ratio:.0%} of class names have 1-2 letters)")
        return {
            "classes": classes, "sdks": sorted(sdks),
            "top_packages": [{"name": p.replace("/", ".") or "(default)", "classes": n}
                             for p, n in packages.most_common(10)],
        }

    def _smali(self, text, place):
        self._scan_strings(text, place)
        for level, title, pattern in CODE_PATTERNS:
            for m in pattern.finditer(text):
                self.add(level, title, f"{place}:{text.count(chr(10), 0, m.start()) + 1}")
        if TRUST_CHECK not in text and HOST_CHECK not in text:
            return
        for m in METHOD.finditer(text):
            signature, body = m.groups()
            line = text.count("\n", 0, m.start()) + 1
            if signature == TRUST_CHECK and _instructions(body) == "return-void":
                self.add("high", "Accepts any TLS certificate (empty checkServerTrusted)", f"{place}:{line}")
            elif signature == HOST_CHECK and RETURN_TRUE.fullmatch(_instructions(body)):
                self.add("high", "Accepts any TLS host name", f"{place}:{line}")

    def _text_files(self):
        paths = list(self.root.glob("res/values*/strings.xml")) + list(self.root.glob("res/xml*/*.xml"))
        for folder in ("assets", "unknown"):
            paths += [p for p in (self.root / folder).rglob("*") if p.suffix.lower() in TEXT_ASSETS]
        for path in paths:
            if path.is_file() and path.stat().st_size <= MAX_TEXT:
                self._scan_strings(path.read_text("utf-8", "replace"), path.relative_to(self.root).as_posix())

    def _native(self):
        libs = {}
        for path in sorted(self.root.glob("lib/*/*.so")):
            libs.setdefault(path.parent.name, []).append(path.name)
        return libs


def analyze(project):
    return Analysis(project).run()


def add_signature(report, signature):
    """Merge what the signature check found into a report."""
    report["signature"] = signature
    extra = []
    if not signature["verified"]:
        extra.append({"level": "high", "title": "APK signature is missing or not valid",
                      "count": 1, "places": signature["errors"][:MAX_PLACES]})
    elif signature["v1"] and not (signature["v2"] or signature["v3"]):
        extra.append({"level": "medium", "title": "Only the old v1 signature (Janus attack, before Android 8.1)",
                      "count": 1, "places": []})
    if any("CN=Android Debug" in c["subject"] for c in signature["certificates"]):
        extra.append({"level": "medium", "title": "Signed with a debug certificate", "count": 1, "places": []})
    report["findings"] = sorted(report["findings"] + extra, key=lambda f: LEVELS.index(f["level"]))


def render(report):
    out = []

    def section(title):
        out.extend(["", title, "-" * len(title)])

    out.append(f"{report['package']}  {report['version_name']} (code {report['version_code']})")
    out.append(f"minSdk {report['min_sdk']}, targetSdk {report['target_sdk']}")
    if "file" in report:
        out.append(f"{report['file']['size'] / 1e6:.1f} MB, SHA-256 {report['file']['sha256']}")
    sig = report.get("signature")
    if sig:
        schemes = ", ".join(v for v in ("v1", "v2", "v3") if sig[v]) or "none"
        out.append(f"Signature: {'valid' if sig['verified'] else 'NOT VALID'} ({schemes})")
        out += [f"  {c['subject']}\n  SHA-256 {c['sha256']}, expires {c['expires']}" for c in sig["certificates"]]

    section("Findings")
    for f in report["findings"]:
        out.append(f"[{f['level'].upper():6}] {f['title']}" + (f"  x{f['count']}" if f["count"] > 1 else ""))
        out += [f"           {p}" for p in f["places"]]
        if f["count"] > len(f["places"]) and f["places"]:
            out.append(f"           ... {f['count'] - len(f['places'])} more")
    if not report["findings"]:
        out.append("none")

    section(f"Permissions ({len(report['permissions'])}, ! = sensitive)")
    out += [f"{'!' if p['sensitive'] else ' '} {p['name']}" for p in report["permissions"]]

    exported = [c for c in report["components"] if c["exported"]]
    section(f"Exported components ({len(exported)} of {len(report['components'])})")
    for c in exported:
        notes = ["launcher"] * c["launcher"] + c["links"] + ([f"needs {c['permission']}"] if c["permission"] else [])
        out.append(f"{c['type']:14} {c['name']}" + (f"  ({', '.join(notes)})" if notes else ""))

    code = report["code"]
    section(f"Code ({code['classes']} classes)")
    out.append("Libraries: " + (", ".join(code["sdks"]) or "none recognised"))
    out += [f"{p['classes']:6}  {p['name']}" for p in code["top_packages"]]
    for abi, libs in report["native_libs"].items():
        out.append(f"Native {abi}: {', '.join(libs)}")

    section(f"URLs ({len(report['urls'])})")
    out += [f"{url}\n    {place}" for url, place in report["urls"].items()]
    return "\n".join(out) + "\n"
