# Saathi AI — Android Play Store Packaging Kit (Trusted Web Activity / `.aab`)

This folder packages **Saathi AI** (`in.saathi.safetynav`) into a native Google Play Store **Android App Bundle (`.aab`)** using Google's official **Bubblewrap Trusted Web Activity (TWA)** tool — with full-screen native experience, 4 Android home-screen launcher shortcuts (`SOS 112`, `Saathi AI`, `Safe Map`, `Fake Call`), foreground GPS delegation, and twilight-plum `#090713` splash screen.

---

## Step-by-Step to Generate `app-release-bundle.aab`

### 1. Host Frontend + Backend Over HTTPS
- Deploy `frontend/` (`npm run build` → `dist/`) to **Cloudflare Pages**, **Vercel**, or **Netlify** (free HTTPS).
- Deploy `backend/` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`) to **Render**, **Railway**, or **Fly.io** with:
  - `SAATHI_ENV=production`
  - `CORS_ORIGINS=https://<your-domain>`
- Point frontend `/api` proxy (or `VITE_API_BASE_URL`) to your HTTPS backend URL.

### 2. Install Google's Bubblewrap CLI (One-Time)
```powershell
npm install -g @bubblewrap/cli
```
*(On first run, Bubblewrap can automatically install JDK 17 and Android Build Tools for you if missing.)*

### 3. Build Your Signed Google Play `.aab`
```powershell
cd c:\Users\abcom\Desktop\Saathi\android-twa
.\build-playstore-aab.ps1 -Domain your-live-domain.com
```
- When prompted on first build, Bubblewrap will create your signing keystore (`saathi-release-key.keystore`). **Back up this `.keystore` file and its passwords safely (never commit to Git!).**
- Output bundle: `c:\Users\abcom\Desktop\Saathi\android-twa\app-release-bundle.aab`

### 4. Remove the Browser Address Bar (Digital Asset Links)
1. Upload `app-release-bundle.aab` to **Google Play Console → Testing → Closed testing**.
2. Go to **Play Console → Test and release → Setup → App integrity → App signing** and copy the **SHA-256 certificate fingerprint**.
3. Paste that SHA-256 fingerprint into:
   - `frontend/public/.well-known/assetlinks.json`
4. Redeploy your frontend so `https://<your-domain>/.well-known/assetlinks.json` returns `200 OK` with `Content-Type: application/json`.

### 5. Upload Store Graphics & Listing
All ready-to-upload Play Console assets are in `c:\Users\abcom\Desktop\Saathi\assets\playstore\`:
- App Icon (512×512): `icon-512x512.png`
- Feature Graphic (1024×500): `feature-graphic-1024x500.png`
- 8 Portrait Phone Screenshots (1080×1920): `01-welcome-saathi-ai.png` through `08-live-family-tracker.png`
- Copy-paste Title, Short Description, Long Description, Hindi Localization, & Data Safety answers: `..\PLAYSTORE_GROWTH_PLAYBOOK.md`
