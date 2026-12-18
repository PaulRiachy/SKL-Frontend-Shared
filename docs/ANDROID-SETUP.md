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

## ✅ Part A was completed on 2026-12-07 (by Claude). Part B for Student was completed in C03 the same day
- **Installed:** `platforms;android-37.0`, `build-tools;37.0.0`, `emulator` 37.3.10, and `system-images;android-36;google_apis_playstore;x86_64`. All SDK licenses were accepted.
  - The platform folder is named `android-37.0`. C03 confirmed that Gradle finds it for `compileSdk 37` without help.
- **Environment:** `ANDROID_HOME` was set for the user. The `emulator` and `cmdline-tools\latest\bin` folders were added to the user PATH (open a new terminal to pick them up). `git config --global core.longpaths true` was set.
- **Acceleration:** `emulator -accel-check` reports "WHPX is installed and usable". **No admin step or reboot is needed**, so skip §A5.
- **AVD:** `SKL_Pixel7_API36` (Pixel 7 profile, 3 GB RAM, 6 GB data, keyboard, GPU on, Play Store on). It boots in about 70 s as `emulator-5554` on Android 16.
- **Not done (optional):** Android Studio (§A9) and Defender exclusions (§A9).
- **Phone (C03):** Samsung Galaxy A54 `SM-A546E`, serial `RRCWA00ENVP`, Android 17, arm64-v8a. USB debugging is authorised. Run `adb -s RRCWA00ENVP reverse tcp:8081 tcp:8081` after every reconnect.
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

