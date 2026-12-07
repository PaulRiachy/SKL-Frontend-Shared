# Android setup guide: React Native CLI (SKL apps)

This is the single reference for setting up this Windows machine, creating each SKL app and running it on an emulator or a phone.
- Part A is done **once per machine**.
- Part B is done **once per app**: Student in C03, Parent in C23, Teacher in C29.
- Parts C–F are for daily use.

> **What it builds on.** `D:\Programming\Apex Internship\React Native\ReactNative-Exercise` already builds and runs on this machine (RN 0.86.3). This guide reuses what worked there:
> - JDK 17 supplied by the Gradle daemon toolchain
> - SDK and NDK versions, and the `cmake.dir` 3.31.6 fix
> - `npm.cmd` in PowerShell
> - the release APK command
>
> On top of that it adds what SKL needs: RN 0.88, an emulator, the shared submodule with link mode, Detox, and three apps.

---

## ✅ Part A was completed on 2026-12-07 (by Claude)
- **Installed:** `platforms;android-37.0`, `build-tools;37.0.0`, `emulator` 37.3.10, and `system-images;android-36;google_apis_playstore;x86_64`. All SDK licenses were accepted.
  - The platform folder is named `android-37.0`. If Gradle can't find "android-37" in C03, let AGP auto-download it, or check the template's `compileSdk`.
- **Environment:** `ANDROID_HOME` was set for the user. The `emulator` and `cmdline-tools\latest\bin` folders were added to the user PATH (open a new terminal to pick them up). `git config --global core.longpaths true` was set.
- **Acceleration:** `emulator -accel-check` reports "WHPX is installed and usable". **No admin step or reboot is needed**, so skip §A5.
- **AVD:** `SKL_Pixel7_API36` (Pixel 7 profile, 3 GB RAM, 6 GB data, keyboard, GPU on, Play Store on). It boots in about 70 s as `emulator-5554` on Android 16.
- **Not done (optional):** Android Studio (§A9), Defender exclusions (§A9) and phone pairing (§A7: plug in the phone when you start C03).
- **JDK 17:** comes from the Gradle toolchain, already in `~\.gradle\jdks` (§A2). Each app's `gradle-daemon-jvm.properties` is created in Part B.

The table below shows the state **before** that setup.

## 0. Machine status (checked 2026-12-07)

| Item | Needed | This machine | Action |
|---|---|---|---|
| Node.js | ≥ 22.11 (RN 0.88) | 24.18.0 ✅ | — |
| npm | any recent | 12.1.0 ✅ | Use `npm.cmd` / `npx.cmd` in PowerShell (§A1) |
| JDK for Gradle | 17 | `JAVA_HOME` = JDK 25. JDK 17 is already in `~\.gradle\jdks` ✅ | Use the Gradle daemon toolchain (§A2) |
| Android SDK location | `%LOCALAPPDATA%\Android\Sdk` | ✅, `ANDROID_HOME` set | — |
| `platform-tools` on PATH | yes | ✅ | — |
| `cmdline-tools\latest` | yes | ✅ installed, ❌ not on PATH | §A4 |
| SDK Platform | **android-37** (RN 0.88 compileSdk) | android-36 only ❌ | §A3 |
| Build-Tools | **37.0.0** | 35.0.0, 36.0.0 ❌ | §A3 |
| NDK | 27.1.12297006 | ✅ | — |
| CMake | 3.22.1, plus 3.31.6 for the Windows Ninja fix | both ✅ | — |
| Android Emulator package | yes (for Detox) | ❌ | §A3 |
| System image and AVD | API 36 Google Play x86_64 | ❌ none | §A3, §A6 |
| Hypervisor (emulator acceleration) | WHPX | Hypervisor present ✅ (the feature itself is not checked) | §A5 |
| Windows long paths | enabled | `LongPathsEnabled=1` ✅ | — |
| git `core.longpaths` | true | not set ❌ | §A8 |
| Android Studio | optional (handy for Logcat and the AVD UI) | not found in standard locations | Optional (§A9) |
| RAM | 16 GB | 16 GB | Keep the AVD at 2–3 GB RAM. Close Chrome tabs during builds. |

