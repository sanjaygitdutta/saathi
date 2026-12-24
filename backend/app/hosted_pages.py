from __future__ import annotations

import json
import re

PLAYSTORE_URL = "https://play.google.com/store/apps/details?id=in.saathi.safetynav"
_TRIP_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")

PRIVACY_HTML = """<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="referrer" content="no-referrer" />
    <title>Privacy Policy · Saathi AI</title>
    <style>
      body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #090713; color: #f4efff; line-height: 1.65; }
      main { max-width: 760px; margin: 0 auto; padding: 36px 20px 64px; }
      .card { background: #120d22; border: 1px solid rgba(216, 180, 254, 0.2); border-radius: 24px; padding: 26px; margin-top: 18px; }
      h1 { font-size: 28px; margin: 8px 0 4px; color: #fff; }
      h2 { font-size: 17px; margin: 20px 0 6px; color: #5eead4; }
      p, li { font-size: 14px; color: rgba(244, 239, 255, 0.85); }
      .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(45, 212, 191, 0.16); border: 1px solid rgba(45, 212, 191, 0.4); color: #99f6e4; font-size: 12px; font-weight: 700; }
      a { color: #f9a8d4; }
    </style>
  </head>
  <body>
    <main>
      <span class="badge">Saathi AI · Privacy-First Women's Safety</span>
      <h1>Privacy Policy</h1>
      <p>Effective Date: December 2026 · Android Package: <code>in.saathi.safetynav</code></p>
      <div class="card">
        <h2>1. Our Global Privacy Promise</h2>
        <p>Saathi AI is built for women and girls worldwide. We comply with GDPR (EU/UK), CCPA/CPRA (USA), and DPDP (India) privacy principles: we do <strong>not</strong> show third-party ads, we do <strong>not</strong> sell or rent personal data, and we do <strong>not</strong> track your location in the background when you are not actively using navigation or a live trip link.</p>
        <h2>2. Data Stored Locally on Your Device</h2>
        <ul>
          <li>Your display name, city selection, voice language, saved places (Home, Hostel/PG, College, Metro), and Safety Circle emergency contacts stay privately on your phone.</li>
          <li>Clearing app storage or uninstalling Saathi AI permanently deletes all local profile and contact data.</li>
        </ul>
        <h2>3. Foreground Location &amp; Live Safety Features</h2>
        <ul>
          <li><strong>Safe Route Planning:</strong> Coordinates are sent transiently only when you request a safest walking route or nearby 24×7 Safe Havens.</li>
          <li><strong>Live Family Tracking Links:</strong> When you tap Share Live Walk, a private 192-bit link is created and auto-expires automatically.</li>
          <li><strong>Smart Check-In Timers:</strong> Scoped privately to your random device token; unreachable by any other user.</li>
          <li><strong>Anonymous Community Hazard Reports:</strong> Submitted without attaching your name or phone number.</li>
        </ul>
        <h2>4. Optional Voice &amp; Microphone Access</h2>
        <p>Microphone access is optional and only used while speaking to Saathi AI. We never record or archive background audio.</p>
        <h2>5. Emergency Services Notice</h2>
        <p>Saathi AI assists with quick dialing of local emergency services worldwide (including <strong>112</strong> Global/EU/India, <strong>911</strong> US/Canada, <strong>999</strong> UK/UAE/Singapore, <strong>000</strong> Australia, and <strong>110</strong> Japan) and does not replace official police or medical emergency dispatch.</p>
        <h2>6. Contact &amp; Data Deletion</h2>
        <p>For privacy inquiries or data deletion requests, contact the publisher email listed on the <a href="https://play.google.com/store/apps/details?id=in.saathi.safetynav">Saathi AI Google Play Store page</a>.</p>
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
          <div class="sub" id="walker-sub">Updating live every 3 seconds</div>
        </div>
        <span class="badge" id="status-badge">LIVE GPS</span>
      </div>
      <div class="bar"><div class="bar-fill" id="progress-fill"></div></div>
      <div class="meta">
        <span style="color:#5eead4" id="eta-label">-- min ETA</span>
        <span style="color:#34d399" id="score-label">Safety --/100</span>
        <span style="color:#cbd5e1" id="haven-label"></span>
      </div>
      <div class="actions">
        <a id="gmaps-link" class="btn btn-map" href="#" target="_blank" rel="noreferrer">Open Pin in Maps</a>
        <a class="btn btn-sos" href="tel:112">SOS 112</a>
      </div>
    </div>
    <div class="bottom-cta">
      <div>
        <div style="font-size:12px;font-weight:800;color:#fff;">Protected by Saathi AI</div>
        <div style="font-size:11px;color:#d8b4fe;">Free worldwide women's night safety routes &amp; SOS</div>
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
          document.getElementById('walker-title').textContent = t.walker_name + "'s Live Safe Walk → " + t.destination_name;
          document.getElementById('walker-sub').textContent = t.city_name + ' · Updated ' + new Date(t.updated_at).toLocaleTimeString();
          document.getElementById('status-badge').textContent = t.status === 'arrived' ? 'ARRIVED SAFELY' : t.status === 'sos' ? 'SOS ALERT' : 'LIVE GPS';
          document.getElementById('progress-fill').style.width = Math.max(0, Math.min(100, t.progress_pct || 0)) + '%';
          document.getElementById('eta-label').textContent = t.status === 'arrived' ? 'Reached' : Math.max(1, Math.ceil(t.eta_minutes)) + ' min ETA';
          document.getElementById('score-label').textContent = 'Route Safety ' + t.safety_score + '/100';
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
