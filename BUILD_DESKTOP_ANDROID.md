# Building Utopia for Windows (`.exe`) and Android (`.apk`) with Tauri v2

This repository includes a ready-to-build **Tauri v2** setup (`src-tauri/`, `package.json`, and `scripts/prepare-tauri-dist.mjs`).  
It does not affect GitHub Pages or Docker — `scripts/prepare-tauri-dist.mjs` stages only the web game assets (`index.html`, `js/`, `assets/`) into `dist/` during each Tauri build.

---

## 1. One-Time Setup (PowerShell in `Z:\Utopia`)

```powershell
cd Z:\Utopia
git pull origin main
npm install
```

*(If you already use global `cargo tauri`, you can run `cargo tauri ...` directly instead of `npm run tauri:...`.)*

---

## 2. Build Windows `.exe` & Installer

```powershell
npm run tauri:build
```

Outputs:
- **Standalone `.exe`:** `src-tauri\target\release\utopia.exe`
- **Windows installers:**
  - `src-tauri\target\release\bundle\nsis\Utopia_0.2.2_x64-setup.exe`
  - `src-tauri\target\release\bundle\msi\Utopia_0.2.2_x64_en-US.msi`

To preview live on Windows before bundling:
```powershell
npm run tauri:dev
```

---

## 3. Build Android `.apk`

Make sure `JAVA_HOME`, `ANDROID_HOME`, and `NDK_HOME` are set and your Rust Android targets are installed (`rustup target add aarch64-linux-android armv7-linux-androideabi`).

### First time only (generates `src-tauri/gen/android`):
```powershell
npm run tauri:android:init
```

### Build the `.apk`:
```powershell
npm run tauri:android:build
```
*(Or for a fast debug APK to sideload onto your phone without setting up a release keystore:)*
```powershell
npx tauri android build --apk --debug
```

Outputs:
- **Universal release APK:** `src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-unsigned.apk`
- **Universal debug APK (ready to install directly on your phone):** `src-tauri\gen\android\app\build\outputs\apk\universal\debug\app-universal-debug.apk`
