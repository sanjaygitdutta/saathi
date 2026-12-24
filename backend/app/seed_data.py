from __future__ import annotations

import math
import random
from datetime import datetime, timedelta, timezone
from typing import Any

from .global_cities import GLOBAL_CITIES, GLOBAL_LANDMARKS, GLOBAL_RISK_CLUSTERS, GLOBAL_SAFE_HAVENS

# Curated Indian metro definitions with real coordinates, women's safety police units, and night-walk presets
CITIES: list[dict[str, Any]] = [
    {
        "id": "delhi",
        "name": "Delhi NCR",
        "state": "Delhi / NCR",
        "center": {"lat": 28.5800, "lng": 77.2150},
        "zoom": 13,
        "police_unit": "Delhi Police Pink Booth & PCR (112 / 1091)",
        "emergency_note": "Delhi Police Women's Helpline 1091 & Pink Booths active across Metro exits and markets.",
        "presets": [
            {
                "id": "delhi-cp-khan",
                "title": "Connaught Place → Khan Market",
                "subtitle": "Central Delhi night walk prioritizing well-lit avenues & PCR posts",
                "origin_name": "Connaught Place Inner Circle, New Delhi",
                "origin": {"lat": 28.6315, "lng": 77.2167},
                "destination_name": "Khan Market Metro Gate 4, New Delhi",
                "destination": {"lat": 28.6001, "lng": 77.2270},
            },
            {
                "id": "delhi-hkv-greenpark",
                "title": "Hauz Khas Enclave → Green Park Metro",
                "subtitle": "Late-evening café walk avoiding dark Deer Park stretches",
                "origin_name": "Hauz Khas Market Gate, New Delhi",
                "origin": {"lat": 28.5508, "lng": 77.2022},
                "destination_name": "Green Park Metro Station, New Delhi",
                "destination": {"lat": 28.5597, "lng": 77.2068},
            },
            {
                "id": "delhi-saket-malviya",
                "title": "Select Citywalk Saket → Malviya Nagar Metro",
                "subtitle": "Post-shift mall commute avoiding poorly lit service lanes",
                "origin_name": "Select Citywalk Mall, Saket",
                "origin": {"lat": 28.5286, "lng": 77.2193},
                "destination_name": "Malviya Nagar Metro Station",
                "destination": {"lat": 28.5279, "lng": 77.2060},
            },
        ],
    },
    {
        "id": "mumbai",
        "name": "Mumbai",
        "state": "Maharashtra",
        "center": {"lat": 19.0580, "lng": 72.8330},
        "zoom": 13,
        "police_unit": "Mumbai Police Nirbhaya Squad (103 / 112)",
        "emergency_note": "Dial 103 for Mumbai Police Women's Helpline or 112 for rapid Nirbhaya Squad dispatch.",
        "presets": [
            {
                "id": "mumbai-carter-bandra",
                "title": "Carter Road → Bandra Station West",
                "subtitle": "Evening promenade walk preferring Linking Rd & Bandra Police corridor",
                "origin_name": "Carter Road Promenade, Bandra West",
                "origin": {"lat": 19.0607, "lng": 72.8213},
                "destination_name": "Bandra Railway Station West",
                "destination": {"lat": 19.0544, "lng": 72.8402},
            },
            {
                "id": "mumbai-colaba-churchgate",
                "title": "Colaba Causeway → Churchgate Station",
                "subtitle": "South Mumbai night commute via lit Marine Drive & main avenues",
                "origin_name": "Colaba Causeway Market",
                "origin": {"lat": 18.9220, "lng": 72.8316},
                "destination_name": "Churchgate Railway Station",
                "destination": {"lat": 18.9352, "lng": 72.8272},
            },
            {
                "id": "mumbai-lokhandwala-dnnagar",
                "title": "Lokhandwala Market → DN Nagar Metro",
                "subtitle": "Andheri West late walk via Kokilaben Hospital corridor",
                "origin_name": "Lokhandwala Complex, Andheri West",
                "origin": {"lat": 19.1411, "lng": 72.8271},
                "destination_name": "DN Nagar Metro Station",
                "destination": {"lat": 19.1242, "lng": 72.8313},
            },
        ],
    },
    {
        "id": "bengaluru",
        "name": "Bengaluru",
        "state": "Karnataka",
        "center": {"lat": 12.9660, "lng": 77.6200},
        "zoom": 13,
        "police_unit": "Bengaluru Pink Hoysala Patrol (112 / 1091)",
        "emergency_note": "Pink Hoysala PCR vans patrol major metro, IT & nightlife zones 24x7.",
        "presets": [
            {
                "id": "blr-indiranagar-halasuru",
                "title": "Indiranagar 100ft Rd → Halasuru Metro",
                "subtitle": "Avoids unlit residential cross-streets near 12th Main",
                "origin_name": "Indiranagar 100 Feet Road, Bengaluru",
                "origin": {"lat": 12.9718, "lng": 77.6412},
                "destination_name": "Halasuru Metro Station, Bengaluru",
                "destination": {"lat": 12.9765, "lng": 77.6267},
            },
            {
                "id": "blr-koramangala-stjohns",
                "title": "Koramangala 5th Block → St. John's Hospital",
                "subtitle": "Late-night dining exit preferring active 80ft Road & hospital stretch",
                "origin_name": "Koramangala 5th Block, Bengaluru",
                "origin": {"lat": 12.9352, "lng": 77.6245},
                "destination_name": "St. John's Hospital Junction, Koramangala",
                "destination": {"lat": 12.9298, "lng": 77.6203},
            },
            {
                "id": "blr-churchst-trinity",
                "title": "Church Street → Trinity Metro",
                "subtitle": "MG Road corridor with high footfall & Cubbon Police visibility",
                "origin_name": "Church Street, Bengaluru",
                "origin": {"lat": 12.9752, "lng": 77.6045},
                "destination_name": "Trinity Metro Station, MG Road",
                "destination": {"lat": 12.9729, "lng": 77.6170},
            },
        ],
    },
    {
        "id": "hyderabad",
        "name": "Hyderabad",
        "state": "Telangana",
        "center": {"lat": 17.4380, "lng": 78.3980},
        "zoom": 13,
        "police_unit": "Telangana Police SHE Teams (100 / 112)",
        "emergency_note": "Cyberabad & Hyderabad SHE Teams monitor HITEC City, metro hubs, and arterial roads.",
        "presets": [
            {
                "id": "hyd-hitec-durgam",
                "title": "Mindspace HITEC City → Durgam Cheruvu Metro",
                "subtitle": "IT shift commute prioritizing SHE Teams booth & lit Madhapur Rd",
                "origin_name": "Mindspace IT Park, HITEC City",
                "origin": {"lat": 17.4435, "lng": 78.3772},
                "destination_name": "Durgam Cheruvu Metro Station",
                "destination": {"lat": 17.4430, "lng": 78.3877},
            },
            {
                "id": "hyd-jubilee-checkpost",
                "title": "Jubilee Hills Rd 36 → Checkpost Metro",
                "subtitle": "Well-lit commercial avenue avoiding quieter hillside bylanes",
                "origin_name": "Jubilee Hills Road No. 36",
                "origin": {"lat": 17.4326, "lng": 78.4071},
                "destination_name": "Jubilee Hills Checkpost Metro",
                "destination": {"lat": 17.4287, "lng": 78.4126},
            },
        ],
    },
    {
        "id": "pune",
        "name": "Pune",
        "state": "Maharashtra",
        "center": {"lat": 18.5320, "lng": 73.8750},
        "zoom": 13,
        "police_unit": "Pune Police Damini Squad (112 / 1091)",
        "emergency_note": "Damini Marshals patrol student zones, FC Road, Koregaon Park, and metro links.",
        "presets": [
            {
                "id": "pune-kp-kalyani",
                "title": "Koregaon Park Lane 7 → Kalyani Nagar Metro",
                "subtitle": "Avoids dimly lit river-bridge shortcut after 9 PM",
                "origin_name": "Koregaon Park Lane 7, Pune",
                "origin": {"lat": 18.5362, "lng": 73.8939},
                "destination_name": "Kalyani Nagar Metro Station",
                "destination": {"lat": 18.5482, "lng": 73.9033},
            },
            {
                "id": "pune-fc-deccan",
                "title": "FC Road → Deccan Gymkhana Metro",
                "subtitle": "Student-friendly lit street path past Deccan Police Chowky",
                "origin_name": "Fergusson College Road, Pune",
                "origin": {"lat": 18.5226, "lng": 73.8414},
                "destination_name": "Deccan Gymkhana Metro Station",
                "destination": {"lat": 18.5158, "lng": 73.8407},
            },
        ],
    },
    {
        "id": "chennai",
        "name": "Chennai",
        "state": "Tamil Nadu",
        "center": {"lat": 13.0450, "lng": 80.2420},
        "zoom": 13,
        "police_unit": "Chennai Police Pink Patrol & Kavalan (112 / 181)",
        "emergency_note": "Tamil Nadu Women Helpline 181 & Greater Chennai Pink Patrol active across key hubs.",
        "presets": [
            {
                "id": "chn-pondy-nandanam",
                "title": "Pondy Bazaar T. Nagar → Nandanam Metro",
                "subtitle": "Active commercial route avoiding unlit interior lanes",
                "origin_name": "Pondy Bazaar, T. Nagar, Chennai",
                "origin": {"lat": 13.0405, "lng": 80.2337},
                "destination_name": "Nandanam Metro Station, Anna Salai",
                "destination": {"lat": 13.0315, "lng": 80.2400},
            },
            {
                "id": "chn-besant-adyar",
                "title": "Elliot's Beach → Adyar Signal",
                "subtitle": "Coastal evening exit staying on lit 2nd Avenue commercial road",
                "origin_name": "Elliot's Beach, Besant Nagar",
                "origin": {"lat": 13.0002, "lng": 80.2721},
                "destination_name": "Adyar Signal & Depot, Chennai",
                "destination": {"lat": 13.0067, "lng": 80.2565},
            },
        ],
    },
    {
        "id": "kolkata",
        "name": "Kolkata",
        "state": "West Bengal",
        "center": {"lat": 22.5560, "lng": 88.3620},
        "zoom": 13,
        "police_unit": "Kolkata Police Winners Team (100 / 1091)",
        "emergency_note": "All-women Winners Squad patrols Park Street, Maidan, Salt Lake & metro corridors.",
        "presets": [
            {
                "id": "kol-parkst-maidan",
                "title": "Park Street → Maidan Metro",
                "subtitle": "Central Kolkata walk preferring lit Park St & Park St Police Station",
                "origin_name": "Park Street / Camac Street Crossing",
                "origin": {"lat": 22.5513, "lng": 88.3529},
                "destination_name": "Maidan Metro Station, Chowringhee",
                "destination": {"lat": 22.5499, "lng": 88.3489},
            },
            {
                "id": "kol-secv-karunamoyee",
                "title": "Salt Lake Sector V → Karunamoyee Metro",
                "subtitle": "Late IT park exit staying on well-patrolled Salt Lake boulevard",
                "origin_name": "Webel More, Salt Lake Sector V",
                "origin": {"lat": 22.5735, "lng": 88.4331},
                "destination_name": "Karunamoyee Metro Station",
                "destination": {"lat": 22.5858, "lng": 88.4219},
            },
        ],
    },
]

