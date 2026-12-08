from __future__ import annotations

from typing import Literal

import httpx

from .config import GEMINI_API_KEY
from .models import CompanionChatRequest, CompanionChatResponse
from .security import sanitize_prompt_text


PERSONA_BIOS = {
    "saathi": "You are Saathi, a calm, protective AI night-walk safety companion for women in India.",
    "didi": "You are acting as the caller's caring elder sister (Didi) on a live phone call, telling her you and family are waiting right outside the main gate/crossing to pick her up.",
    "mom": "You are acting as the caller's warm, reassuring mother (Mom) on a live phone call, checking how close she is and saying dinner is ready and Papa is standing outside the gate.",
    "papa": "You are acting as the caller's protective father (Papa) on a live phone call, telling her firmly and warmly that you have reached the main road in the car and are waiting right ahead.",
}


def _build_system_prompt(req: CompanionChatRequest) -> str:
    if req.language == "hi":
        lang_note = "Respond strictly in natural spoken Hindi (Devanagari script), warm, calm, and reassuring like a phone call."
    elif req.language == "hinglish":
        lang_note = "Respond naturally in warm conversational Hinglish (Hindi in Roman script mixed with everyday Indian English)."
    else:
        lang_note = "Respond naturally in warm, calm, reassuring Indian English, like a caring friend on a live phone call."

    ctx_parts = []
    if req.route_safety_score is not None:
        ctx_parts.append(f"Current route safety score: {req.route_safety_score}/100")
    if req.eta_minutes is not None:
        ctx_parts.append(f"Estimated walk time remaining: {req.eta_minutes:.0f} minutes")
    safe_haven = sanitize_prompt_text(req.nearest_haven_name, max_len=100)
    if safe_haven:
        dist_txt = f" ({int(req.nearest_haven_distance_m)}m away)" if req.nearest_haven_distance_m else ""
        ctx_parts.append(f"Nearest verified safe haven: {safe_haven}{dist_txt}")
    safe_alert = sanitize_prompt_text(req.upcoming_alert, max_len=160)
    if safe_alert:
        ctx_parts.append(f"Upcoming street caution: {safe_alert}")
    context_str = "; ".join(ctx_parts) if ctx_parts else "User is walking alone in an Indian city at night."

    bio = PERSONA_BIOS.get(req.persona, PERSONA_BIOS["saathi"])
    return (
        f"{bio} {lang_note} Keep responses concise (2-3 natural spoken sentences, no markdown bullets or asterisks) so they sound completely real when spoken aloud over a phone call. "
        "If the user feels followed or threatened, stay calm, keep talking as if waiting right ahead, guide them toward the nearest safe haven or lit open shop, and remind them they can tap SOS (112 / 1091). "
        f"Live walk context: {context_str}"
    )


def _detect_action(text: str) -> Literal["none", "reroute_haven", "open_sos", "trigger_fake_call"]:
    t = text.lower()
    if any(k in t for k in ("sos", "emergency", "help me", "police", "attack", "danger", "bachao", "call 112", "1091", "बचाओ")):
        return "open_sos"
    if any(k in t for k in ("follow", "stalk", "creepy", "behind me", "peeche", "peecha", "scared", "dar", "unsafe", "safe place", "nearest", "haven", "booth", "पीछे", "डर")):
        return "reroute_haven"
    if any(k in t for k in ("fake call", "ring my phone", "pretend call")):
        return "trigger_fake_call"
    return "none"


