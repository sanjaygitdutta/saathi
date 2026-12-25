from __future__ import annotations

import json
import re

PLAYSTORE_URL = "https://play.google.com/store/apps/details?id=in.saathi.safetynav"
COMPANY_NAME = "QuantumRho (a unit of Gita Enterprise)"
COMPANY_URL = "https://www.quantumrho.com"
COMPANY_EMAIL = "contact@quantumrho.com"
_TRIP_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")

_LEGAL_CSS = """
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #090713; color: #f4efff; line-height: 1.65; }
  main { max-width: 780px; margin: 0 auto; padding: 36px 20px 64px; }
  .card { background: #120d22; border: 1px solid rgba(216, 180, 254, 0.2); border-radius: 24px; padding: 26px; margin-top: 18px; }
  h1 { font-size: 28px; margin: 8px 0 4px; color: #fff; }
  h2 { font-size: 17px; margin: 22px 0 6px; color: #5eead4; }
  p, li { font-size: 14px; color: rgba(244, 239, 255, 0.86); }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(45, 212, 191, 0.16); border: 1px solid rgba(45, 212, 191, 0.4); color: #99f6e4; font-size: 12px; font-weight: 700; }
  .warn { background: rgba(244, 63, 94, 0.12); border: 1px solid rgba(251, 113, 133, 0.35); border-radius: 16px; padding: 14px 16px; margin: 14px 0; }
  a { color: #f9a8d4; }
  .nav { margin-top: 22px; display: flex; gap: 16px; flex-wrap: wrap; font-size: 13px; font-weight: 700; }
"""