# Real-world Indian Safe Havens across all 7 metros
CURATED_SAFE_HAVENS: list[dict[str, Any]] = [
    # DELHI NCR
    {"id": "del-h1", "city_id": "delhi", "name": "Hauz Khas Police Station", "kind": "police", "lat": 28.5494, "lng": 77.2066, "address": "Outer Ring Rd, Hauz Khas, New Delhi", "phone": "112"},
    {"id": "del-h2", "city_id": "delhi", "name": "Green Park Metro Pink Booth", "kind": "pink_booth", "lat": 28.5594, "lng": 77.2063, "address": "Aurobindo Marg, Green Park Metro Gate 2", "phone": "1091"},
    {"id": "del-h3", "city_id": "delhi", "name": "AIIMS New Delhi Emergency (24x7)", "kind": "hospital", "lat": 28.5672, "lng": 77.2100, "address": "Sri Aurobindo Marg, Ansari Nagar", "phone": "108"},
    {"id": "del-h4", "city_id": "delhi", "name": "Safdarjung Hospital Casualty", "kind": "hospital", "lat": 28.5679, "lng": 77.2060, "address": "Ansari Nagar West, New Delhi", "phone": "108"},
    {"id": "del-h5", "city_id": "delhi", "name": "Green Park Metro Station", "kind": "metro", "lat": 28.5597, "lng": 77.2068, "address": "Yellow Line, Aurobindo Marg", "phone": "155370"},
    {"id": "del-h6", "city_id": "delhi", "name": "Hauz Khas Metro Station", "kind": "metro", "lat": 28.5433, "lng": 77.2067, "address": "Yellow & Magenta Interchange", "phone": "155370"},
    {"id": "del-h7", "city_id": "delhi", "name": "Apollo Pharmacy 24x7 Green Park", "kind": "pharmacy_24x7", "lat": 28.5572, "lng": 77.2055, "address": "Green Park Main Market", "phone": "112"},
    {"id": "del-h8", "city_id": "delhi", "name": "Connaught Place Police Station", "kind": "police", "lat": 28.6345, "lng": 77.2152, "address": "Baba Kharak Singh Marg, CP", "phone": "112"},
    {"id": "del-h9", "city_id": "delhi", "name": "Rajiv Chowk Metro Pink Booth", "kind": "pink_booth", "lat": 28.6328, "lng": 77.2197, "address": "Connaught Place Central Park Gate", "phone": "1091"},
    {"id": "del-h10", "city_id": "delhi", "name": "Parliament Street Police Station", "kind": "police", "lat": 28.6258, "lng": 77.2140, "address": "Sansad Marg, New Delhi", "phone": "112"},
    {"id": "del-h11", "city_id": "delhi", "name": "Khan Market Metro Station", "kind": "metro", "lat": 28.6001, "lng": 77.2270, "address": "Violet Line, Subramania Bharti Marg", "phone": "155370"},
    {"id": "del-h12", "city_id": "delhi", "name": "Tughlak Road Police Station", "kind": "police", "lat": 28.6020, "lng": 77.2191, "address": "Dr APJ Abdul Kalam Rd", "phone": "112"},
    {"id": "del-h13", "city_id": "delhi", "name": "Max Super Speciality Hospital Saket", "kind": "hospital", "lat": 28.5276, "lng": 77.2122, "address": "Press Enclave Marg, Saket", "phone": "108"},
    {"id": "del-h14", "city_id": "delhi", "name": "Saket Police Station", "kind": "police", "lat": 28.5245, "lng": 77.2116, "address": "MB Road, Saket", "phone": "112"},
    {"id": "del-h15", "city_id": "delhi", "name": "Malviya Nagar Metro Station", "kind": "metro", "lat": 28.5279, "lng": 77.2060, "address": "Yellow Line, Press Enclave Rd", "phone": "155370"},
    {"id": "del-h16", "city_id": "delhi", "name": "Saket Pink Police Post", "kind": "pink_booth", "lat": 28.5289, "lng": 77.2185, "address": "District Centre Saket Plaza", "phone": "1091"},

    # MUMBAI
    {"id": "mum-h1", "city_id": "mumbai", "name": "Bandra Police Station", "kind": "police", "lat": 19.0586, "lng": 72.8347, "address": "Hill Road, Bandra West", "phone": "103"},
    {"id": "mum-h2", "city_id": "mumbai", "name": "Lilavati Hospital & Research Centre", "kind": "hospital", "lat": 19.0510, "lng": 72.8287, "address": "A-791 Bandra Reclamation", "phone": "108"},
    {"id": "mum-h3", "city_id": "mumbai", "name": "Bandra West Nirbhaya Police Post", "kind": "pink_booth", "lat": 19.0628, "lng": 72.8339, "address": "Linking Road Junction, Bandra West", "phone": "103"},
    {"id": "mum-h4", "city_id": "mumbai", "name": "Bandra Railway Station West", "kind": "metro", "lat": 19.0544, "lng": 72.8402, "address": "Station Rd, Bandra West", "phone": "139"},
    {"id": "mum-h5", "city_id": "mumbai", "name": "Wellness Forever 24x7 Pali Hill", "kind": "pharmacy_24x7", "lat": 19.0604, "lng": 72.8295, "address": "Pali Naka, Bandra West", "phone": "112"},
    {"id": "mum-h6", "city_id": "mumbai", "name": "Colaba Police Station", "kind": "police", "lat": 18.9182, "lng": 72.8296, "address": "Shahid Bhagat Singh Rd, Colaba", "phone": "103"},
    {"id": "mum-h7", "city_id": "mumbai", "name": "Marine Drive Police Station", "kind": "police", "lat": 18.9389, "lng": 72.8240, "address": "Netaji Subhash Chandra Bose Rd", "phone": "103"},
    {"id": "mum-h8", "city_id": "mumbai", "name": "Churchgate Station & Women's Helpdesk", "kind": "metro", "lat": 18.9352, "lng": 72.8272, "address": "Maharshi Karve Rd, Churchgate", "phone": "139"},
    {"id": "mum-h9", "city_id": "mumbai", "name": "Bombay Hospital (24x7 Emergency)", "kind": "hospital", "lat": 18.9408, "lng": 72.8286, "address": "12 Marine Lines, Mumbai", "phone": "108"},
    {"id": "mum-h10", "city_id": "mumbai", "name": "Kokilaben Dhirubhai Ambani Hospital", "kind": "hospital", "lat": 19.1310, "lng": 72.8249, "address": "Four Bungalows, Andheri West", "phone": "108"},
    {"id": "mum-h11", "city_id": "mumbai", "name": "Oshiwara Police Station", "kind": "police", "lat": 19.1432, "lng": 72.8331, "address": "New Link Rd, Andheri West", "phone": "103"},
    {"id": "mum-h12", "city_id": "mumbai", "name": "DN Nagar Metro Station", "kind": "metro", "lat": 19.1242, "lng": 72.8313, "address": "JP Road, Andheri West", "phone": "112"},

    # BENGALURU
    {"id": "blr-h1", "city_id": "bengaluru", "name": "Indiranagar Police Station", "kind": "police", "lat": 12.9767, "lng": 77.6378, "address": "100 Feet Rd, HAL 2nd Stage", "phone": "112"},
    {"id": "blr-h2", "city_id": "bengaluru", "name": "Indiranagar Metro Station", "kind": "metro", "lat": 12.9784, "lng": 77.6387, "address": "CMH Road, Indiranagar", "phone": "112"},
    {"id": "blr-h3", "city_id": "bengaluru", "name": "Halasuru Metro Pink Hoysala Post", "kind": "pink_booth", "lat": 12.9765, "lng": 77.6267, "address": "Old Madras Rd, Halasuru Metro", "phone": "1091"},
    {"id": "blr-h4", "city_id": "bengaluru", "name": "Chinmaya Mission Hospital (24x7)", "kind": "hospital", "lat": 12.9792, "lng": 77.6471, "address": "CMH Road, Indiranagar", "phone": "108"},
    {"id": "blr-h5", "city_id": "bengaluru", "name": "Apollo Pharmacy 24x7 CMH Rd", "kind": "pharmacy_24x7", "lat": 12.9781, "lng": 77.6340, "address": "CMH Road, Indiranagar", "phone": "112"},
    {"id": "blr-h6", "city_id": "bengaluru", "name": "Koramangala Police Station", "kind": "police", "lat": 12.9334, "lng": 77.6265, "address": "80 Feet Rd, Koramangala 4th Block", "phone": "112"},
    {"id": "blr-h7", "city_id": "bengaluru", "name": "St. John's Medical College Hospital", "kind": "hospital", "lat": 12.9298, "lng": 77.6203, "address": "Sarjapur Main Rd, Koramangala", "phone": "108"},
    {"id": "blr-h8", "city_id": "bengaluru", "name": "Cubbon Park Police Station", "kind": "police", "lat": 12.9787, "lng": 77.5993, "address": "Kasturba Road, Bengaluru", "phone": "112"},
    {"id": "blr-h9", "city_id": "bengaluru", "name": "MG Road Metro & Pink Hoysala Point", "kind": "pink_booth", "lat": 12.9756, "lng": 77.6066, "address": "MG Road Boulevard", "phone": "1091"},
    {"id": "blr-h10", "city_id": "bengaluru", "name": "Trinity Metro Station", "kind": "metro", "lat": 12.9729, "lng": 77.6170, "address": "MG Road, Trinity Circle", "phone": "112"},

    # HYDERABAD
    {"id": "hyd-h1", "city_id": "hyderabad", "name": "Cyberabad SHE Teams Booth (HITEC)", "kind": "pink_booth", "lat": 17.4465, "lng": 78.3812, "address": "Cyber Towers Circle, HITEC City", "phone": "100"},
    {"id": "hyd-h2", "city_id": "hyderabad", "name": "Madhapur Police Station", "kind": "police", "lat": 17.4483, "lng": 78.3915, "address": "Hi-Tech City Main Rd, Madhapur", "phone": "100"},
    {"id": "hyd-h3", "city_id": "hyderabad", "name": "Durgam Cheruvu Metro Station", "kind": "metro", "lat": 17.4430, "lng": 78.3877, "address": "Blue Line, Madhapur", "phone": "112"},
    {"id": "hyd-h4", "city_id": "hyderabad", "name": "Medicover Hospitals HITEC City", "kind": "hospital", "lat": 17.4455, "lng": 78.3845, "address": "Behind Cyber Towers, Madhapur", "phone": "108"},
    {"id": "hyd-h5", "city_id": "hyderabad", "name": "Raidurg Metro Station", "kind": "metro", "lat": 17.4422, "lng": 78.3773, "address": "Mindspace Junction", "phone": "112"},
    {"id": "hyd-h6", "city_id": "hyderabad", "name": "Jubilee Hills Police Station", "kind": "police", "lat": 17.4316, "lng": 78.4107, "address": "Road No. 36, Jubilee Hills", "phone": "100"},
    {"id": "hyd-h7", "city_id": "hyderabad", "name": "Jubilee Hills Checkpost Metro", "kind": "metro", "lat": 17.4287, "lng": 78.4126, "address": "Jubilee Hills Checkpost", "phone": "112"},
    {"id": "hyd-h8", "city_id": "hyderabad", "name": "Apollo Hospitals Jubilee Hills", "kind": "hospital", "lat": 17.4156, "lng": 78.4129, "address": "Film Nagar, Jubilee Hills", "phone": "108"},

    # PUNE
    {"id": "pun-h1", "city_id": "pune", "name": "Koregaon Park Police Station", "kind": "police", "lat": 18.5389, "lng": 73.8902, "address": "North Main Rd, Koregaon Park", "phone": "112"},
    {"id": "pun-h2", "city_id": "pune", "name": "Kalyani Nagar Metro Station", "kind": "metro", "lat": 18.5482, "lng": 73.9033, "address": "Nagar Rd, Kalyani Nagar", "phone": "112"},
    {"id": "pun-h3", "city_id": "pune", "name": "Jehangir Hospital (24x7)", "kind": "hospital", "lat": 18.5300, "lng": 73.8768, "address": "32 Sassoon Rd, Pune", "phone": "108"},
    {"id": "pun-h4", "city_id": "pune", "name": "Deccan Gymkhana Police Station", "kind": "police", "lat": 18.5177, "lng": 73.8419, "address": "JM Road, Deccan Gymkhana", "phone": "112"},
    {"id": "pun-h5", "city_id": "pune", "name": "FC Road Damini Squad Booth", "kind": "pink_booth", "lat": 18.5209, "lng": 73.8412, "address": "Goodluck Chowk, FC Road", "phone": "1091"},
    {"id": "pun-h6", "city_id": "pune", "name": "Deccan Gymkhana Metro Station", "kind": "metro", "lat": 18.5158, "lng": 73.8407, "address": "Aqua Line, Deccan", "phone": "112"},
    {"id": "pun-h7", "city_id": "pune", "name": "Sahyadri Hospital Deccan (24x7)", "kind": "hospital", "lat": 18.5142, "lng": 73.8351, "address": "Karve Rd, Deccan Gymkhana", "phone": "108"},

    # CHENNAI
    {"id": "chn-h1", "city_id": "chennai", "name": "Pondy Bazaar Police Station (R-4)", "kind": "police", "lat": 13.0417, "lng": 80.2361, "address": "Sir Thyagaraya Rd, T. Nagar", "phone": "112"},
    {"id": "chn-h2", "city_id": "chennai", "name": "T. Nagar Pink Patrol Helpdesk", "kind": "pink_booth", "lat": 13.0389, "lng": 80.2370, "address": "Usman Rd / Anna Salai Link", "phone": "181"},
    {"id": "chn-h3", "city_id": "chennai", "name": "Nandanam Metro Station", "kind": "metro", "lat": 13.0315, "lng": 80.2400, "address": "Anna Salai, Nandanam", "phone": "112"},
    {"id": "chn-h4", "city_id": "chennai", "name": "Apollo Hospitals Greams Road", "kind": "hospital", "lat": 13.0631, "lng": 80.2516, "address": "21 Greams Lane, Thousand Lights", "phone": "108"},
    {"id": "chn-h5", "city_id": "chennai", "name": "Shastri Nagar Police Station (J-5)", "kind": "police", "lat": 13.0044, "lng": 80.2646, "address": "2nd Avenue, Besant Nagar", "phone": "112"},
    {"id": "chn-h6", "city_id": "chennai", "name": "Fortis Malar Hospital Adyar", "kind": "hospital", "lat": 13.0102, "lng": 80.2591, "address": "52 1st Main Rd, Gandhi Nagar, Adyar", "phone": "108"},
    {"id": "chn-h7", "city_id": "chennai", "name": "MedPlus 24x7 Adyar Depot", "kind": "pharmacy_24x7", "lat": 13.0062, "lng": 80.2572, "address": "LB Road, Adyar", "phone": "112"},

    # KOLKATA
    {"id": "kol-h1", "city_id": "kolkata", "name": "Park Street Police Station", "kind": "police", "lat": 22.5529, "lng": 88.3556, "address": "88 Park Street, Kolkata", "phone": "100"},
    {"id": "kol-h2", "city_id": "kolkata", "name": "Park Street Winners Squad Post", "kind": "pink_booth", "lat": 22.5538, "lng": 88.3522, "address": "Park Street - Chowringhee Crossing", "phone": "1091"},
    {"id": "kol-h3", "city_id": "kolkata", "name": "Park Street Metro Station", "kind": "metro", "lat": 22.5551, "lng": 88.3518, "address": "Jawaharlal Nehru Rd", "phone": "112"},
    {"id": "kol-h4", "city_id": "kolkata", "name": "Maidan Metro Station", "kind": "metro", "lat": 22.5499, "lng": 88.3489, "address": "Chowringhee Rd, Maidan", "phone": "112"},
    {"id": "kol-h5", "city_id": "kolkata", "name": "SSKM / IPGMER Emergency (24x7)", "kind": "hospital", "lat": 22.5396, "lng": 88.3426, "address": "AJC Bose Rd, Bhowanipore", "phone": "108"},
    {"id": "kol-h6", "city_id": "kolkata", "name": "Bidhannagar Electronic Complex PS", "kind": "police", "lat": 22.5758, "lng": 88.4310, "address": "Sector V, Salt Lake", "phone": "100"},
    {"id": "kol-h7", "city_id": "kolkata", "name": "Karunamoyee Metro Station", "kind": "metro", "lat": 22.5858, "lng": 88.4219, "address": "East-West Metro, Salt Lake", "phone": "112"},
    {"id": "kol-h8", "city_id": "kolkata", "name": "Columbia Asia / Manipal Hospital Salt Lake", "kind": "hospital", "lat": 22.5608, "lng": 88.4126, "address": "IB-193 Sector III, Salt Lake", "phone": "108"},
]

