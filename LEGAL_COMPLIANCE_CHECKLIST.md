# QuantumRho — Worldwide Legal Risk & Compliance Protection Checklist (Saathi AI)

> **Disclaimer:** This checklist summarizes technical and business best practices for launching a global safety app. It is **not** formal legal advice. Before scaling commercially in the US, EU, UK, or India, have a qualified corporate/IP lawyer review your Terms of Service, Privacy Policy, and trademark clearance.

---

## 1. Technical Legal Protections Already Built Into Saathi AI (`v2.1.0`)

- **No Synthetic Crime Reports in Production (`backend/app/config.py` & `database.py`):** When `SAATHI_ENV=production` is set (default in `render.yaml`), synthetic/demo crime and harassment clusters are **never seeded** and any stale demo rows are automatically hidden—eliminating misrepresentation and neighborhood/business defamation risk. Only real curated 24×7 Police/Hospital/Transit Safe Havens, live OSM `lit=yes/no` tags, and genuine user reports appear.
- **Mandatory Onboarding Safety Disclaimer & Terms Gate (`WelcomeScreen.tsx`):** Users must actively check and record consent (`termsAcceptedAt` + `termsVersion`) acknowledging:
  - Automated estimates only — **no guarantee of personal safety**
  - **Not an emergency dispatch service** or police partner
  - Minimum age eligibility (**13+**, or parent/guardian consent where local law requires 16+/18+)
- **Anti-Doxxing & Intermediary Safe-Harbor Moderation (`security.py`, `database.py`, `CommunityTab.tsx`):**
  - Public street reports automatically reject phone numbers, email addresses, and web links (`400 Bad Request`).
  - Any user can tap the **Flag** button on a report; **2 independent flags automatically hide** the report pending moderation (`contact@quantumrho.com`) to support safe-harbor compliance (India IT Act §79, US Section 230, EU DSA).
- **QuantumRho Hosted Legal Pages & In-App 3-Tab Legal Center:**
  - `/privacy` (`privacy.html`) — GDPR (EU/UK), CCPA/CPRA (USA), & India DPDP Act 2023 aligned, zero-ads, on-device storage, Grievance Officer `contact@quantumrho.com`.
  - `/terms` (`terms.html`) — Emergency disclaimer, `"AS IS"` warranty disclaimer, limitation of liability, anti-defamation rules, and governing law.
  - **Open-Source & Map Attribution:** Credits `© OpenStreetMap contributors` (ODbL) and all MIT/BSD/ISC libraries (React, Leaflet, Capacitor, Tailwind, Lucide, FastAPI).
- **100% Clean Original Codebase:** Zero third-party GPL code copied; all dependencies use permissive MIT/BSD/ISC licenses safe for commercial Play Store apps.

---

## 2. Mandatory Non-Code Actions for QuantumRho Before Worldwide Commercial Scale

Complete these 6 business/legal steps so **QuantumRho** (`https://www.quantumrho.com`) stays protected as downloads scale:

### Step 1: Corporate Entity Ring-Fencing (Highest Priority)
- QuantumRho currently operates as a unit of **Gita Enterprise**. If Gita Enterprise is a sole proprietorship or partnership, personal founder assets can face unlimited liability in lawsuits.
- **Action:** Before scaling globally (especially US/EU), incorporate or assign the Play Store app under a **Private Limited Company (Pvt Ltd) or LLP**, and purchase **Tech E&O / Commercial General Liability insurance** once user traction grows.

### Step 2: Trademark Clearance Before Spending on Marketing
- `"Saathi"` already appears in multiple existing Google Play apps (`Women Safety App Saathi`, `We Care - Saathi`, `Saathi: AI Chat & Companion`) and Indian trademark filings under **Class 9 / 42 / 45**.
- **Action:**
  1. Run an official trademark clearance search on **IP India Public Search** (`Classes 9, 42, 45`) and **USPTO (US)**.
  2. If `"Saathi"` or `"Saathi AI"` has conflicting registered marks in Class 9, either rebrand to a unique coined trademark (e.g., **QuantumRho**-owned unique brand name) or obtain formal trademark attorney clearance before investing in paid Google Ads.

### Step 3: Publish Legal Pages on `quantumrho.com` + Organization Play Console
- Mirror `frontend/public/privacy.html` and `frontend/public/terms.html` at:
  - `https://www.quantumrho.com/saathi/privacy`
  - `https://www.quantumrho.com/saathi/terms`
- Register your Google Play Console account as an **Organization account** (using a free D-U-N-S number) rather than a personal developer account, and monitor **`contact@quantumrho.com`** actively for takedown/privacy emails (respond within 24–72 hours for DPDP/GDPR/DSA compliance).

### Step 4: Play Console Age Rating & Target Audience (Avoid COPPA / DPDP Penalties)
- In **Google Play Console → App content → Target audience**, select **13–15, 16–17, and 18+** (or **18+ only** if you prefer maximum child-privacy simplicity). **Never check "Under 13" / "Designed for Families"** unless you implement verified parental-consent workflows.
- Complete the **IARC Content Rating** questionnaire honestly (typically receives **Teen / 12+** worldwide, clearing US ESRB, EU PEGI, Germany USK, and Australia ACB automatically).

### Step 5: Upgrade Off Volunteer Public Map Servers Before Scaling (>500 Daily Users)
- Public servers (`tile.openstreetmap.org`, `routing.openstreetmap.de`, `photon.komoot.io`, `overpass-api.de`) are volunteer fair-use resources and prohibit heavy commercial app traffic.
- **Action:** Safe for small testing/beta (<200 testers). Before public scaling, either:
  - Self-host OSM tiles + OSRM foot + Photon on QuantumRho's own AWS/GCP/Hetzner server, **or**
  - Configure commercial-tier tile/routing keys (MapTiler, Stadia Maps, OpenRouteService, or Mapbox) via environment variables in `backend/app/config.py`.

### Step 6: Lawyer Final Sign-Off on Terms & Limitation of Liability
- Have an Indian/international technology lawyer perform a quick 1-hour review of `terms.html` and `privacy.html` before turning on paid marketing in the US, UK, or EU.
