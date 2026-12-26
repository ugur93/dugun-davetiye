# apk-lab

Decompile an Android APK, analyze it, edit it, and build it back into a signed APK you can install.

Needs Python 3.9+ and a JDK, 11 or newer ([Adoptium](https://adoptium.net) has one). Works on Linux, macOS and
Windows. The engines (about 80 MB) download on first use into `~/.apk-lab`: [apktool](https://apktool.org) for
decoding and rebuilding, [jadx](https://github.com/skylot/jadx) for Java code, and Google's apksig for signing.
Their versions and checksums are pinned in `deps.lock.json`.

```sh
python3 apklab.py decompile app.apk      # writes app-src/
python3 apklab.py build app-src          # writes app-src-rebuilt.apk, aligned and signed
adb install -r app-src-rebuilt.apk
```

| Command | What it does |
| --- | --- |
| `decompile app.apk` | Editable project, Java code and report. `--no-java` is faster |
| `analyze app.apk` | Prints the report only. Also takes a decompiled folder. `--json file` saves it as JSON |
| `build app-src` | Rebuilds, aligns, signs and verifies. `--debuggable` lets you attach a debugger |
| `sign app.apk` | Aligns and signs an APK you already have |
| `setup` | Downloads the engines ahead of time |

## What to edit

- `app-src/project/` is what gets rebuilt: `AndroidManifest.xml`, `res/` (texts, layouts, images), `assets/`, and the
  code as `smali*/`.
- `app-src/java/` is **for reading only**. Decompiled Java is close to the original but rarely compiles, so code
  changes go in the matching smali file: `java/sources/com/x/Main.java` is `project/smali*/com/x/Main.smali`.
- Version and minimum Android version are in `project/apktool.yml`.

## What the report covers

App identity and signature, permissions, components other apps can reach, risky settings (debuggable, HTTP traffic,
user CA certificates, backups), risky code (disabled TLS checks, weak ciphers, runtime code loading), keys and tokens
left in the app, known libraries, native libraries and URLs. It is a pattern search: treat findings as places to look.

## Signing

By default APKs are signed with a debug key created in `~/.apk-lab/debug.keystore`. For your own key:

```sh
export APKLAB_KS_PASS='...'        # and APKLAB_KEY_PASS if the key has its own password
python3 apklab.py build app-src --keystore my.jks --alias mykey
```

Only the original key gives the original signature, so:

- Android will not install a rebuilt app over the original. Uninstall the original first (this deletes its data).
- Apps that check their own signature, and Google sign-in or Maps keys tied to it, may stop working.

## Limits

- Split bundles (`.xapk`, `.apks`, `.apkm`) are not handled: unzip them and use the base APK. The rebuilt base may
  need its splits, which must then be signed with the same key (`sign`).
- Flutter, React Native and Unity apps keep most of their logic outside smali, in `lib/` or `assets/`.

Only change and share apps you own or have permission to work on.

## Tests

`python3 -m unittest discover -s tests` builds a small sample app and takes it through the whole cycle.