# Instant local Indian landmarks for zero-latency autocomplete
LOCAL_LANDMARKS: list[dict[str, Any]] = [
    # Delhi
    {"name": "Hauz Khas Village", "display_name": "Hauz Khas Village, South Delhi", "lat": 28.5535, "lng": 77.1945, "city_id": "delhi"},
    {"name": "Green Park Metro Station", "display_name": "Green Park Metro Station, New Delhi", "lat": 28.5597, "lng": 77.2068, "city_id": "delhi"},
    {"name": "IIT Delhi Main Gate", "display_name": "IIT Delhi Main Gate, Hauz Khas", "lat": 28.5459, "lng": 77.1926, "city_id": "delhi"},
    {"name": "AIIMS New Delhi", "display_name": "AIIMS Hospital, Ansari Nagar, New Delhi", "lat": 28.5672, "lng": 77.2100, "city_id": "delhi"},
    {"name": "Connaught Place", "display_name": "Connaught Place Inner Circle, New Delhi", "lat": 28.6315, "lng": 77.2167, "city_id": "delhi"},
    {"name": "Rajiv Chowk Metro", "display_name": "Rajiv Chowk Metro Station, Connaught Place", "lat": 28.6328, "lng": 77.2197, "city_id": "delhi"},
    {"name": "Khan Market", "display_name": "Khan Market, New Delhi", "lat": 28.6001, "lng": 77.2270, "city_id": "delhi"},
    {"name": "India Gate", "display_name": "India Gate, Kartavya Path, New Delhi", "lat": 28.6129, "lng": 77.2295, "city_id": "delhi"},
    {"name": "Select Citywalk Saket", "display_name": "Select Citywalk Mall, Saket, New Delhi", "lat": 28.5286, "lng": 77.2193, "city_id": "delhi"},
    {"name": "Malviya Nagar Metro", "display_name": "Malviya Nagar Metro Station, New Delhi", "lat": 28.5279, "lng": 77.2060, "city_id": "delhi"},
    {"name": "Lajpat Nagar Market", "display_name": "Lajpat Nagar Central Market, New Delhi", "lat": 28.5677, "lng": 77.2433, "city_id": "delhi"},
    {"name": "CyberHub Gurugram", "display_name": "DLF CyberHub, Gurugram, NCR", "lat": 28.4950, "lng": 77.0895, "city_id": "delhi"},
    {"name": "Noida Sector 18 Metro", "display_name": "Sector 18 Metro Station, Noida, NCR", "lat": 28.5706, "lng": 77.3261, "city_id": "delhi"},
    # Mumbai
    {"name": "Carter Road Promenade", "display_name": "Carter Road, Bandra West, Mumbai", "lat": 19.0607, "lng": 72.8213, "city_id": "mumbai"},
    {"name": "Bandra Station West", "display_name": "Bandra Railway Station West, Mumbai", "lat": 19.0544, "lng": 72.8402, "city_id": "mumbai"},
    {"name": "Linking Road Bandra", "display_name": "Linking Road, Bandra West, Mumbai", "lat": 19.0644, "lng": 72.8358, "city_id": "mumbai"},
    {"name": "Colaba Causeway", "display_name": "Colaba Causeway, South Mumbai", "lat": 18.9220, "lng": 72.8316, "city_id": "mumbai"},
    {"name": "Churchgate Station", "display_name": "Churchgate Railway Station, Mumbai", "lat": 18.9352, "lng": 72.8272, "city_id": "mumbai"},
    {"name": "Marine Drive", "display_name": "Marine Drive Promenade, Mumbai", "lat": 18.9432, "lng": 72.8235, "city_id": "mumbai"},
    {"name": "Lokhandwala Complex", "display_name": "Lokhandwala Market, Andheri West, Mumbai", "lat": 19.1411, "lng": 72.8271, "city_id": "mumbai"},
    {"name": "DN Nagar Metro", "display_name": "DN Nagar Metro Station, Andheri West, Mumbai", "lat": 19.1242, "lng": 72.8313, "city_id": "mumbai"},
    {"name": "Kamala Mills Lower Parel", "display_name": "Kamala Mills Compound, Lower Parel, Mumbai", "lat": 19.0048, "lng": 72.8273, "city_id": "mumbai"},
    {"name": "Powai Hiranandani", "display_name": "Hiranandani Gardens, Powai, Mumbai", "lat": 19.1197, "lng": 72.9051, "city_id": "mumbai"},
    # Bengaluru
    {"name": "Indiranagar 100 Feet Road", "display_name": "100 Feet Road, Indiranagar, Bengaluru", "lat": 12.9718, "lng": 77.6412, "city_id": "bengaluru"},
    {"name": "Indiranagar Metro", "display_name": "Indiranagar Metro Station, CMH Rd, Bengaluru", "lat": 12.9784, "lng": 77.6387, "city_id": "bengaluru"},
    {"name": "Halasuru Metro", "display_name": "Halasuru Metro Station, Bengaluru", "lat": 12.9765, "lng": 77.6267, "city_id": "bengaluru"},
    {"name": "Koramangala 5th Block", "display_name": "Koramangala 5th Block, Bengaluru", "lat": 12.9352, "lng": 77.6245, "city_id": "bengaluru"},
    {"name": "St. John's Hospital Junction", "display_name": "St. John's Hospital, Koramangala, Bengaluru", "lat": 12.9298, "lng": 77.6203, "city_id": "bengaluru"},
    {"name": "Church Street", "display_name": "Church Street, Shanthala Nagar, Bengaluru", "lat": 12.9752, "lng": 77.6045, "city_id": "bengaluru"},
    {"name": "MG Road Metro", "display_name": "MG Road Metro Station, Bengaluru", "lat": 12.9756, "lng": 77.6066, "city_id": "bengaluru"},
    {"name": "Trinity Metro", "display_name": "Trinity Metro Station, MG Rd, Bengaluru", "lat": 12.9729, "lng": 77.6170, "city_id": "bengaluru"},
    {"name": "HSR Layout Sector 2", "display_name": "27th Main, HSR Layout, Bengaluru", "lat": 12.9116, "lng": 77.6474, "city_id": "bengaluru"},
    # Hyderabad
    {"name": "Mindspace HITEC City", "display_name": "Mindspace IT Park, HITEC City, Hyderabad", "lat": 17.4435, "lng": 78.3772, "city_id": "hyderabad"},
    {"name": "Durgam Cheruvu Metro", "display_name": "Durgam Cheruvu Metro Station, Hyderabad", "lat": 17.4430, "lng": 78.3877, "city_id": "hyderabad"},
    {"name": "Jubilee Hills Road 36", "display_name": "Road No. 36, Jubilee Hills, Hyderabad", "lat": 17.4326, "lng": 78.4071, "city_id": "hyderabad"},
    {"name": "Jubilee Hills Checkpost Metro", "display_name": "Jubilee Hills Checkpost Metro, Hyderabad", "lat": 17.4287, "lng": 78.4126, "city_id": "hyderabad"},
    {"name": "Banjara Hills Road 12", "display_name": "Road No. 12, Banjara Hills, Hyderabad", "lat": 17.4126, "lng": 78.4398, "city_id": "hyderabad"},
    {"name": "Gachibowli Circle", "display_name": "Gachibowli Flyover Circle, Hyderabad", "lat": 17.4401, "lng": 78.3489, "city_id": "hyderabad"},
    # Pune
    {"name": "Koregaon Park Lane 7", "display_name": "Lane 7, Koregaon Park, Pune", "lat": 18.5362, "lng": 73.8939, "city_id": "pune"},
    {"name": "Kalyani Nagar Metro", "display_name": "Kalyani Nagar Metro Station, Pune", "lat": 18.5482, "lng": 73.9033, "city_id": "pune"},
    {"name": "FC Road", "display_name": "Fergusson College Road, Shivajinagar, Pune", "lat": 18.5226, "lng": 73.8414, "city_id": "pune"},
    {"name": "Deccan Gymkhana Metro", "display_name": "Deccan Gymkhana Metro Station, Pune", "lat": 18.5158, "lng": 73.8407, "city_id": "pune"},
    {"name": "Viman Nagar Phoenix Mall", "display_name": "Phoenix Marketcity, Viman Nagar, Pune", "lat": 18.5622, "lng": 73.9167, "city_id": "pune"},
    # Chennai
    {"name": "Pondy Bazaar T. Nagar", "display_name": "Pondy Bazaar, T. Nagar, Chennai", "lat": 13.0405, "lng": 80.2337, "city_id": "chennai"},
    {"name": "Nandanam Metro", "display_name": "Nandanam Metro Station, Anna Salai, Chennai", "lat": 13.0315, "lng": 80.2400, "city_id": "chennai"},
    {"name": "Elliot's Beach Besant Nagar", "display_name": "Elliot's Beach, Besant Nagar, Chennai", "lat": 13.0002, "lng": 80.2721, "city_id": "chennai"},
    {"name": "Adyar Signal", "display_name": "Adyar Signal & Bus Depot, Chennai", "lat": 13.0067, "lng": 80.2565, "city_id": "chennai"},
    {"name": "Anna Nagar Tower Park", "display_name": "Anna Nagar Tower Park, Chennai", "lat": 13.0850, "lng": 80.2101, "city_id": "chennai"},
    # Kolkata
    {"name": "Park Street", "display_name": "Park Street / Camac St Crossing, Kolkata", "lat": 22.5513, "lng": 88.3529, "city_id": "kolkata"},
    {"name": "Maidan Metro", "display_name": "Maidan Metro Station, Chowringhee, Kolkata", "lat": 22.5499, "lng": 88.3489, "city_id": "kolkata"},
    {"name": "Esplanade", "display_name": "Esplanade Metro Hub, Kolkata", "lat": 22.5646, "lng": 88.3516, "city_id": "kolkata"},
    {"name": "Salt Lake Sector V", "display_name": "Webel More, Salt Lake Sector V, Kolkata", "lat": 22.5735, "lng": 88.4331, "city_id": "kolkata"},
    {"name": "Karunamoyee Metro", "display_name": "Karunamoyee Metro Station, Salt Lake, Kolkata", "lat": 22.5858, "lng": 88.4219, "city_id": "kolkata"},
]