def _local_companion_reply(req: CompanionChatRequest) -> CompanionChatResponse:
    t = req.message.lower()
    action = _detect_action(req.message)
    haven = req.nearest_haven_name or "the nearest lit main road or metro gate"
    haven_dist = f"{int(req.nearest_haven_distance_m)} meters" if req.nearest_haven_distance_m else "nearby"
    eta = f"{max(1, int(round(req.eta_minutes)))} minutes" if req.eta_minutes else "a few minutes"

    lang = req.language

    if action == "open_sos":
        if lang == "hi":
            reply = f"मैं बिल्कुल आपके साथ हूँ, घबराइए मत। अभी SOS बटन दबाइए ताकि 112 या 1091 पर तुरंत कॉल लग सके। सीधे {haven} की तरफ बढ़ें, मैं लाइन पर हूँ।"
        elif lang == "hinglish":
            reply = f"Main bilkul yahin hoon, ghabrao mat. Abhi SOS button dabao taaki 112 ya 1091 par turant call lag sake aur live location share ho jaye. Seedha {haven} ki taraf chalo."
        else:
            reply = f"I am right here with you, take a breath. Tap SOS now to dial 112 or 1091 and share your live GPS immediately. Head straight toward {haven} ({haven_dist}) and stay in the light."
        return CompanionChatResponse(reply=reply, suggested_action="open_sos", provider="saathi_local")

    if any(k in t for k in ("follow", "behind", "peeche", "peecha", "stalk", "creepy", "पीछे")):
        if lang == "hi":
            reply = f"हाँ सुनो, मैं और पापा बस सामने मोड़ पर ही खड़े हैं! तेज़ कदम चलो और सीधे {haven} ({haven_dist}) या किसी खुली दुकान की तरफ मुड़ जाओ। फोन मत काटना, मुझसे बात करती रहो।"
        elif lang == "hinglish":
            reply = f"Haan suno, main aur bhaiya bas corner par pahunch rahe hain! Tez kadam rakho aur {haven} ({haven_dist}) ki taraf mud jao — neeche Reroute button daba sakti ho. Line par raho, baat karti raho."
        else:
            reply = f"Stay right on the line with me — speak out loud that we're waiting right at the gate ahead. Pick up your pace toward {haven} ({haven_dist}) or any lit open shop, and tap Reroute to Safe Haven below."
        return CompanionChatResponse(reply=reply, suggested_action="reroute_haven", provider="saathi_local")

    if req.persona in ("didi", "mom", "papa") or any(k in t for k in ("pretend", "act like", "sister", "didi", "dad", "papa", "mom", "waiting")):
        who_hi = {"didi": "मैं और भैया", "mom": "मैं और पापा", "papa": "मैं गाड़ी लेकर"}.get(req.persona, "मैं और पापा")
        if lang == "hi":
            reply = f"हाँ बेटा, {who_hi} बस मुख्य गेट के बाहर ही इंतज़ार कर रहे हैं। बस {eta} और लगेंगे न? ठीक है, सीधी रोशनी वाली सड़क से आ जाओ, मैं फोन पर ही हूँ।"
        elif lang == "hinglish":
            reply = f"Haan bol! Main bas main gate ke bahar hi khada hoon car lekar, sab wait kar rahe hain. Bas {eta} aur lagenge na? Seedha main road se aaja, phone mat kaatna."
        else:
            reply = f"Hey! Yeah, I just pulled up right outside the main crossing, we're waiting for you here. Only about {eta} left, right? Stay on the main road and keep me on the line till you spot me."
        return CompanionChatResponse(reply=reply, suggested_action="none", provider="saathi_local")

    if any(k in t for k in ("safe", "haven", "police", "hospital", "metro", "where", "kahan", "कहाँ")):
        score_str = f"{req.route_safety_score}/100" if req.route_safety_score is not None else "monitored"
        if lang == "hi":
            reply = f"आपके सबसे पास सुरक्षित स्थान {haven} है, जो लगभग {haven_dist} दूर है। आपके रास्ते का सुरक्षा स्कोर {score_str} है और करीब {eta} बाकी हैं।"
        elif lang == "hinglish":
            reply = f"Aapke paas sabse nazdeeki safe haven {haven} hai, sirf {haven_dist} door. Current route ka safety score {score_str} hai aur pahunchne mein lagbhag {eta} lagenge."
        else:
            reply = f"Your closest verified safe haven is {haven}, {haven_dist} away. Your current route scores {score_str} for safety with around {eta} left."
        return CompanionChatResponse(reply=reply, suggested_action="reroute_haven", provider="saathi_local")

    if lang == "hi":
        reply = f"मैं सुन रही हूँ और पूरे रास्ते आपके साथ कॉल पर हूँ। बस {eta} का रास्ता बचा है और {haven} पास में ({haven_dist}) है। आराम से चलें और कुछ भी अजीब लगे तो तुरंत बोलें।"
    elif lang == "hinglish":
        reply = f"Main sun rahi hoon aur poore raste aapke saath call par hoon. Sirf {eta} bache hain aur {haven} aapke paas ({haven_dist}) hai. Roshni wali side par chalo, aur kuch bhi ajeeb lage toh turant batao."
    else:
        reply = f"I'm right here with you on the call. You have about {eta} to go, and {haven} is nearby ({haven_dist}). Keep a steady pace, stay on the brighter footpath, and tell me straight away if anything feels off."
    return CompanionChatResponse(reply=reply, suggested_action=action, provider="saathi_local")


async def generate_companion_reply(req: CompanionChatRequest) -> CompanionChatResponse:
    if not GEMINI_API_KEY:
        return _local_companion_reply(req)

    action = _detect_action(req.message)
    contents = []
    for turn in req.history[-6:]:
        role = "model" if turn.role == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": turn.content[:500]}]})
    contents.append({"role": "user", "parts": [{"text": req.message}]})

    payload = {
        "system_instruction": {"parts": [{"text": _build_system_prompt(req)}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.65, "maxOutputTokens": 180},
    }

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if text:
                    return CompanionChatResponse(reply=text, suggested_action=action, provider="gemini")
    except Exception:
        pass

    return _local_companion_reply(req)
