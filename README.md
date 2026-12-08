# Saathi — Safety-First Night Navigation for India

**Saathi** (*साथी — companion*) is a mobile-first Progressive Web App (PWA) and FastAPI safety-routing platform inspired by Guardia (UNIHACK 2026), built specifically for women and solo walkers navigating Indian cities at night.

Instead of optimizing solely for the fastest path, Saathi evaluates multiple walking paths against localized street safety incident records, night-time street lighting & isolation weights, and proximity to verified Indian **Safe Havens** (Police Stations, Pink Police Booths / SHE Teams / Damini / Nirbhaya / Pink Hoysala posts, 24×7 Hospitals, Metro Stations, and 24×7 Pharmacies).

## Key Features

- **Zero-API-Key Stack (Works Out of the Box)**: OpenStreetMap + CartoDB Dark/Light tiles, OSRM multi-route pedestrian routing with smart safe-haven detours, local SQLite spatial database, Nominatim pan-India geocoding, Overpass live safe-haven enrichment, and browser Web Speech API voice alerts.
- **Pan-India Coverage + 7 Curated Indian Metros**: Ready-to-explore night-walk presets, verified safe havens, and realistic risk datasets across **Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Chennai, and Kolkata**, plus live pan-India search and map pinning.
- **Safety-Aware Route Comparison**: Compares **Safest**, **Balanced**, and **Fastest** routes with a 0–100 Safety Score, street-level color-coded risk segments, lighting & safe-haven coverage meters, and time-of-day risk weighting (`11 PM Late Night` vs `2 PM Daytime`).
- **Interactive Risk Heatmap & Safe Havens**: Layered incident heatmap + one-tap **"Route Here Safely"** detour to the nearest Police Station, Pink Booth, Hospital, or Metro Station.
- **Real-Time Walk Mode + Voice Proximity Alerts (EN & Hinglish)**: Live GPS tracking or built-in interactive Walk Demo Simulation that speaks hands-free warnings as you approach reported caution zones.
- **AI Safety Companion ("Saathi Call")**: Simulated live phone call with voice synthesis & speech recognition in English, Hinglish, or Hindi — works offline/locally with live walk context, or upgrades automatically if `GEMINI_API_KEY` is added to `backend/.env`.
- **Indian Emergency SOS**: One-tap dial for **112**, **1091**, **181**, **100**, **108**, loud personal safety siren, 5-second **Fake Incoming Call**, WhatsApp live GPS SOS share, Smart Safety Check-In timer, and anonymous community incident reporting.

## Quick Start (Windows PowerShell)

### Option A: One-command launcher
```powershell
.\start-saathi.ps1
```

### Option B: Run Backend & Frontend manually

**1. Backend (FastAPI + SQLite)**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**2. Frontend (React + TypeScript + Vite)**
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser (the Vite dev server proxies `/api` to `http://127.0.0.1:8000`).

### Optional: Enable Gemini AI for the Companion Call
Copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY=...`. Without a key, Saathi's built-in context-aware English/Hinglish/Hindi safety companion works seamlessly out of the box.

## Launching Saathi on Google Play Store

Saathi includes an offline PWA Service Worker (`frontend/public/sw.js`), Play Store shortcut manifest (`frontend/public/manifest.webmanifest`), mobile-first Welcome Onboarding, and Home Dashboard. Two fast ways to generate a signed Android App Bundle (`.aab`) for Play Console:

1. **Trusted Web Activity (TWA via Google Bubblewrap — Fastest):**
   - Deploy `frontend/dist` to HTTPS (Vercel / Netlify / Cloudflare Pages) and `backend` to Render / Railway / Cloud Run.
   - Run `npx @bubblewrap/cli init --manifest https://<your-domain>/manifest.webmanifest` followed by `npx @bubblewrap/cli build` to output a Play Store–ready `.aab`.
2. **Capacitor Native Android Wrapper (For native background GPS / hardware SOS triggers):**
   - Inside `frontend/`: `npm install @capacitor/core @capacitor/cli @capacitor/android`, then `npx cap init Saathi in.saathi.safetynav --web-dir dist && npx cap add android && npx cap open android`.