# Corridor hotspot pockets (dark shortcuts, isolated park edges, unlit underpasses, crowded late bus stands)
# Placed realistically so direct shortcuts often carry higher risk than well-lit main avenues & safe-haven routes.
HOTSPOT_CLUSTERS: list[dict[str, Any]] = [
    # Delhi NCR clusters
    {"city_id": "delhi", "lat": 28.5558, "lng": 77.1986, "radius_km": 0.24, "count": 28, "bias": ["poor_lighting", "isolated_stretch", "harassment"], "note": "Unlit Deer Park / Hauz Khas perimeter lane after 9 PM"},
    {"city_id": "delhi", "lat": 28.5525, "lng": 77.2015, "radius_km": 0.22, "count": 18, "bias": ["poor_lighting", "stalking"], "note": "Dimly lit residential cut-through behind Hauz Khas Enclave"},
    {"city_id": "delhi", "lat": 28.6188, "lng": 77.2215, "radius_km": 0.35, "count": 26, "bias": ["isolated_stretch", "poor_lighting", "unsafe_transit"], "note": "Isolated boulevard edge near Janpath underpass at night"},
    {"city_id": "delhi", "lat": 28.6115, "lng": 77.2240, "radius_km": 0.30, "count": 20, "bias": ["poor_lighting", "theft_snatching"], "note": "Low-footfall stretch along inner circle connecting lanes"},
    {"city_id": "delhi", "lat": 28.5262, "lng": 77.2135, "radius_km": 0.26, "count": 24, "bias": ["poor_lighting", "harassment", "unsafe_transit"], "note": "Dimly lit service road & informal auto stand behind Saket"},
    {"city_id": "delhi", "lat": 28.5655, "lng": 77.2360, "radius_km": 0.40, "count": 22, "bias": ["theft_snatching", "harassment"], "note": "Late-night crowd bottleneck & poorly lit footbridge approach"},
    {"city_id": "delhi", "lat": 28.5450, "lng": 77.1965, "radius_km": 0.30, "count": 18, "bias": ["poor_lighting", "isolated_stretch"], "note": "Sparse lighting near outer ring service lane"},
    {"city_id": "delhi", "lat": 28.4970, "lng": 77.0840, "radius_km": 0.45, "count": 18, "bias": ["isolated_stretch", "unsafe_transit"], "note": "Deserted highway underpass walkway near CyberCity"},

    # Mumbai clusters
    {"city_id": "mumbai", "lat": 19.0558, "lng": 72.8288, "radius_km": 0.25, "count": 26, "bias": ["poor_lighting", "isolated_stretch", "stalking"], "note": "Quiet Pali Village interior lane with broken streetlights"},
    {"city_id": "mumbai", "lat": 19.0575, "lng": 72.8375, "radius_km": 0.22, "count": 20, "bias": ["harassment", "unsafe_transit", "theft_snatching"], "note": "Congested late-night auto cluster approaching Bandra Station"},
    {"city_id": "mumbai", "lat": 18.9288, "lng": 72.8304, "radius_km": 0.24, "count": 24, "bias": ["poor_lighting", "isolated_stretch"], "note": "Closed commercial office lanes around Kala Ghoda / Fort after 10 PM"},
    {"city_id": "mumbai", "lat": 19.1338, "lng": 72.8305, "radius_km": 0.30, "count": 24, "bias": ["poor_lighting", "harassment", "unsafe_transit"], "note": "Unlit connector lane off Veera Desai / Four Bungalows"},
    {"city_id": "mumbai", "lat": 19.0065, "lng": 72.8315, "radius_km": 0.30, "count": 22, "bias": ["isolated_stretch", "poor_lighting"], "note": "Industrial mill compound backroad with sparse night footfall"},
    {"city_id": "mumbai", "lat": 19.0200, "lng": 72.8410, "radius_km": 0.35, "count": 18, "bias": ["theft_snatching", "unsafe_transit"], "note": "Late-night station foot-overbridge approaches"},

    # Bengaluru clusters
    {"city_id": "bengaluru", "lat": 12.9742, "lng": 77.6342, "radius_km": 0.25, "count": 28, "bias": ["poor_lighting", "isolated_stretch", "stalking"], "note": "Tree-canopied residential cross-street with dark patches in Indiranagar"},
    {"city_id": "bengaluru", "lat": 12.9735, "lng": 77.6305, "radius_km": 0.22, "count": 18, "bias": ["poor_lighting", "harassment"], "note": "Quiet Halasuru inner lane lacking active CCTV or shops"},
    {"city_id": "bengaluru", "lat": 12.9315, "lng": 77.6228, "radius_km": 0.24, "count": 24, "bias": ["poor_lighting", "harassment", "theft_snatching"], "note": "Unlit inner cross-road behind Koramangala 5th Block"},
    {"city_id": "bengaluru", "lat": 12.9740, "lng": 77.6115, "radius_km": 0.26, "count": 22, "bias": ["isolated_stretch", "poor_lighting"], "note": "Quiet side lane off MG Road / Mayo Hall after shops close"},
    {"city_id": "bengaluru", "lat": 12.9145, "lng": 77.6420, "radius_km": 0.35, "count": 20, "bias": ["poor_lighting", "isolated_stretch"], "note": "Dark outer sector lane near HSR lake road"},

    # Hyderabad clusters
    {"city_id": "hyderabad", "lat": 17.4418, "lng": 78.3822, "radius_km": 0.25, "count": 26, "bias": ["poor_lighting", "isolated_stretch", "unsafe_transit"], "note": "Unlit service lane near Inorbit / Durgam Cheruvu approach"},
    {"city_id": "hyderabad", "lat": 17.4302, "lng": 78.4096, "radius_km": 0.24, "count": 22, "bias": ["isolated_stretch", "poor_lighting", "stalking"], "note": "Quiet uphill residential lane off Jubilee Hills Rd 36"},
    {"city_id": "hyderabad", "lat": 17.4420, "lng": 78.3560, "radius_km": 0.38, "count": 20, "bias": ["poor_lighting", "unsafe_transit"], "note": "Sparse pedestrian sidewalks along Gachibowli flyover ramp"},
    {"city_id": "hyderabad", "lat": 17.4160, "lng": 78.4430, "radius_km": 0.35, "count": 18, "bias": ["poor_lighting", "harassment"], "note": "Low-visibility stretch near Banjara Hills side lane"},

    # Pune clusters
    {"city_id": "pune", "lat": 18.5422, "lng": 73.8986, "radius_km": 0.26, "count": 26, "bias": ["poor_lighting", "isolated_stretch", "harassment"], "note": "Dimly lit riverside bridge approach between Koregaon Park & Kalyani Nagar"},
    {"city_id": "pune", "lat": 18.5186, "lng": 73.8388, "radius_km": 0.24, "count": 22, "bias": ["poor_lighting", "stalking", "theft_snatching"], "note": "Quiet interior lane behind Deccan Gymkhana after 9:30 PM"},
    {"city_id": "pune", "lat": 18.5600, "lng": 73.9100, "radius_km": 0.35, "count": 18, "bias": ["isolated_stretch", "unsafe_transit"], "note": "Unlit corner plot stretch near Viman Nagar"},

    # Chennai clusters
    {"city_id": "chennai", "lat": 13.0355, "lng": 80.2368, "radius_km": 0.25, "count": 26, "bias": ["poor_lighting", "harassment", "theft_snatching"], "note": "Narrow T. Nagar interior lane poorly lit after shop shutdown"},
    {"city_id": "chennai", "lat": 13.0032, "lng": 80.2642, "radius_km": 0.26, "count": 22, "bias": ["isolated_stretch", "poor_lighting", "stalking"], "note": "Quiet Besant Nagar interior avenue away from 2nd Avenue"},
    {"city_id": "chennai", "lat": 13.0580, "lng": 80.2540, "radius_km": 0.35, "count": 18, "bias": ["unsafe_transit", "poor_lighting"], "note": "Dim subway pedestrian underpass near Anna Salai"},

    # Kolkata clusters
    {"city_id": "kolkata", "lat": 22.5504, "lng": 88.3506, "radius_km": 0.22, "count": 24, "bias": ["poor_lighting", "isolated_stretch", "harassment"], "note": "Dimly lit Maidan edge & quiet Russell Street shortcut at night"},
    {"city_id": "kolkata", "lat": 22.5795, "lng": 88.4275, "radius_km": 0.30, "count": 24, "bias": ["isolated_stretch", "poor_lighting", "unsafe_transit"], "note": "Deserted IT campus perimeter road after 9 PM in Sector V"},
    {"city_id": "kolkata", "lat": 22.5610, "lng": 88.3540, "radius_km": 0.32, "count": 18, "bias": ["theft_snatching", "unsafe_transit"], "note": "Late-night bus terminus edge near Esplanade"},
]