PRIVACY_HTML = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <title>Privacy Policy · Saathi AI by QuantumRho</title>
    <style>{_LEGAL_CSS}</style>
  </head>
  <body>
    <main>
      <span class="badge">Saathi AI · Published by QuantumRho</span>
      <h1>Privacy Policy</h1>
      <p>Effective Date: December 2026 · Publisher: <strong>{COMPANY_NAME}</strong> (<a href="{COMPANY_URL}">quantumrho.com</a>) · Package: <code>in.saathi.safetynav</code></p>
      <div class="card">
        <h2>1. Our Global Privacy Promise (GDPR / CCPA / DPDP)</h2>
        <p>Saathi AI is built for women's personal navigation safety worldwide and is designed in alignment with EU/UK GDPR, US CCPA/CPRA, and India's Digital Personal Data Protection (DPDP) Act 2023. We do <strong>not</strong> show third-party ads, we do <strong>not</strong> include ad-tracking SDKs, we do <strong>not</strong> sell or rent personal data, and we do <strong>not</strong> track your location in the background when you are not actively using navigation or a live trip link.</p>

        <h2>2. Data Stored Locally on Your Device</h2>
        <ul>
          <li>Your display name, city preference, language, saved places (Home, Dorm/Hostel, Campus/Work, Transit), and trusted Safety Circle contact numbers stay locally in your device storage.</li>
          <li>Clearing app storage or uninstalling Saathi AI permanently deletes all local profile and emergency contact data.</li>
        </ul>

        <h2>3. Transient Foreground Location &amp; Safety Features</h2>
        <ul>
          <li><strong>Safe Route Planning:</strong> Coordinates are transmitted over HTTPS only when you request a route or nearby 24×7 Safe Havens.</li>
          <li><strong>Live Family Tracking Links:</strong> When you tap Share Live Walk, a private 192-bit URL is created and expires automatically.</li>
          <li><strong>Smart Check-In Timers:</strong> Scoped privately to a random per-device token and auto-purged after expiry.</li>
          <li><strong>Anonymous Community Street Reports:</strong> Submitted without attaching your name, account, or phone number. Phone numbers, emails, and URLs are automatically blocked from public report text.</li>
        </ul>

        <h2>4. Minimum Age &amp; Children's Privacy</h2>
        <p>Saathi AI is intended for users aged <strong>13 and older</strong> (and where required by local law—such as under 16 in certain EU countries or under 18 under India's DPDP Act—minors should use the app with parental/guardian awareness and consent). We do not knowingly collect accounts or personal profiles from children under 13.</p>

        <h2>5. Optional Voice &amp; Microphone Access</h2>
        <p>Microphone access is optional and used solely when you tap the mic to speak to the AI companion. Saathi AI does not record, store, or archive background audio.</p>

        <h2>6. Your Rights, Data Deletion &amp; Grievance Officer</h2>
        <p>You may request access, correction, moderation takedown, or deletion of any server-held transient data (such as a live trip ID or community report) by emailing our Privacy &amp; Grievance Contact at <a href="mailto:{COMPANY_EMAIL}">{COMPANY_EMAIL}</a>. Publisher website: <a href="{COMPANY_URL}">{COMPANY_URL}</a>.</p>

        <div class="nav">
          <a href="/terms">Read Terms of Service &amp; Safety Disclaimer →</a>
          <a href="{COMPANY_URL}">QuantumRho Home ↗</a>
        </div>
      </div>
    </main>
  </body>
</html>
"""

TERMS_HTML = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <title>Terms of Service &amp; Safety Disclaimer · Saathi AI by QuantumRho</title>
    <style>{_LEGAL_CSS}</style>
  </head>
  <body>
    <main>
      <span class="badge">Saathi AI · Legal Terms &amp; Safety Notice</span>
      <h1>Terms of Service &amp; Safety Disclaimer</h1>
      <p>Effective Date: December 2026 · Publisher: <strong>{COMPANY_NAME}</strong> (<a href="{COMPANY_URL}">quantumrho.com</a>)</p>
      <div class="card">
        <div class="warn">
          <strong>CRITICAL SAFETY NOTICE:</strong> Saathi AI is an informational personal-navigation aid only. Safety scores, street-lighting indicators, Safe Haven pins, and AI companion replies are automated estimates and <strong>do NOT guarantee personal safety</strong>. Saathi AI does <strong>NOT</strong> dispatch police, ambulance, or emergency responders. In any emergency, dial your local emergency number directly (<strong>112</strong> Global/EU/India, <strong>911</strong> US/Canada, <strong>999</strong> UK/UAE/Singapore, <strong>000</strong> Australia, <strong>110</strong> Japan).
        </div>

        <h2>1. Acceptance &amp; Age Eligibility</h2>
        <p>By using Saathi AI, you agree to these Terms of Service and our <a href="/privacy">Privacy Policy</a>. You confirm that you are at least 13 years old (or using the app with parent/guardian consent where required by applicable local law, including users under 18 in India or under 16 in the EU).</p>

        <h2>2. Informational Estimates Only — No Safety Warranty</h2>
        <p>Route safety indices, OpenStreetMap street-lighting tags, public transit/hospital/police coordinates, and anonymous community reports may be incomplete, outdated, or temporarily unavailable due to network, GPS, or third-party data limitations. You remain solely responsible for judging real-world street conditions and making your own travel and safety decisions.</p>

        <h2>3. No Emergency Dispatch or Government Affiliation</h2>
        <p>Saathi AI is an independent software product published by {COMPANY_NAME}. It is <strong>not</strong> affiliated with, endorsed by, or integrated into any police force, government helpline, or emergency dispatch agency. SOS buttons are standard device dialer shortcuts (`tel:`) and WhatsApp share helpers that rely on your mobile carrier and internet connectivity.</p>

        <h2>4. Community Reports, Anti-Defamation &amp; Takedowns</h2>
        <ul>
          <li>Community reports must describe objective street conditions only (e.g., broken streetlights, isolated stretch, open patrol visibility).</li>
          <li>Do <strong>not</strong> post personal names, phone numbers, email addresses, private photos/links, hate speech, or unverified accusations against named individuals or businesses.</li>
          <li>Users can flag inaccurate or abusive reports inside the app; reports receiving multiple flags are automatically hidden. For urgent content takedown or defamation notices, email <a href="mailto:{COMPANY_EMAIL}">{COMPANY_EMAIL}</a>.</li>
        </ul>

        <h2>5. Disclaimer of Warranties &amp; Limitation of Liability</h2>
        <p>Saathi AI is provided <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong> without warranties of any kind, express or implied, including fitness for a particular purpose, uninterrupted connectivity, or real-time accuracy. To the maximum extent permitted by applicable law, {COMPANY_NAME}, its founders, affiliates, and contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages, personal injury, property loss, or third-party criminal acts arising from or related to your use of or inability to use the app.</p>

        <h2>6. Open-Source &amp; Map Data Attributions</h2>
        <ul>
          <li>Map data &amp; street lighting: <strong>&copy; OpenStreetMap contributors</strong> (Open Database License — ODbL).</li>
          <li>Open-source libraries: React (MIT), Leaflet (BSD-2-Clause), Capacitor (MIT), Lucide Icons (ISC), Tailwind CSS (MIT), FastAPI (MIT).</li>
        </ul>

        <h2>7. Governing Law &amp; Contact</h2>
        <p>Subject to mandatory consumer protection laws in your jurisdiction, these Terms are governed by the laws of India. Legal, trademark, takedown, or privacy inquiries: <a href="mailto:{COMPANY_EMAIL}">{COMPANY_EMAIL}</a> · <a href="{COMPANY_URL}">{COMPANY_URL}</a>.</p>

        <div class="nav">
          <a href="/privacy">← Read Privacy Policy</a>
          <a href="{COMPANY_URL}">QuantumRho Website ↗</a>
        </div>
      </div>
    </main>
  </body>
</html>
"""


def render_live_tracker_html(trip_id: str) -> str:
    if not _TRIP_ID_RE.match(trip_id):
        raise ValueError("Invalid trip identifier")
    safe_tid_json = json.dumps(trip_id)
    safe_store_json = json.dumps(PLAYSTORE_URL)
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <title>Saathi AI · Live Safe Walk Tracker</title>
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <style>
      * {{ box-sizing: border-box; }}
      html, body, #map {{ margin: 0; padding: 0; width: 100%; height: 100%; background: #090713; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8f5ff; overflow: hidden; }}
      .dark-tiles {{ filter: invert(100%) hue-rotate(188deg) brightness(86%) contrast(96%) saturate(75%); }}
      .top-card {{ position: fixed; top: 12px; left: 12px; right: 12px; max-width: 520px; margin: 0 auto; z-index: 600; background: rgba(10, 16, 30, 0.94); border: 1px solid rgba(45, 212, 191, 0.45); border-radius: 22px; padding: 14px 16px; backdrop-filter: blur(16px); box-shadow: 0 20px 44px rgba(0,0,0,0.6); }}
      .row {{ display: flex; align-items: center; justify-content: space-between; gap: 10px; }}
      .title {{ font-size: 15px; font-weight: 800; color: #fff; }}
      .sub {{ font-size: 11px; color: #94a3b8; margin-top: 2px; }}
      .badge {{ font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; background: rgba(45,212,191,0.2); color: #5eead4; }}
      .bar {{ height: 7px; border-radius: 999px; background: #1e293b; overflow: hidden; margin: 10px 0 8px; }}
      .bar-fill {{ height: 100%; width: 0%; background: linear-gradient(90deg, #2dd4bf, #10b981); transition: width 0.4s; }}
      .meta {{ display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 700; }}
      .actions {{ display: flex; gap: 8px; margin-top: 12px; }}
      .btn {{ flex: 1; text-align: center; text-decoration: none; border-radius: 12px; padding: 9px 12px; font-size: 12px; font-weight: 800; }}
      .btn-map {{ background: #1e293b; color: #f1f5f9; border: 1px solid #334155; }}
      .btn-sos {{ background: #e11d48; color: #fff; flex: 0 0 auto; padding: 9px 16px; }}
      .bottom-cta {{ position: fixed; bottom: 14px; left: 12px; right: 12px; max-width: 460px; margin: 0 auto; z-index: 600; background: rgba(18, 13, 34, 0.95); border: 1px solid rgba(244, 114, 182, 0.4); border-radius: 18px; padding: 11px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 18px 40px rgba(0,0,0,0.65); }}
      .cta-btn {{ text-decoration: none; border-radius: 12px; padding: 8px 14px; font-size: 11px; font-weight: 800; color: #090713; background: linear-gradient(90deg, #f472b6, #2dd4bf); white-space: nowrap; }}
    </style>
  </head>
  <body>
    <div id="map"></div>
    <div class="top-card">
      <div class="row">
        <div>
          <div class="title" id="walker-title">Connecting to Saathi AI Live Beacon...</div>
          <div class="sub" id="walker-sub">Updating live every 3 seconds · Estimates only</div>
        </div>
        <span class="badge" id="status-badge">LIVE GPS</span>
      </div>
      <div class="bar"><div class="bar-fill" id="progress-fill"></div></div>
      <div class="meta">
        <span style="color:#5eead4" id="eta-label">-- min ETA</span>
        <span style="color:#34d399" id="score-label">Est. Index --/100</span>
        <span style="color:#cbd5e1" id="haven-label"></span>
      </div>
      <div class="actions">
        <a id="gmaps-link" class="btn btn-map" href="#" target="_blank" rel="noreferrer">Open Pin in Maps</a>
        <a class="btn btn-sos" href="tel:112">SOS 112</a>
      </div>
    </div>
    <div class="bottom-cta">
      <div>
        <div style="font-size:12px;font-weight:800;color:#fff;">Saathi AI · by QuantumRho</div>
        <div style="font-size:11px;color:#d8b4fe;">Free worldwide night safety routes &amp; SOS</div>
      </div>
      <a class="cta-btn" id="store-link" href="#" target="_blank" rel="noreferrer">Get on Google Play</a>
    </div>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
      const TRIP_ID = {safe_tid_json};
      document.getElementById('store-link').href = {safe_store_json};
      const map = L.map('map', {{ zoomControl: false }}).setView([28.6139, 77.2090], 15);
      L.tileLayer('https://tile.openstreetmap.org/{{z}}/{{x}}/{{y}}.png', {{ maxZoom: 19, className: 'dark-tiles', attribution: '&copy; OpenStreetMap contributors' }}).addTo(map);
      let poly = null;
      let marker = null;
      async function refresh() {{
        try {{
          const res = await fetch('/api/trips/' + encodeURIComponent(TRIP_ID));
          if (!res.ok) throw new Error('expired');
          const t = await res.json();
          document.getElementById('walker-title').textContent = t.walker_name + "'s Live Walk → " + t.destination_name;
          document.getElementById('walker-sub').textContent = t.city_name + ' · Updated ' + new Date(t.updated_at).toLocaleTimeString();
          document.getElementById('status-badge').textContent = t.status === 'arrived' ? 'ARRIVED SAFELY' : t.status === 'sos' ? 'SOS ALERT' : 'LIVE GPS';
          document.getElementById('progress-fill').style.width = Math.max(0, Math.min(100, t.progress_pct || 0)) + '%';
          document.getElementById('eta-label').textContent = t.status === 'arrived' ? 'Reached' : Math.max(1, Math.ceil(t.eta_minutes)) + ' min ETA';
          document.getElementById('score-label').textContent = 'Est. Safety Index ' + t.safety_score + '/100';
          document.getElementById('haven-label').textContent = t.nearest_haven_name ? ('Near ' + t.nearest_haven_name) : '';
          document.getElementById('gmaps-link').href = 'https://maps.google.com/?q=' + Number(t.current_lat).toFixed(6) + ',' + Number(t.current_lng).toFixed(6);
          if (!poly && Array.isArray(t.route_coordinates) && t.route_coordinates.length >= 2) {{
            poly = L.polyline(t.route_coordinates, {{ color: '#10B981', weight: 6, opacity: 0.9 }}).addTo(map);
          }}
          if (!marker) {{
            marker = L.circleMarker([t.current_lat, t.current_lng], {{ radius: 10, color: '#ffffff', weight: 3, fillColor: '#2DD4BF', fillOpacity: 1 }}).addTo(map);
            map.setView([t.current_lat, t.current_lng], 15);
          }} else {{
            marker.setLatLng([t.current_lat, t.current_lng]);
            map.panTo([t.current_lat, t.current_lng], {{ animate: true }});
          }}
        }} catch {{
          document.getElementById('walker-title').textContent = 'Live walk link expired or ended';
          document.getElementById('walker-sub').textContent = 'Ask your contact to share a fresh live walk link from Saathi AI.';
        }}
      }}
      refresh();
      setInterval(refresh, 3000);
    </script>
  </body>
</html>
"""