**Versions for the SKL apps.**
- React Native **0.88.x**. 0.88.2 is the latest; its template uses Gradle 9.4.1, compileSdk 37, targetSdk 36, minSdk 24, NDK 27.1.12297006, Kotlin 2.2.0, TypeScript 6 and React 19.3.
- Reanimated 4.8 supports RN 0.87–0.89.
- If a must-have library breaks on 0.88, fall back to the latest **0.87.x** and record it in ADR-004.

---

## Part A: one-time machine setup

### A1. PowerShell and npm
PowerShell may block `npm.ps1` because of the execution policy. Always type **`npm.cmd`** and **`npx.cmd`** in PowerShell, as the exercise did. In Git Bash, plain `npm`/`npx` work.

### A2. JDK 17 without touching JAVA_HOME (recommended)
`JAVA_HOME` stays on JDK 25, which other projects may need. Each app tells the **Gradle daemon** to run on Java 17 through `android/gradle/gradle-daemon-jvm.properties`:
```properties
toolchainVersion=17
```
This is exactly what the exercise uses. Gradle finds the JDK 17 it already provisioned in `C:\Users\TT\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2`. You can also generate the file from inside `android/`:
```powershell
.\gradlew.bat updateDaemonJvm --jvm-version=17
```
**Fallback** if a tool still complains about Java 25, for example a Detox build or `react-native doctor`:
1. Install a system JDK 17 with `winget install EclipseAdoptium.Temurin.17.JDK`.
2. Point `JAVA_HOME` at it **for that terminal only**:
   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-17*'   # use the real folder name
   $env:Path = "$env:JAVA_HOME\bin;$env:Path"
   java -version   # should print 17
   ```

### A3. Install the missing SDK packages (command line)
```powershell
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$sm  = Join-Path $sdk 'cmdline-tools\latest\bin\sdkmanager.bat'
& $sm --install "platforms;android-37" "build-tools;37.0.0" "emulator" `
               "system-images;android-36;google_apis_playstore;x86_64"
& $sm --licenses          # answer y to all
& $sm --list_installed    # check
```
- Keep android-36 and build-tools 36.0.0, because the exercise app uses them.
- If `platforms;android-37` isn't available yet in your channel, check the template's `android/build.gradle` after init (§B2). Install whatever compileSdk and buildTools it names.
- The **Google Play** system image is needed for FCM push testing (C39). 36 matches targetSdk.

### A4. Environment variables (persistent, user scope)
```powershell
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
[Environment]::SetEnvironmentVariable('ANDROID_HOME', $sdk, 'User')
$userPath = [Environment]::GetEnvironmentVariable('Path','User')
foreach ($p in "$sdk\platform-tools", "$sdk\emulator", "$sdk\cmdline-tools\latest\bin") {
  if ($userPath -notlike "*$p*") { $userPath = "$userPath;$p" }
}
[Environment]::SetEnvironmentVariable('Path', $userPath, 'User')
```
Open a **new** terminal, then check:
```powershell
adb --version; emulator -version; sdkmanager --version
```

### A5. Emulator acceleration (Windows Hypervisor Platform)
Run in an **admin** PowerShell, then reboot if it was off:
```powershell
Get-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform
Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -All   # only if State = Disabled
```
Then, in a normal terminal:
```powershell
emulator -accel-check     # expect: "WHPX ... is installed and usable"
```

### A6. Create the emulator (AVD) used by Detox
```powershell
avdmanager create avd -n SKL_Pixel7_API36 -d pixel_7 `
  -k "system-images;android-36;google_apis_playstore;x86_64"