CATEGORY_TEMPLATES: dict[str, list[str]] = {
    "poor_lighting": [
        "Multiple streetlights out along this stretch; very low visibility after 8:30 PM.",
        "Heavy tree canopy blocking streetlights; dark pedestrian footpath.",
        "Underpass / service lane completely unlit during night hours.",
        "Flickering street lamps and shadowed building setback along the sidewalk.",
    ],
    "harassment": [
        "Reported verbal harassment / catcalling near closed storefronts after 9 PM.",
        "Groups loitering near informal parking lot making pedestrians uncomfortable.",
        "Late-evening eve-teasing reported near unmarked bus stop.",
    ],
    "isolated_stretch": [
        "Zero open shops and very sparse pedestrian footfall after 9 PM.",
        "Long compound-wall stretch with no active exits or security guards.",
        "Deserted office-complex lane once evening shifts wrap up.",
    ],
    "stalking": [
        "Suspicious two-wheeler slowing down repeatedly beside solo walkers.",
        "Report of someone tailing a commuter from the transit exit.",
    ],
    "theft_snatching": [
        "Phone snatching incident reported on dark corner near main road turn.",
        "Bag-snatching alert reported by late-night commuter.",
    ],
    "unsafe_transit": [
        "Unregulated auto/e-rickshaw stand with poor lighting and no CCTV.",
        "Isolated bus shelter with broken lighting and minimal crowd.",
    ],
    "positive_patrol": [
        "Well-lit main street with visible police PCR patrol and open shops.",
        "Active Pink Police booth and steady pedestrian presence until midnight.",
    ],
}

