"""python3 -m unittest discover -s tests   (from tools/apk-lab; downloads the engines on first use)"""
import contextlib
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import apklab
import zipalign

# A tiny app, written as an apktool project, with one of each problem the analyzer looks for.
AWS_KEY = "AKIA" + "ABCDEFGHIJKLMNOP"
SAMPLE = {
    "apktool.yml": """version: 3.0.3
apkFileName: sample.apk
usesFramework:
  ids:
  - 1
sdkInfo:
  minSdkVersion: 21
  targetSdkVersion: 34
versionInfo:
  versionCode: 7
  versionName: 1.2.3
doNotCompress:
- resources.arsc
- so
""",
    "AndroidManifest.xml": """<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.example.sample">
  <uses-permission android:name="android.permission.INTERNET"/>
  <uses-permission android:name="android.permission.CAMERA"/>
  <application android:label="@string/app_name" android:debuggable="true"
      android:networkSecurityConfig="@xml/net">
    <activity android:name=".Main" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
    <service android:name=".Open" android:exported="true"/>
    <service android:name=".Guarded" android:exported="true" android:permission="com.example.PERM"/>
    <receiver android:name=".Closed" android:exported="false"/>
    <provider android:name=".Data" android:authorities="com.example.sample.data" android:exported="true"
        android:readPermission="com.example.PERM"/>
  </application>
</manifest>
""",
    "res/values/strings.xml": f"""<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="app_name">Before</string>
  <string name="key">{AWS_KEY}</string>
</resources>
""",
    "res/xml/net.xml": """<?xml version="1.0" encoding="utf-8"?>
<network-security-config><base-config cleartextTrafficPermitted="true"/></network-security-config>
""",
    "smali/com/example/sample/Main.smali": """.class public Lcom/example/sample/Main;
.super Landroid/app/Activity;

.method public constructor <init>()V
    .locals 0
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V
    return-void
.end method

.method public greeting()Ljava/lang/String;
    .locals 1
    const-string v0, "https://api.example.com/v1"
    return-object v0
.end method
""",
    "smali/com/example/sample/TrustAll.smali": """.class public Lcom/example/sample/TrustAll;
.super Ljava/lang/Object;
.implements Ljavax/net/ssl/X509TrustManager;
.implements Ljavax/net/ssl/HostnameVerifier;

.method public checkClientTrusted([Ljava/security/cert/X509Certificate;Ljava/lang/String;)V
    .locals 0
    return-void
.end method

.method public checkServerTrusted([Ljava/security/cert/X509Certificate;Ljava/lang/String;)V
    .locals 0
    return-void
.end method

.method public getAcceptedIssuers()[Ljava/security/cert/X509Certificate;
    .locals 1
    const/4 v0, 0x0
    return-object v0
.end method

.method public verify(Ljava/lang/String;Ljavax/net/ssl/SSLSession;)Z
    .locals 1
    const/4 v0, 0x1
    return v0
.end method
""",
    "smali/com/example/sample/Checked.smali": """.class public Lcom/example/sample/Checked;
.super Ljava/lang/Object;

.method public checkServerTrusted([Ljava/security/cert/X509Certificate;Ljava/lang/String;)V
    .locals 1
    new-instance v0, Ljava/security/cert/CertificateException;
    invoke-direct {v0}, Ljava/security/cert/CertificateException;-><init>()V
    throw v0
.end method
""",
    "lib/arm64-v8a/libdemo.so": "not really a library",
}


def run(*args):
    """Run a command; returns (exit code, stdout, apk-lab's messages)."""
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), mock.patch.object(apklab, "say", lambda m: err.write(m + "\n")), \
            open(os.devnull, "w") as null, mock.patch.object(sys, "stderr", null):
        code = apklab.main([str(a) for a in args])
    return code, out.getvalue(), err.getvalue()