> **Done for Student in C03 (2026-12-07).** The snippets below are the versions that actually worked. For C23 and C29, the fastest route is to **copy the config files from `SKL-Frontend-Student`** (§B9).
> Deviations from the first draft of this guide, found in C03:
> 1. `init --title` is ignored, so you set the display name yourself (B3).
> 2. `init --package-name` puts the Kotlin files in a single folder literally named `java/com/lb.edu.alarz.skl.student/`. Move them to `java/lb/edu/alarz/skl/student/` (B3).
> 3. `init` sets the npm `name` to the package id. Rename it to `skl-frontend-student` (B3).
> 4. **The `run-android` Metro check is broken for paths with spaces.** The CLI compares Metro's URL-encoded `X-React-Native-Project-Root` (`Apex%20Internship`) with the raw path, then offers port 8082, which fails without a TTY. Always start Metro yourself; the run scripts pass `--no-packager` (B4, B7).
> 5. Metro needs `extraNodeModules` for react and react-native (ARCHITECTURE §2 lists it; the first draft's snippet missed it) (B6).
> 6. Babel `module-resolver` needs `extensions: ['.ts', '.tsx', …]`; its defaults have no TS extensions, so `@skl/shared/...` did not resolve (B6).
> 7. **TypeScript, ESLint and Jest can't resolve `react-native` from files in `../SKL-Frontend-Shared`** (no `node_modules` above them, and react-native exposes its types only through `exports`, which tsconfig `paths` ignores). Fix: `scripts/link-shared.js` makes `../SKL-Frontend-Shared/node_modules` a **junction** to the app's `node_modules`. It is gitignored, needs no admin rights, and runs from `postinstall`/`prestart`/`pretypecheck`/`prelint`/`pretest`. Realpaths are identical, so there is still one React, and Metro still blocks that folder (B6).
> 8. tsconfig excludes `shared` (the stale submodule copy in link mode), and Jest ignores `<rootDir>/shared/` in link mode (B6).
> 9. ESLint 8 skips files outside its cwd, so `npm run lint` is `node scripts/lint.js` (cwd = the parent folder, app config) (B6).
> 10. Jest: `SafeAreaProvider` renders nothing without the library's mock. gesture-handler needs its `jestSetup`, and react-native-config needs a mock (B7).
> 11. `react-native-mmkv` 4 needs `react-native-nitro-modules` (B7).
> 12. Build times in C03: the template's first build took **26 min**, mostly Maven downloads at about 0.5 MB/s. It isn't hung while `~\.gradle\.tmp\gradle_download*bin` keeps growing. The rebuild with all B7 native libraries took **15m 42s** on the emulator (x86_64; C++ for nitro, worklets, reanimated, gesture-handler, mmkv and screens). The first phone build took **7m 24s** (arm64-v8a, a second ABI). After that only changed modules rebuild.

### B1. Generate the RN project in a temp folder
The app repo already has `.git`, `CLAUDE.md`, `README.md` and the `shared` submodule, and `init` wants an empty folder, so generate the project elsewhere and copy it in.
```powershell
$tmp = Join-Path $env:TEMP 'skl-init'; New-Item -ItemType Directory -Force $tmp | Out-Null
Set-Location $tmp
npx.cmd --yes @react-native-community/cli@latest init SklStudent `
  --version 0.88.2 `
  --package-name lb.edu.alarz.skl.student `
  --title "Al-Arz Student" `
  --skip-git-init --skip-install --pm npm
```
`--package-name` works (namespace and applicationId are correct), but see B3 for the folder layout. `--title` has no effect.

### B2. Copy the project into the repo and install
```powershell
$repo = 'D:\Programming\Apex Internship\School Project\Frontend Repos\SKL-Frontend-Student'
robocopy "$tmp\SklStudent" $repo /E /XD node_modules .git /XF README.md   # keep the repo's README. Exit code 1 or 3 = OK (<8)
Set-Location $repo
npm.cmd install
Remove-Item -Recurse -Force $tmp
```
`android/build.gradle` of the 0.88.2 template: buildTools 37.0.0, compileSdk 37, targetSdk 36, minSdk 24, NDK 27.1.12297006, Kotlin 2.2.0. All of these are installed (§A3). The installed platform folder is named `android-37.0`, and Gradle found it without help.

### B3. Android adjustments
1. **JDK 17 for Gradle.** Create `android/gradle/gradle-daemon-jvm.properties` containing `toolchainVersion=17` (§A2). Verified: the daemon runs from `~\.gradle\jdks\eclipse_adoptium-17…` while `JAVA_HOME` stays on 25.
2. **`android/local.properties`.** It is gitignored by the template. Create it:
   ```properties
   sdk.dir=C:/Users/TT/AppData/Local/Android/Sdk
   cmake.dir=C:/Users/TT/AppData/Local/Android/Sdk/cmake/3.31.6
   ```
   `cmake.dir` 3.31.6 avoids the Windows "build.ninja still dirty" loop with Reanimated and new-architecture C++ builds.
3. **Package, folder and names. `init` gets these wrong:**
   - Move `android/app/src/main/java/com/lb.edu.alarz.skl.student/*` (one folder whose name contains dots) to `android/app/src/main/java/lb/edu/alarz/skl/student/`, then delete `java/com`. The `package lb.edu.alarz.skl.student` lines are already correct.
   - `android/app/src/main/res/values/strings.xml`: set `app_name` to `Al-Arz Student`.
   - `app.json`: set `"displayName": "Al-Arz Student"`. Keep `"name": "SklStudent"`, the registered component name that `MainActivity` uses.
   - `package.json`: set `"name": "skl-frontend-student"`. init writes the package id there.
   - `android/app/build.gradle` already has `namespace` and `applicationId` set to `lb.edu.alarz.skl.student`.
4. **Gradle memory.** In `android/gradle.properties`, set `org.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=768m`. Keep `newArchEnabled=true`, `hermesEnabled=true` and the template's `edgeToEdgeEnabled=true`, `android.builtInKotlin=false` and `android.newDsl=false`.
5. **.gitignore.** The template already ignores `local.properties` and `*.keystore` (except `debug.keystore`). Append:
   ```
   # SKL
   .env
   .env.live
   android/app/google-services.json
   postman/*.local.*
   ```
   **Firebase (C39):** `google-services.json` must contain a client for the app's own `applicationId`. Use `Frontend Repos/google-services (6).json`, which has all three ids, renamed to `google-services.json`. With a file that lacks the id, the build stops with "No matching client found for package name" (ADR-048).

   The rest of the push setup is committed in each app: the `google-services` plugin, `firebase.json` (auto-init off, default channel and colour), `ic_notification.xml`, `colors.xml` and the manifest entries. A fresh clone only needs the json file; `google-services.json.example` shows its shape. **Test token:** mock builds log `[push] token …` after sign-in (`adb logcat -s ReactNativeJS`). Apps that were force-stopped in Android settings receive no pushes.

### B4. First run (before any SKL code)
Terminal 1:
```powershell
npm.cmd start
```
Terminal 2:
```powershell
emulator -avd SKL_Pixel7_API36          # or plug in the phone
npm.cmd run android -- --active-arch-only --no-packager --device emulator-5554
```
- **Pass `--no-packager`** (deviation 4). Without it the CLI says "Another process is running on port 8081" even though our Metro is the one running, and then it stops at a prompt. The `android*` scripts from B7 already include it.
- The first build can take a long time (26 min in C03 because of downloads). Each new ABI or new native lib adds a C++ build (see deviation 12). `--active-arch-only` builds only the ABI of the connected device.
- **Phone and emulator both connected:** always pass `--device <serial>` (`adb devices`).
- **Success** means the RN welcome screen appears. Press `r` in Metro to reload and `d` to open the dev menu. Metro in a non-interactive shell has no key commands; use `adb shell input keyevent 82` for the dev menu.

### B5. The shared package
The submodule was added when the app repos were created (`git submodule add https://github.com/PaulRiachy/SKL-Frontend-Shared shared`). On a fresh clone, run `git submodule update --init`.

In the canonical clone `../SKL-Frontend-Shared` (never in `./shared`):
- `package.json`: `@skl/shared`, private, `main`/`types` = `src/index.ts`, and `peerDependencies` = the **exact pinned versions** from ADR-004. `npm run check:peers` in each app compares its installed versions against this list.
- `tsconfig.json` is for the editor only. It extends `./node_modules/@react-native/typescript-config/tsconfig.json` (through the junction, deviation 7).
- `.gitignore` must contain `node_modules` **without** a trailing slash, because git sees the junction as a link, not a folder.
- `src/index.ts` exports the public API. Since C04 it exports the theme, `Text`, `Icon` and the temporary `ThemeGallery` (`src/dev/`, removed in C08).

### B6. Wire local link mode (ARCHITECTURE §2)
Copy these files from `SKL-Frontend-Student`; they are role-agnostic.

`shared-path.js` (app root) exports a plain path string. Link mode means the path lies outside the app:
```js
const fs = require('fs');
const path = require('path');
const sibling = path.resolve(__dirname, '../SKL-Frontend-Shared');
const submodule = path.resolve(__dirname, 'shared');
module.exports = fs.existsSync(path.join(sibling, 'src')) ? sibling : submodule;
```
`metro.config.js`:
```js
const appModules = path.resolve(__dirname, 'node_modules');
const config = {
  watchFolders: [sharedRoot],
  resolver: {
    nodeModulesPaths: [appModules],                       // shared has no deps: ONE React
    extraNodeModules: {
      react: path.join(appModules, 'react'),
      'react-native': path.join(appModules, 'react-native'),
    },
    blockList: [/SKL-Frontend-Shared[\\/]node_modules[\\/].*/, /[\\/]shared[\\/]node_modules[\\/].*/],
  },
};
module.exports = mergeConfig(getDefaultConfig(__dirname), config);
```
`babel.config.js` (`npm.cmd i -D --save-exact babel-plugin-module-resolver@5.0.3`):
```js
plugins: [
  ['module-resolver', {
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],   // required: the defaults have no TS extensions
    alias: { '@skl/shared': path.join(sharedRoot, 'src') },
  }],
  'react-native-worklets/plugin',                          // MUST stay last (added in B7)
],
```
`tsconfig.json`:
```json
{
  "extends": "@react-native/typescript-config",
  "compilerOptions": {
    "strict": true,
    "paths": { "@skl/shared/*": ["../SKL-Frontend-Shared/src/*", "./shared/src/*"] }
  },
  "include": ["**/*.ts", "**/*.tsx", "../SKL-Frontend-Shared/src/**/*"],
  "exclude": ["**/node_modules", "**/Pods", "shared"]
}
```
Don't add a `"*": ["./node_modules/*"]` path to make shared files resolve. It breaks every `exports`-only package (react-native) for the app too. The junction below is the fix.

`scripts/link-shared.js` creates the junction `../SKL-Frontend-Shared/node_modules` → `<app>/node_modules` (`fs.symlinkSync(target, link, 'junction')`). It does nothing in submodule mode, refuses to touch a real folder, and re-targets the junction when you switch to another app. package.json hooks:
```json
"postinstall": "node scripts/link-shared.js",
"prestart": "node scripts/link-shared.js",
"pretypecheck": "node scripts/link-shared.js",
"prelint": "node scripts/link-shared.js",
"pretest": "node scripts/link-shared.js"
```
`jest.config.js`:
```js
const isLinkMode = path.relative(__dirname, sharedRoot).startsWith('..');
const sharedSrc = path.join(sharedRoot, 'src');
module.exports = {
  preset: '@react-native/jest-preset',
  roots: ['<rootDir>', sharedSrc],                       // shared tests run in the app
  modulePaths: ['<rootDir>/node_modules'],
  moduleNameMapper: {
    '^@skl/shared/(.*)$': `${sharedSrc}/$1`,
    // C04: lucide's exports give Jest the .mjs build; map deep icon imports to the CJS build
    '^lucide-react-native/icons/(.*)$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js',
  },
  modulePathIgnorePatterns: isLinkMode ? ['<rootDir>/shared/'] : [],
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: ['node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|nitro-core|lucide-react-native|@gorhom|@tanstack)/)'],
};
```
**ESLint.** `.eslintrc.js` extends `@react-native`. It adds the CONVENTIONS hex-colour ban (`no-restricted-syntax` on `#rgb[a]`/`#rrggbb[aa]` literals, switched off under `**/theme/**`) and unanchored `ignorePatterns` (`node_modules/`, `shared/`, `android/`, `ios/`, `coverage/`, `vendor/`).
`npm run lint` = `node scripts/lint.js`. That script runs the ESLint API with cwd = the parent folder, `useEslintrc: false`, `overrideConfigFile` = the app's `.eslintrc.js`, and `resolvePluginsRelativeTo` = the app. It lints the app and `sharedRoot/src`, and `-- --fix` works.

**Smoke test** (C03; since C04 the smoke screen is the theme gallery):
1. `../SKL-Frontend-Shared/src/index.ts` exports `ThemeGallery`.
2. `App.tsx` renders `<ThemeGallery initialRole={APP_ROLE} />` (imported from `'@skl/shared/index'`) inside `SafeAreaProvider`.
3. Reload, then edit a label in `src/dev/ThemeGallery.tsx`. The app hot-reloads.
4. Run `npm.cmd run typecheck`, `npm.cmd run lint` and `npm.cmd test`.

Metro caches resolution. After changing metro, babel or the alias, restart with `npm.cmd run start:reset`.

### B7. Install the core native libraries (C03 scope), then rebuild
Exact versions (ADR-004). `@react-native/new-app-screen` is only used by the template's welcome screen; remove it.
```powershell
npm.cmd uninstall @react-native/new-app-screen
npm.cmd i --save-exact @react-navigation/native@7.5.3 @react-navigation/native-stack@7.21.2 @react-navigation/drawer@7.14.6 `
  react-native-screens@4.31.0 react-native-safe-area-context@5.11.1 react-native-gesture-handler@3.5.1 `
  react-native-reanimated@4.8.1 react-native-worklets@0.14.1 react-native-svg@15.16.2 `
  react-native-mmkv@4.3.2 react-native-nitro-modules@0.37.2 react-native-keychain@11.0.0 `
  react-native-config@1.7.2 @gorhom/bottom-sheet@5.2.14 @tanstack/react-query@5.108.6
npm.cmd i -D --save-exact semver@7.8.6
```
- Add `'react-native-worklets/plugin'` as the **last** Babel plugin.
- In `android/app/build.gradle`, right after `apply plugin: "com.facebook.react"`, add: `apply from: project(':react-native-config').projectDir.getPath() + "/dotenv.gradle"`. namespace = applicationId, so `build_config_package` isn't needed.
- `App.tsx`: wrap everything in `<GestureHandlerRootView style={{flex: 1}}>` (via `StyleSheet`), then `<SafeAreaProvider>`.
- `jest.setup.js` (listed in `setupFiles`): `require('react-native-gesture-handler/jestSetup')`; `jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default)`; a `react-native-config` mock that returns the `.env.mock` values; and (C04) an in-memory `react-native-mmkv` mock (`createMMKV`), because Nitro's native module throws under Jest. Copy it from the Student app.
- Create `.env.mock`, `.env.hybrid`, `.env.live` (`APP_ROLE`, `API_MODE`, `API_BASE_URL`, `MOCK_SCENARIO`) and a `*.example` copy of each. `.env.live` is gitignored.
- Scripts (npm runs them through cmd.exe, so `set X=..&&` works. The build log shows `Reading env from: .env.mock`):
  ```json
  "android": "react-native run-android --active-arch-only --no-packager",
  "android:mock": "set ENVFILE=.env.mock&& react-native run-android --active-arch-only --no-packager",
  "android:hybrid": "set ENVFILE=.env.hybrid&& react-native run-android --active-arch-only --no-packager",
  "start": "react-native start",
  "start:reset": "react-native start --reset-cache",
  "typecheck": "tsc --noEmit",
  "lint": "node scripts/lint.js",
  "test": "jest",
  "check:peers": "node scripts/check-peers.js",
  "shared:sync": "node scripts/shared-sync.js"
  ```
  Run on a given device with `npm.cmd run android:mock -- --device <serial>`.
- **Fonts (C04).** Copy `react-native.config.js` from the Student app (`assets: [<sharedRoot>/assets/fonts]`), then run `npx.cmd react-native-asset`. It copies the TTFs into `android/app/src/main/assets/fonts` and adds them to the iOS project and Info.plist. Run it again when the fonts change, then rebuild.
- Native libraries need a **full rebuild** (`npm.cmd run android:mock`); a Metro reload is not enough. Restart Metro with `start:reset` after the Babel change.
- Install the other libraries with the module card that needs them (ADR-004 lists which). Fewer native libs early means faster builds.
- Before adding any library, check its peer range against RN 0.88 (`npm view <pkg> peerDependencies`). Then add it to ADR-004 **and** to the shared `package.json` peers.

**Scripts** (copy them from Student):
- `scripts/shared-sync.js`: refuses if `../SKL-Frontend-Shared` is dirty or unpushed, runs `git submodule update --init --remote shared`, then stages `shared`.
- `scripts/check-peers.js`: compares the shared peers with the app's installed versions using semver.
- `scripts/link-shared.js`: B6.
- `scripts/lint.js`: B6.

### B8. "Setup done" checklist for an app
- [ ] It runs on the **emulator** and on the **phone** (`adb -s <serial> reverse tcp:8081 tcp:8081`).
- [ ] `@skl/shared` hot-reloads from `../SKL-Frontend-Shared`.
- [ ] `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test` and `npm.cmd run check:peers` pass.
- [ ] `git status` shows no `local.properties`, `.env`, `.env.live`, keystores (except `debug.keystore`) or `google-services.json`.
- [ ] The app's `CLAUDE.md` "Commands" and "Scaffold recipe" sections are filled in (the Student app records the recipe for the others).

### B9. Parent and Teacher: what differs
| | Student | Parent | Teacher |
|---|---|---|---|
| init name | `SklStudent` | `SklParent` | `SklTeacher` |
| `--package-name` | `lb.edu.alarz.skl.student` | `lb.edu.alarz.skl.parent` | `lb.edu.alarz.skl.teacher` |
| display name (`strings.xml` `app_name`, `app.json` `displayName`) | Al-Arz Student | Al-Arz Parent | Al-Arz Teacher |
| Kotlin folder after the B3 move | `java/lb/edu/alarz/skl/student` | `java/lb/edu/alarz/skl/parent` | `java/lb/edu/alarz/skl/teacher` |
| npm `name` | `skl-frontend-student` | `skl-frontend-parent` | `skl-frontend-teacher` |
| `APP_ROLE` (`src/config.ts`, `.env.*`) | student | parent | teacher |
| Card | C03 | C23 | C29 |

Everything else is identical. The three apps install side by side on one device because their package names differ.
**Copy these files from the Student app** rather than retyping them:
- `shared-path.js`, `metro.config.js`, `babel.config.js`, `tsconfig.json`, `jest.config.js`, `jest.setup.js`, `.eslintrc.js`
- `scripts/*.js`, `.env.*` (change `APP_ROLE`), `android/gradle/gradle-daemon-jvm.properties`, `android/local.properties`
- the B3 `.gitignore` lines and the npm `scripts` block

`android:*` scripts always need Metro started first (`--no-packager`).

---

## Part C: daily workflow

```powershell
# 1. device
emulator -avd SKL_Pixel7_API36            # or: plug in phone → adb reverse tcp:8081 tcp:8081
# 2. Metro (terminal 1, inside the app folder). ALWAYS start it yourself: the run scripts use --no-packager (§B4)
npm.cmd start
# 3. build + install (terminal 2). Only needed after native changes or a fresh clone
npm.cmd run android:mock -- --device emulator-5554     # phone: --device <serial> (adb devices)
```

| Task | How |
|---|---|
| Reload JS | `r` in Metro, or double-tap `R` on the emulator |
| Dev menu | `d` in Metro, `Ctrl+M` on the emulator, or `adb shell input keyevent 82` |
| JS logs | they appear in the Metro terminal; or React Native DevTools (`j` in Metro) |
| Native logs | `adb logcat *:S ReactNative:V ReactNativeJS:V AndroidRuntime:E` |
| Clear Metro cache | `npm.cmd run start:reset` |
| Clean native build | `cd android; .\gradlew.bat clean; cd ..` then rebuild |
| Uninstall app | `adb uninstall lb.edu.alarz.skl.student` |
| Clear app data | `adb shell pm clear lb.edu.alarz.skl.student` |
| Talk to a local backend later | emulator: `http://10.0.2.2:5000`; phone: `adb reverse tcp:5000 tcp:5000`, then `http://localhost:5000` |
| Second Metro (two apps at once) | `npm.cmd start -- --port 8082`, then `npm.cmd run android -- --port 8082` and `adb reverse tcp:8082 tcp:8082`. Remember: `../SKL-Frontend-Shared/node_modules` points at whichever app last ran `link-shared` (versions are equal when `check:peers` passes) |

---

## Part D: testing tools (set up in C09, ADR-014)

- **Jest + React Native Testing Library 14** (`npm.cmd test`). RNTL v14 is async (`await render(...)`) and runs on
  `test-renderer` 1.3. New render tests use shared `test-utils/renderWithProviders`.
- **Detox 20** (Android only on Windows). No global CLI: the app scripts call it.
  - Build once per native change: `npm.cmd run e2e:build` (emulator, x86_64) or `npm.cmd run e2e:build:phone` (arm64-v8a).
    The build bakes in `.env.mock`. A warm rebuild takes under a minute; after new native libs, ~8 min.
  - Run: start Metro (`npm.cmd start`), then `npm.cmd run e2e:android` (AVD `SKL_Pixel7_API36`, §A6) or `npm.cmd run e2e:phone`.
    The 5 auth flows take ~2.5 min on the emulator, ~1.5 min on the phone. Failure screenshots and logs land in `e2e/artifacts/` (gitignored).
  - Detox turns animations off on the device. Reanimated then warns "Reduced motion" on every launch; the app silences
    LogBox when it gets launch args, because the warning toast covered the drawer's Log out row and ate the tap.
  - Gotchas met in C09:
    - `'gradlew.bat' is not recognized`: cmd may not search the current folder; the config calls `.\gradlew.bat`.
    - `:react-native-keychain:compileDebugAndroidTestKotlin` fails: a root `assembleAndroidTest` builds every library's
      own tests. The config builds `:app:assembleDebug :app:assembleAndroidTest` only.
    - npm blocks the detox and esbuild install scripts. Fine on Windows: detox's only builds iOS frameworks.
    - Phone only: `adb.EXE: failed to stat Repos\...app-debug.apk`. For attached devices Detox runs a local
      `adb install` that splits the path on spaces. `e2e:build:phone` copies the APKs to `%TEMP%\skl-detox\<app>`
      (`scripts/detox-stage-apks.js`; override with `SKL_DETOX_APK_DIR`) and the phone config installs from there.
    - A flow that changes the layout direction (`launch({ language: 'ar' })`, or the next test going back to LTR)
      restarts the app once at boot; Detox reports a disconnect and `e2e/helpers.ts` `launch()` relaunches.
    - Samsung phones with a Secure Folder show `Shell does not have permission to access user 151` during uninstall:
      harmless, Detox carries on.
- **Storybook RN 11**: `npm.cmd run storybook` (Metro in Storybook mode), then open the app as usual. Stop the normal Metro
  first, or run Storybook on another port: `npm.cmd run storybook -- --port 8082`.
  - The **emulator** loads JS from `10.0.2.2:8081` (the host), so `adb reverse` does not redirect it. For another port,
    open the dev menu (Ctrl+M) → *Change Bundle Location* → `10.0.2.2:8082`. A **phone** uses `localhost` + `adb reverse`.
  - Light/Dark and EN/FR/AR are in the bar above every story. AR restarts the app into real RTL (still in Storybook).
  - The choice is saved like a Settings change; `adb shell pm clear lb.edu.alarz.skl.<role>` resets everything.
- **Postman:** install the desktop app. The collection is generated from the endpoint registry in C07 (`npm.cmd run postman:export`). Import `postman/SKL.postman_collection.json` and the environment files.

---

## Part E: standalone APK for demos (from the exercise)

```powershell
cd android
.\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
# → android/app/build/outputs/apk/release/app-release.apk  (install: adb install -r <apk>)
```
- Student: `npm.cmd run apk:mock` does this with `.env.mock` (C22). The first release build took 26 min, later ones 3–6 min; about 46 MB.
- A shared-only change rebuilds the JS bundle too: `android/app/build.gradle` lists the shared `src` as an input of the bundle task (C25; before that Gradle packaged the old bundle).
- It replaces the debug build on the phone. To go back: `npm.cmd run android:mock -- --device <serial>`.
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
| `run-android` says "Another process is running on port 8081. Use port 8082 instead?" while **our** Metro runs | CLI bug with spaces in the path (it compares a URL-encoded project root). Pass `--no-packager` (the `android*` scripts do) (§B4) |
| tsc/ESLint: `Cannot find module 'react-native'` in a `../SKL-Frontend-Shared/src` file | The junction is missing. Run `node scripts/link-shared.js` (it also runs before start, typecheck, lint and test) (§B6) |
| Jest/Babel: `Could not resolve "...SKL-Frontend-Shared\src/index"` | `module-resolver` needs `extensions: ['.ts', '.tsx', …]` (§B6) |
| Jest renders nothing inside `SafeAreaProvider` | Mock it with `react-native-safe-area-context/jest/mock` in `jest.setup.js` (§B7) |
| First Gradle build seems stuck at `processDebugNavigationResources` | It's downloading `react-android`/Hermes. Watch `~\.gradle\.tmp\gradle_download*bin` grow (§B, deviation 12) |
| Detox on the emulator: every test fails with "Failed to run application on the device"; logcat shows `SoLoaderDSONotFoundError: couldn't find DSO to load: libreactnative.so` (lib dir `arm64`) | The last Detox build was the **phone** (arm64) build, which overwrote the APK in `android/app/build`. Run `npm.cmd run e2e:build` (x86_64) again before `e2e:android` (seen in C12) |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | `adb uninstall <package>` and rebuild |
| `Unable to resolve module @skl/shared/...` | Run `npm.cmd start -- --reset-cache`. Check that `shared-path.js` resolves, and that the Babel alias and Metro `watchFolders` are set (§B6) |
| `Invalid hook call` / two copies of React | Shared resolved its own `react`. `../SKL-Frontend-Shared/node_modules` must be the **junction** to the app (never a real folder), and Metro needs `nodeModulesPaths`, `extraNodeModules` and `blockList` (§B6) |
| Reanimated: "worklets plugin" or "native part not initialized" | The worklets Babel plugin must be last. Reset the Metro cache, then do a full native rebuild |
| Emulator very slow, or "x86 emulation requires hardware acceleration" | §A5 (WHPX), and close other VMs. A cold boot (`-no-snapshot-load`) helps |
| Gradle build out of memory | Raise `org.gradle.jvmargs` (§B3) and close the emulator during the very first build |
| `react-native-config` values are `undefined` | Check the `dotenv.gradle` line (§B7). Run with `ENVFILE` set, then do a full rebuild (values are compiled in) |