DATA_SOURCES = [
    "Community Safety Audit",
    "Municipal Streetlight Audit",
    "SafeCity Public Corpus",
    "Commuter Night Check-in",
]


def _offset_lat_lng(lat: float, lng: float, dist_km: float, bearing_rad: float) -> tuple[float, float]:
    dlat = (dist_km / 111.0) * math.cos(bearing_rad)
    dlng = (dist_km / (111.0 * max(0.2, math.cos(math.radians(lat))))) * math.sin(bearing_rad)
    return round(lat + dlat, 6), round(lng + dlng, 6)


# Merge global cities, havens, landmarks & risk clusters into core collections
for _c in CITIES:
    _c.setdefault("country_code", "IN")
    _c.setdefault("country_name", "India")
    _c.setdefault("emergency_number", "112")
    _c.setdefault("women_helpline", "1091")

CITIES.extend(GLOBAL_CITIES)
CURATED_SAFE_HAVENS.extend(GLOBAL_SAFE_HAVENS)
LOCAL_LANDMARKS.extend(GLOBAL_LANDMARKS)
for _gc in GLOBAL_RISK_CLUSTERS:
    HOTSPOT_CLUSTERS.append(
        {
            "city_id": _gc["city_id"],
            "lat": _gc["lat"],
            "lng": _gc["lng"],
            "radius_km": 0.35,
            "count": _gc["count"],
            "bias": _gc["categories"],
            "note": _gc["note"],
        }
    )