emulator -list-avds
```
Edit `%USERPROFILE%\.android\avd\SKL_Pixel7_API36.avd\config.ini`:
- `hw.ramSize=3072`
- `disk.dataPartition.size=6G`
- `hw.keyboard=yes`, so you can type with the PC keyboard

The name **`SKL_Pixel7_API36`** is what the Detox config uses (C09). Keep it.

Start it:
```powershell
emulator -avd SKL_Pixel7_API36 -netdelay none -netspeed full
# cold boot if it misbehaves:  emulator -avd SKL_Pixel7_API36 -no-snapshot-load
```

### A7. Physical phone
1. On the phone, open **Settings → About phone** and tap **Build number** 7 times. Then go to **Developer options** and turn on **USB debugging**.
   - Xiaomi/Redmi phones also need **Install via USB** and **USB debugging (Security settings)**.
2. Connect a USB **data** cable and accept the RSA prompt on the phone.
3. Check that the phone shows up with status `device`, not `unauthorized`:
   ```powershell
   adb devices
   ```
4. Every time you reconnect, run this so the phone can reach Metro:
   ```powershell
   adb reverse tcp:8081 tcp:8081
   ```
5. Optional, wireless (Android 11+): Developer options → **Wireless debugging** → Pair with code. Then run `adb pair <ip>:<pairPort>` followed by `adb connect <ip>:<port>`.

### A8. Git settings for this workspace
```powershell
git config --global core.longpaths true
git config --global core.autocrlf true     # Windows default. Gradle wrapper scripts are handled by .gitattributes
```

### A9. Optional quality-of-life
- **Android Studio** (latest stable): Logcat with filters, Layout Inspector, and the AVD and SDK UIs. Point it at the existing SDK folder; don't let it install a second SDK.
- **Windows Defender exclusions** (admin) make builds much faster. Exclude:
  - `D:\Programming\Apex Internship\School Project\Frontend Repos`
  - `%USERPROFILE%\.gradle`
  - `%LOCALAPPDATA%\Android\Sdk`
- **scrcpy** mirrors the phone screen on the PC, which is handy for demos.

### A10. Machine check (run any time)
```powershell
node -v; java -version; adb devices; emulator -list-avds
& "$env:LOCALAPPDATA\Android\Sdk\cmdline-tools\latest\bin\sdkmanager.bat" --list_installed | Select-String "platforms|build-tools|ndk|cmake|emulator|system-images"
```

---

## Part B: create an app (Student shown; Parent and Teacher differ only as in §B9)

> Prerequisite: **SKL-Frontend-Shared must have at least one pushed commit** before it can be a submodule. Commit and push the C01 docs first.

### B1. Generate the RN project in a temp folder
The app repo already has `.git` and `CLAUDE.md`, and `init` wants an empty folder, so generate the project elsewhere and copy it in.
```powershell
$tmp = Join-Path $env:TEMP 'skl-init'; New-Item -ItemType Directory -Force $tmp | Out-Null
Set-Location $tmp
npx.cmd @react-native-community/cli@latest init SklStudent `
  --version 0.88.2 `
  --package-name lb.edu.alarz.skl.student `
  --title "Al-Arz Student" `
  --skip-git-init --skip-install --pm npm