class RoundTrip(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.dir = Path(folder.name)
        project = cls.dir / "sample"
        for name, text in SAMPLE.items():
            (project / name).parent.mkdir(parents=True, exist_ok=True)
            (project / name).write_text(text, "utf-8")
        cls.apk = cls.dir / "sample.apk"
        cls.src = cls.dir / "src"
        for command in (["build", project, "-o", cls.apk], ["decompile", cls.apk, "-o", cls.src]):
            code, _, err = run(*command)
            assert code == 0, err
        cls.report = json.loads((cls.src / "report.json").read_text("utf-8"))

    def test_edit_survives_rebuild(self):
        strings = self.src / "project/res/values/strings.xml"
        strings.write_text(strings.read_text("utf-8").replace("Before", "After"), "utf-8")
        smali = self.src / "project/smali/com/example/sample/Main.smali"
        smali.write_text(smali.read_text("utf-8").replace("api.example.com", "new.example.com"), "utf-8")
        rebuilt, again = self.dir / "rebuilt.apk", self.dir / "again"
        self.assertEqual(run("build", self.src, "-o", rebuilt)[0], 0)
        self.assertEqual(run("decompile", rebuilt, "-o", again)[0], 0)
        self.assertIn(">After<", (again / "project/res/values/strings.xml").read_text("utf-8"))
        self.assertIn("new.example.com", (again / "java/sources/com/example/sample/Main.java").read_text("utf-8"))
        signature = json.loads((again / "report.json").read_text("utf-8"))["signature"]
        self.assertTrue(signature["verified"] and signature["v1"] and signature["v2"] and signature["v3"])

    def test_library_is_page_aligned(self):
        self.assertEqual(zipalign.misaligned(self.apk), [])
        with zipfile.ZipFile(self.apk) as z:
            info = z.getinfo("lib/arm64-v8a/libdemo.so")
        self.assertEqual(info.compress_type, zipfile.ZIP_STORED)
        text = SAMPLE["lib/arm64-v8a/libdemo.so"].encode()
        self.assertEqual(self.apk.read_bytes().index(text) % 16384, 0)

    def test_app_facts(self):
        r = self.report
        self.assertEqual((r["package"], r["version_name"], r["version_code"]), ("com.example.sample", "1.2.3", "7"))
        self.assertEqual((r["min_sdk"], r["target_sdk"]), (21, 34))
        self.assertEqual([p["name"] for p in r["permissions"] if p["sensitive"]], ["android.permission.CAMERA"])
        self.assertIn("https://api.example.com/v1", r["urls"])
        self.assertEqual(r["native_libs"], {"arm64-v8a": ["libdemo.so"]})

    def test_findings(self):
        found = {f["title"]: f for f in self.report["findings"]}
        for title in ("App is debuggable", "Unencrypted HTTP traffic is allowed", "Accepts any TLS host name",
                      "Signed with a debug certificate", "AWS access key id in the app"):
            self.assertIn(title, found)
        trust = found["Accepts any TLS certificate (empty checkServerTrusted)"]
        self.assertEqual(trust["count"], 1)
        self.assertIn("TrustAll.smali", trust["places"][0])
        # The launcher, the guarded service and the closed receiver are fine.
        self.assertEqual(found["Exported service that any app can reach"]["places"], ["com.example.sample.Open"])
        # A read permission alone leaves writing open.
        self.assertIn("Exported provider that any app can reach", found)
        self.assertNotIn(AWS_KEY, json.dumps(self.report))

    def test_changed_apk_fails_the_signature_check(self):
        broken = self.dir / "broken.apk"
        broken.write_bytes(self.apk.read_bytes())
        with zipfile.ZipFile(broken, "a") as z:
            z.writestr("assets/extra.txt", "x")
        self.assertFalse(apklab.signature_of(broken)["verified"])

    def test_own_keystore(self):
        store = self.dir / "own.keystore"
        subprocess.run([apklab.jdk_tool("keytool"), "-genkeypair", "-keystore", store, "-storepass", "secret-pass",
                        "-alias", "mine", "-keyalg", "RSA", "-dname", "CN=Me"], check=True, capture_output=True)
        out = self.dir / "own.apk"
        with mock.patch.dict(os.environ, {"APKLAB_KS_PASS": "wrong-pass"}):
            self.assertEqual(run("sign", self.apk, "-o", out, "--keystore", store)[0], 1)
        self.assertFalse(out.exists())
        with mock.patch.dict(os.environ, {"APKLAB_KS_PASS": "secret-pass"}):
            self.assertEqual(run("sign", self.apk, "-o", out, "--keystore", store)[0], 0)
        self.assertEqual(apklab.signature_of(out)["certificates"][0]["subject"], "CN=Me")

    def test_existing_output_is_protected(self):
        self.assertIn("already exists", run("decompile", self.apk, "-o", self.src)[2])
        other = self.dir / "other"
        other.mkdir()
        (other / "mine.txt").write_text("keep")
        self.assertIn("will not delete", run("decompile", self.apk, "-o", other, "--force")[2])
        self.assertTrue((other / "mine.txt").exists())


class BadInput(unittest.TestCase):
    def test_messages(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "text.apk").write_text("hello")
            with zipfile.ZipFile(tmp / "app.xapk", "w") as z:
                z.writestr("base.apk", "x")
            for args, message in ((["analyze", tmp / "none.apk"], "no such file"),
                                  (["analyze", tmp / "text.apk"], "not an APK"),
                                  (["decompile", tmp / "app.xapk"], "bundle of split APKs"),
                                  (["build", tmp], "not a decompiled project")):
                code, _, err = run(*args)
                self.assertEqual(code, 1)
                self.assertIn(message, err)


if __name__ == "__main__":
    unittest.main()