def generate_seed_incidents() -> list[dict[str, Any]]:
    """Deterministically generate structured realistic global & Indian safety incident records."""
    rng = random.Random(20260401)
    now = datetime.now(timezone.utc)
    records: list[dict[str, Any]] = []

    # 1. Clustered hotspot incidents (makes route comparison genuinely distinct!)
    for cluster in HOTSPOT_CLUSTERS:
        for i in range(cluster["count"]):
            # Gaussian-like radial spread so core is denser
            dist = abs(rng.gauss(0, cluster["radius_km"] * 0.45))
            dist = min(dist, cluster["radius_km"])
            bearing = rng.uniform(0, 2 * math.pi)
            lat, lng = _offset_lat_lng(cluster["lat"], cluster["lng"], dist, bearing)

            category = rng.choice(cluster["bias"])
            if category in ("harassment", "stalking"):
                severity = rng.choices([3, 4, 5], weights=[2, 5, 3])[0]
            elif category in ("theft_snatching", "unsafe_transit"):
                severity = rng.choices([2, 3, 4], weights=[2, 5, 3])[0]
            else:
                severity = rng.choices([2, 3, 4], weights=[3, 5, 2])[0]

            days_ago = rng.randint(1, 160)
            reported_at = (now - timedelta(days=days_ago, hours=rng.randint(0, 23))).isoformat()
            tod = rng.choices(["night", "late_night", "evening"], weights=[5, 4, 1])[0]
            desc = cluster["note"] if i == 0 else rng.choice(CATEGORY_TEMPLATES[category])

            records.append(
                {
                    "city_id": cluster["city_id"],
                    "lat": lat,
                    "lng": lng,
                    "category": category,
                    "severity": severity,
                    "time_of_day": tod,
                    "description": desc,
                    "source": rng.choice(DATA_SOURCES),
                    "reported_at": reported_at,
                    "verified": 1 if rng.random() < 0.65 else 0,
                    "is_positive": 0,
                }
            )

    # 2. City-wide background distribution (scattered across each metro so zooming anywhere shows rich data)
    for city in CITIES:
        c_lat = city["center"]["lat"]
        c_lng = city["center"]["lng"]
        for _ in range(42):
            dist = rng.uniform(0.5, 4.2)
            bearing = rng.uniform(0, 2 * math.pi)
            lat, lng = _offset_lat_lng(c_lat, c_lng, dist, bearing)
            category = rng.choices(
                ["poor_lighting", "isolated_stretch", "harassment", "unsafe_transit", "theft_snatching", "stalking"],
                weights=[30, 24, 16, 12, 10, 8],
            )[0]
            severity = rng.choices([1, 2, 3, 4], weights=[15, 35, 35, 15])[0]
            days_ago = rng.randint(2, 240)
            records.append(
                {
                    "city_id": city["id"],
                    "lat": lat,
                    "lng": lng,
                    "category": category,
                    "severity": severity,
                    "time_of_day": rng.choices(["night", "late_night", "evening"], weights=[5, 3, 2])[0],
                    "description": rng.choice(CATEGORY_TEMPLATES[category]),
                    "source": rng.choice(DATA_SOURCES),
                    "reported_at": (now - timedelta(days=days_ago)).isoformat(),
                    "verified": 1 if rng.random() < 0.5 else 0,
                    "is_positive": 0,
                }
            )

    # 3. Positive safety observations near Safe Havens (well-lit & patrolled zones)
    for haven in CURATED_SAFE_HAVENS:
        if haven["kind"] in ("police", "pink_booth", "metro"):
            lat, lng = _offset_lat_lng(haven["lat"], haven["lng"], 0.04, rng.uniform(0, 2 * math.pi))
            records.append(
                {
                    "city_id": haven["city_id"],
                    "lat": lat,
                    "lng": lng,
                    "category": "positive_patrol",
                    "severity": 1,
                    "time_of_day": "night",
                    "description": f"Verified safe corridor near {haven['name']} with active night lighting & patrol.",
                    "source": "Saathi Community Check",
                    "reported_at": (now - timedelta(days=rng.randint(1, 20))).isoformat(),
                    "verified": 1,
                    "is_positive": 1,
                }
            )

    return records


def infer_city_id(lat: float, lng: float) -> str:
    """Find the closest curated global metro (~50 km radius), or return 'global' for any city worldwide."""
    best_city = "global"
    best_dist_sq = float("inf")
    for city in CITIES:
        dlat = lat - city["center"]["lat"]
        dlng = lng - city["center"]["lng"]
        dist_sq = dlat * dlat + dlng * dlng
        if dist_sq < best_dist_sq:
            best_dist_sq = dist_sq
            best_city = city["id"]
    return best_city if best_dist_sq <= 0.45 * 0.45 else "global"