```
If `--package-name` isn't accepted by your CLI version, drop it and rename manually in B3.

### B2. Copy the project into the repo and install
```powershell
$repo = 'D:\Programming\Apex Internship\School Project\Frontend Repos\SKL-Frontend-Student'
robocopy "$tmp\SklStudent" $repo /E /XD node_modules .git   # exit code 1 = files copied OK
Set-Location $repo
npm.cmd install
Remove-Item -Recurse -Force $tmp
```
Check `android/build.gradle`. It shows compileSdk, buildTools and NDK, and they must be installed (§A3).

### B3. Android adjustments (copied from what worked in the exercise)
1. **JDK 17 for Gradle.** Create `android/gradle/gradle-daemon-jvm.properties` containing `toolchainVersion=17` (§A2).
2. **`android/local.properties`.** It is gitignored. Create it:
   ```properties
   sdk.dir=C:/Users/TT/AppData/Local/Android/Sdk
   cmake.dir=C:/Users/TT/AppData/Local/Android/Sdk/cmake/3.31.6
   ```
   `cmake.dir` 3.31.6 avoids the Windows "build.ninja still dirty" loop with Reanimated and new-architecture C++ builds.
3. **Package and name.** Check `namespace` and `applicationId` in `android/app/build.gradle` (`lb.edu.alarz.skl.student`) and `app_name` in `android/app/src/main/res/values/strings.xml` ("Al-Arz Student").
   - If init didn't rename the package, move `android/app/src/main/java/com/sklstudent/*` to `lb/edu/alarz/skl/student/` and fix the `package` lines in `MainActivity.kt` and `MainApplication.kt`.
4. **Gradle memory.** In `android/gradle.properties`, set `org.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=768m`. Keep `newArchEnabled=true` and `hermesEnabled=true`.
5. **.gitignore.** Add `.env`, `.env.live`, `android/app/google-services.json`, `*.keystore` (except `debug.keystore`) and `postman/*.local.*`.

### B4. First run (before any SKL code)
Terminal 1:
```powershell
npm.cmd start
```
Terminal 2:
```powershell
emulator -avd SKL_Pixel7_API36          # or plug in the phone
npm.cmd run android -- --active-arch-only
```
- The first build takes 5–15 minutes; later ones take about 1 minute. `--active-arch-only` builds only the ABI of the connected device.
- **Phone and emulator both connected:** run `adb devices`, then `npm.cmd run android -- --active-arch-only --device <serial>`.
- **Success** means the RN welcome screen appears. Press `r` in Metro to reload and `d` to open the dev menu.

### B5. Add the shared submodule
```powershell
git submodule add https://github.com/PaulRiachy/SKL-Frontend-Shared shared
git submodule update --init
```
The shared repo needs a minimal `package.json`. Write it in the canonical clone `../SKL-Frontend-Shared`, never in `./shared`:
```json
{ "name": "@skl/shared", "version": "0.1.0", "private": true, "main": "src/index.ts",
  "peerDependencies": { "react": "*", "react-native": "*" } }
```

### B6. Wire local link mode (ARCHITECTURE §2)
`shared-path.js` (app root):
```js
const fs = require('fs');
const path = require('path');
const sibling = path.resolve(__dirname, '../SKL-Frontend-Shared');
module.exports = fs.existsSync(path.join(sibling, 'src')) ? sibling : path.resolve(__dirname, 'shared');
```
`metro.config.js`:
```js
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');
const sharedRoot = require('./shared-path');

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  watchFolders: [sharedRoot],
  resolver: {
    // shared has no node_modules: resolve every package from the app, so there is ONE React
    nodeModulesPaths: [path.resolve(__dirname, 'node_modules')],
    blockList: [/SKL-Frontend-Shared[\\/]node_modules[\\/].*/, /[\\/]shared[\\/]node_modules[\\/].*/],
  },
});
```
`babel.config.js`. First run `npm.cmd i -D babel-plugin-module-resolver`.
```js
const path = require('path');
const sharedRoot = require('./shared-path');
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['module-resolver', { alias: { '@skl/shared': path.join(sharedRoot, 'src') } }],
    // 'react-native-worklets/plugin' MUST stay last (added with Reanimated in B7)
  ],
};
```
`tsconfig.json`. Add `paths`. The first existing path wins, so link mode works and a fresh clone falls back to the submodule.
```json
{
  "extends": "@react-native/typescript-config",
  "compilerOptions": {
    "strict": true,
    "paths": { "@skl/shared/*": ["../SKL-Frontend-Shared/src/*", "./shared/src/*"] }
  },
  "include": ["**/*.ts", "**/*.tsx", "../SKL-Frontend-Shared/src/**/*"],
  "exclude": ["node_modules", "shared/node_modules"]
}
```
`jest.config.js`. Keep the template's preset and add:
```js
const path = require('path');
const sharedRoot = require('./shared-path');
module.exports = {
  preset: '@react-native/jest-preset',            // as generated by the template
  roots: ['<rootDir>', path.join(sharedRoot, 'src')],
  moduleNameMapper: { '^@skl/shared/(.*)$': path.join(sharedRoot, 'src') + '/$1' },
  // transformIgnorePatterns: extend here when native libs ship untranspiled code
};
```
**Smoke test.**
1. Create `../SKL-Frontend-Shared/src/index.ts` exporting a `SharedHello` component.
2. Render it from `App.tsx` with `import { SharedHello } from '@skl/shared/index'`.
3. Reload. Edit the text in the shared file, and the app should hot-reload.
4. Run `npm.cmd run typecheck` (add the script `"typecheck": "tsc --noEmit"`) and `npm.cmd test`.

Metro caches resolution. After changing metro, babel or the alias, restart with `npm.cmd start -- --reset-cache`.

### B7. Install the core native libraries (C03 scope), then rebuild
```powershell
npm.cmd i @react-navigation/native @react-navigation/native-stack @react-navigation/drawer `
  react-native-screens react-native-safe-area-context react-native-gesture-handler `
  react-native-reanimated react-native-worklets react-native-svg react-native-mmkv `
  react-native-keychain react-native-config @gorhom/bottom-sheet @tanstack/react-query
```
- Add `'react-native-worklets/plugin'` as the **last** Babel plugin.
- react-native-config needs one line in `android/app/build.gradle`: `apply from: project(':react-native-config').projectDir.getPath() + "/dotenv.gradle"`.
- Create `.env.mock`, `.env.hybrid`, `.env.live` and their `*.example` files. Add the scripts:
  ```json
  "android:mock":   "set ENVFILE=.env.mock&& react-native run-android --active-arch-only",
  "android:hybrid": "set ENVFILE=.env.hybrid&& react-native run-android --active-arch-only"
  ```
