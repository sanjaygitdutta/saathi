# Saathi AI — Standalone Android App (Google Play Store Only) Guide

This project is packaged as a **standalone native Android App (`in.saathi.safetynav`)** using Capacitor — meaning **no public website is required**. The entire React/Tailwind/Leaflet UI lives directly inside your Play Store `.aab` binary, so the Welcome Screen, Dashboard, 1-Tap SOS 112/1091/181, Loud Siren, and Fake Incoming Call work **even offline**.

---

## Architecture (App-Only Play Store Setup)

1. **Android App (`.aab` uploaded to Google Play Console):**
   - Project folder: `frontend/android/`
   - Package ID: `in.saathi.safetynav`
   - Branded with Saathi AI adaptive icons (`mipmap-*`), dark `#090713` splash screen, foreground-only GPS permissions, Android hardware Back button handling, and offline mode detection.
2. **Backend API Only (No Public Frontend Website Needed):**
   - Deploy `backend/` using the included `render.yaml` (Render.com / Railway / Fly.io).
   - Automatically serves:
     - `/api/*` — Safe routes, street lighting, 24×7 Safe Havens, Saathi AI Companion, private Check-In timers, Live Trips.
     - **`/privacy`** — Ready-made HTTPS Privacy Policy URL for Google Play Console!
     - **`/track/{trip_id}`** — Lightweight live family tracker page so Mom/Didi can watch a shared walk on WhatsApp with a **"Get on Google Play"** button!

---

## 4 Steps to Upload Your Signed `.aab` to Google Play Console

### Step 1: Deploy the Backend API (Free HTTPS)
1. Push this repo to GitHub (`.gitignore` already protects keystores, `.env`, and local DBs).
2. On [Render.com](https://render.com), click **New → Blueprint** and select this repo — `render.yaml` deploys `saathi-ai-api` automatically (e.g., `https://saathi-ai-api.onrender.com`).
3. Verify:
   - `https://saathi-ai-api.onrender.com/api/health` → `{"status":"ok",...}`
   - `https://saathi-ai-api.onrender.com/privacy` → Paste this URL into **Google Play Console → App content → Privacy policy**!

### Step 2: Point the Android App to Your Live API URL
Create `frontend/.env.production` (copied from `frontend/.env.production.example`):
```env
VITE_API_BASE_URL=https://saathi-ai-api.onrender.com/api
```
Then sync the production web assets into Android:
```powershell
cd c:\Users\abcom\Desktop\Saathi\frontend
npm run android:sync
```

### Step 3: Create Your Play Store Upload Signing Key (One-Time)
```powershell
cd c:\Users\abcom\Desktop\Saathi\frontend\android
keytool -genkey -v -keystore saathi-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias saathi-upload
```
Copy `keystore.properties.example` to `keystore.properties` and fill in your password *(kept private and gitignored — back up `saathi-upload-key.jks` safely!)*:
```properties
storeFile=saathi-upload-key.jks
storePassword=YOUR_PASSWORD
keyAlias=saathi-upload
keyPassword=YOUR_PASSWORD
```

### Step 4: Build Signed `.aab` & Upload to Google Play Console
```powershell
cd c:\Users\abcom\Desktop\Saathi\frontend\android
.\gradlew.bat bundleRelease
```
Upload **`frontend/android/app/build/outputs/bundle/release/app-release.aab`** along with all 10 store graphics in **`assets/playstore/`** and copy-paste your English + Hindi ASO listing from **`PLAYSTORE_GROWTH_PLAYBOOK.md`**.