- Native libraries need a **full rebuild** (`npm.cmd run android:mock`); a Metro reload is not enough.
- Install the other libraries with the module card that needs them (PDF and video in C18, SignalR in C20, Firebase in C39, and so on). Fewer native libs early means faster builds.
- Before adding any library, check its peer range against RN 0.88 (`npm view <pkg> peerDependencies`). Record the versions in ADR-004.

### B8. "Setup done" checklist for an app
- [ ] It runs on the **emulator** and on the **phone** (`adb reverse tcp:8081 tcp:8081`).
- [ ] `@skl/shared` hot-reloads from `../SKL-Frontend-Shared`.
- [ ] `npm.cmd run typecheck`, `npm.cmd run lint` and `npm.cmd test` pass.
- [ ] `git status` shows no `local.properties`, `.env`, keystores or `google-services.json` staged.
- [ ] The app's `CLAUDE.md` "Commands" and "Scaffold recipe" sections are filled in (the Student app records the recipe for the others).

### B9. Parent and Teacher: what differs
| | Student | Parent | Teacher |
|---|---|---|---|
| init name | `SklStudent` | `SklParent` | `SklTeacher` |
| `--package-name` | `lb.edu.alarz.skl.student` | `lb.edu.alarz.skl.parent` | `lb.edu.alarz.skl.teacher` |
| `--title` | Al-Arz Student | Al-Arz Parent | Al-Arz Teacher |
| `APP_ROLE` | student | parent | teacher |
| Card | C03 | C23 | C29 |

Everything else is identical. The three apps install side by side on one device because their package names differ. Copy the config files (metro, babel, tsconfig, jest, gradle-daemon-jvm, scripts) from the Student app rather than retyping them.

---

## Part C: daily workflow

```powershell
# 1. device
emulator -avd SKL_Pixel7_API36            # or: plug in phone → adb reverse tcp:8081 tcp:8081
# 2. Metro (terminal 1, inside the app folder)
npm.cmd start
# 3. build + install (terminal 2). Only needed after native changes or a fresh clone
npm.cmd run android:mock
```

| Task | How |
|---|---|
| Reload JS | `r` in Metro, or double-tap `R` on the emulator |
| Dev menu | `d` in Metro, `Ctrl+M` on the emulator, or `adb shell input keyevent 82` |
| JS logs | they appear in the Metro terminal; or React Native DevTools (`j` in Metro) |
| Native logs | `adb logcat *:S ReactNative:V ReactNativeJS:V AndroidRuntime:E` |
| Clear Metro cache | `npm.cmd start -- --reset-cache` |
| Clean native build | `cd android; .\gradlew.bat clean; cd ..` then rebuild |
| Uninstall app | `adb uninstall lb.edu.alarz.skl.student` |
| Clear app data | `adb shell pm clear lb.edu.alarz.skl.student` |
| Talk to a local backend later | emulator: `http://10.0.2.2:5000`; phone: `adb reverse tcp:5000 tcp:5000`, then `http://localhost:5000` |
| Second Metro (two apps at once) | `npm.cmd start -- --port 8082`, then `npm.cmd run android -- --port 8082` and `adb reverse tcp:8082 tcp:8082` |

---

## Part D: testing tools (set up in C09; listed here so the machine is ready)

- **Jest** comes with the template (`npm.cmd test`). React Native Testing Library is added in C09.
- **Detox** (Android only on Windows):
  - Install it as a dev dependency: `npm.cmd i -D detox`. It has no global CLI; use `npx.cmd detox`.
  - It needs the AVD `SKL_Pixel7_API36` (§A6), plus the androidTest setup Detox documents (a `DetoxTest.java`, `testBuildType`, and a network security config for cleartext to localhost).
  - Configurations: `android.emu.debug` (the AVD) and `android.att.debug` (the attached phone, matched by `adb devices` serial).
  - Run with `npx.cmd detox build -c android.emu.debug` and `npx.cmd detox test -c android.emu.debug`.
  - On the emulator, turn off animations in Developer options for stable runs. Detox handles this when it launches the emulator.
- **Postman:** install the desktop app. The collection is generated from the endpoint registry in C07 (`npm.cmd run postman:export`). Import `postman/SKL.postman_collection.json` and the environment files.

---

## Part E: standalone APK for demos (from the exercise)

```powershell
cd android
.\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
# → android/app/build/outputs/apk/release/app-release.apk  (install: adb install -r <apk>)
```
- It is signed with the debug key; that's fine for demos.
- The ENVFILE in effect at build time is baked in. Build with `$env:ENVFILE='.env.mock'` for a self-contained demo that needs no backend.
- Store-ready signing (an upload keystore) is out of scope until release.

---

## Part F: troubleshooting

| Symptom | Fix |
|---|---|
| `SDK location not found` | Check `android/local.properties` `sdk.dir` (§B3) or `ANDROID_HOME` (§A4) |
| `Unsupported class file major version 69` or other Java-version errors | The Gradle daemon isn't on 17. Check `android/gradle/gradle-daemon-jvm.properties` (§A2), or set `JAVA_HOME` to 17 for the terminal |
| `Failed to find Platform SDK with path: platforms;android-37` / build-tools 37 missing | §A3 |
| Ninja says `build.ninja` is still dirty / endless CMake re-run | `cmake.dir=…/cmake/3.31.6` in `local.properties` (§B3) |
| `Filename longer than 260 characters` / CMake object path too long | Long paths are already on. If it still happens, map a short drive: `subst S: "D:\Programming\Apex Internship\School Project\Frontend Repos"` and build from `S:\SKL-Frontend-Student`. Link mode still works because the paths are relative. |
| `npm.ps1 cannot be loaded … execution policy` | Use `npm.cmd` / `npx.cmd` |
| `adb devices` shows `unauthorized` | Unlock the phone and accept the RSA prompt. If needed, run `adb kill-server`, then `adb devices` |
| App shows "Unable to load script" / red screen on the phone | `adb reverse tcp:8081 tcp:8081`, and make sure Metro is running |
| Port 8081 already in use | Another Metro is running. Close it, or use `--port 8082` (Part C) |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | `adb uninstall <package>` and rebuild |
| `Unable to resolve module @skl/shared/...` | Run `npm.cmd start -- --reset-cache`. Check that `shared-path.js` resolves, and that the Babel alias and Metro `watchFolders` are set (§B6) |
| `Invalid hook call` / two copies of React | Shared resolved its own `react`. Make sure `../SKL-Frontend-Shared/node_modules` doesn't exist and `nodeModulesPaths` is set (§B6) |
| Reanimated: "worklets plugin" or "native part not initialized" | The worklets Babel plugin must be last. Reset the Metro cache, then do a full native rebuild |
| Emulator very slow, or "x86 emulation requires hardware acceleration" | §A5 (WHPX), and close other VMs. A cold boot (`-no-snapshot-load`) helps |
| Gradle build out of memory | Raise `org.gradle.jvmargs` (§B3) and close the emulator during the very first build |
| `react-native-config` values are `undefined` | Check the `dotenv.gradle` line (§B7). Run with `ENVFILE` set, then do a full rebuild (values are compiled in) |
