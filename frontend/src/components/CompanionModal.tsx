import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { saathiApi } from '../api/client';
import type { CompanionPersona, LatLng, SafeHaven, VoiceLang } from '../types';

interface CompanionModalProps {
  open: boolean;
  minimized: boolean;
  onMinimize: () => void;
  onRestore: () => void;
  onClose: () => void;
  language: VoiceLang;
  onChangeLanguage: (lang: VoiceLang) => void;
  persona: CompanionPersona;
  onChangePersona: (p: CompanionPersona) => void;
  speak: (text: string, force?: boolean, kind?: 'alert' | 'milestone' | 'system') => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
  userPos: LatLng | null;
  routeSafetyScore?: number;
  etaMinutes?: number;
  nearestHaven: SafeHaven | null;
  upcomingAlert?: string;
  emergencyNumber?: string;
  onRerouteToHaven: (haven: SafeHaven) => void;
  onOpenSos: () => void;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  action?: 'none' | 'reroute_haven' | 'open_sos' | 'trigger_fake_call';
}

const PERSONA_META: Record<CompanionPersona, { title: string; badge: string; initial: string }> = {
  saathi: { title: 'Saathi AI', badge: 'Safety Companion', initial: 'S' },
  didi: { title: 'Didi ❤️', badge: 'Live Roleplay Call', initial: 'D' },
  mom: { title: 'Mom', badge: 'Live Roleplay Call', initial: 'M' },
  papa: { title: 'Papa', badge: 'Live Roleplay Call', initial: 'P' },
};

const QUICK_PROMPTS: Record<VoiceLang, string[]> = {
  en: [
    "Someone's walking behind me",
    "Pretend you're waiting right outside",
    'Where is the nearest police booth?',
    'Stay on the line till I reach home',
  ],
  hinglish: [
    'Koi mere peeche chal raha hai',
    'Bolo ki tum aur Papa gate par khade ho',
    'Sabse paas police booth kahan hai?',
    'Jab tak ghar na pahunchu phone par raho',
  ],
  hi: [
    'कोई मेरे पीछे चल रहा है',
    'बोलो कि तुम गेट के बाहर इंतज़ार कर रही हो',
    'सबसे पास पुलिस बूथ या सुरक्षित जगह कहाँ है?',
    'जब तक मैं घर न पहुँचूँ फोन पर रहो',
  ],
  es: [
    'Alguien camina detrás de mí',
    'Finge que me estás esperando afuera',
    '¿Dónde está el lugar seguro más cercano?',
    'Quédate en la línea hasta que llegue a casa',
  ],
  fr: [
    "Quelqu'un marche derrière moi",
    "Fais semblant de m'attendre juste dehors",
    'Où est le lieu sûr le plus proche ?',
    "Reste en ligne jusqu'à ce que je rentre",
  ],
};

function getOpeningLine(persona: CompanionPersona, lang: VoiceLang): string {
  if (persona === 'didi' || persona === 'mom' || persona === 'papa') {
    if (lang === 'hi') {
      return 'हाँ बेटा, मैंने अभी कॉल किया — मैं बस मुख्य रोड पर ही पहुँच गया हूँ। सीधी रोशनी वाली सड़क से आ जाओ, मैं फोन पर ही हूँ!';
    }
    if (lang === 'hinglish') {
      return 'Haan hello! Main bas main gate ke bahar hi khada hoon car lekar. Kitni der lagegi? Seedha main road se aaja, phone mat kaatna!';
    }
    if (lang === 'es') {
      return '¡Hola! Ya llegué afuera en la avenida principal, aquí te estamos esperando. Sigue por la calle bien iluminada y quédate en la llamada conmigo.';
    }
    if (lang === 'fr') {
      return "Coucou ! Je viens d'arriver devant la rue principale, on t'attend ici. Reste sur l'avenue éclairée et ne raccroche pas.";
    }
    return "Hey! Just pulled up outside the main crossing, we're waiting right here for you. Keep walking along the main lit road and stay on the call with me.";
  }
  if (lang === 'hi') {
    return 'नमस्ते! मैं साथी हूँ, आपकी सुरक्षा सहेली। मैं पूरे रास्ते आपके साथ लाइव कॉल पर हूँ — आराम से चलें और कुछ भी असुरक्षित लगे तो तुरंत बताएं।';
  }
  if (lang === 'hinglish') {
    return 'Hey! Main Saathi bol rahi hoon. Main poore raste live call par hoon — aaram se chalo, aur kuch bhi uncomfortable lage toh turant bolo.';
  }
  if (lang === 'es') {
    return '¡Hola! Soy Saathi AI, tu compañera de seguridad. Estoy en línea contigo durante todo tu camino — camina tranquila y avísame si algo se siente inseguro.';
  }
  if (lang === 'fr') {
    return "Salut ! Je suis Saathi AI, ta compagne de sécurité. Je reste en ligne avec toi tout le trajet — marche sereinement et dis-moi tout de suite si quelque chose te met mal à l'aise.";
  }
  return "Hey! It's Saathi AI, your safety companion. I'm right here on the call for your entire walk — keep a steady pace and tell me immediately if anything feels off.";
}

export const CompanionModal: React.FC<CompanionModalProps> = ({
  open,
  minimized,
  onMinimize,
  onRestore,
  onClose,
  language,
  onChangeLanguage,
  persona,
  onChangePersona,
  speak,
  stopSpeaking,
  isSpeaking,
  userPos,
  routeSafetyScore,
  etaMinutes,
  nearestHaven,
  upcomingAlert,
  emergencyNumber = '112',
  onRerouteToHaven,
  onOpenSos,
}) => {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [listening, setListening] = useState(false);
  const [micHint, setMicHint] = useState<string | null>(null);
  const [callSec, setCallSec] = useState(0);
  const [providerLabel, setProviderLabel] = useState<'gemini' | 'saathi_local'>('saathi_local');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setCallSec(0);
      return;
    }

    const greeting = getOpeningLine(persona, language);
    setMessages([{ role: 'assistant', content: greeting }]);
    if (autoSpeak) speak(greeting, true, 'system');

    const timer = window.setInterval(() => setCallSec((s) => s + 1), 1000);
    return () => {
      window.clearInterval(timer);
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, persona]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  if (!open) return null;

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const meta = PERSONA_META[persona];

  // Floating Minimized Live Call Pill so user can watch live map while on call!
  if (minimized) {
    return (
      <div className="fixed top-20 right-4 z-[880] flex items-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-950/95 via-slate-900/95 to-teal-950/95 border border-indigo-400/50 px-3.5 py-2 shadow-2xl backdrop-blur-xl">
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
        <div className="text-xs">
          <div className="font-bold text-white leading-none">{meta.title}</div>
          <div className="text-[10px] text-emerald-300 mt-0.5">
            {isSpeaking ? 'Speaking...' : `Live Call · ${formatTimer(callSec)}`}
          </div>
        </div>
        <button
          type="button"
          onClick={onRestore}
          title="Expand Live Call"
          className="rounded-full bg-indigo-500/25 hover:bg-indigo-500/40 p-1.5 text-indigo-100 cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="End Call"
          className="rounded-full bg-rose-600 hover:bg-rose-500 p-1.5 text-white cursor-pointer"
        >
          <PhoneOff className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    const nextHistory: ChatMsg[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await saathiApi.companionChat({
        message: trimmed,
        language,
        persona,
        emergency_number: emergencyNumber,
        user_lat: userPos?.lat,
        user_lng: userPos?.lng,
        route_safety_score: routeSafetyScore,
        eta_minutes: etaMinutes,
        nearest_haven_name: nearestHaven?.name,
        nearest_haven_distance_m: nearestHaven?.distance_m ?? undefined,
        upcoming_alert: upcomingAlert,
        history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      });
      setProviderLabel(res.provider);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, action: res.suggested_action },
      ]);
      if (autoSpeak) speak(res.reply, true, 'system');
    } catch {
      const fallback =
        language === 'hi'
          ? `मैं लाइन पर हूँ, घबराइए मत। मुख्य रोशनी वाली सड़क पर चलें और ज़रूरत हो तो SOS ${emergencyNumber} दबाएं।`
          : language === 'hinglish'
            ? `Main line par hoon, ghabrao mat. Roshni wali main road par chalo aur zaroorat ho toh SOS ${emergencyNumber} dabao.`
            : language === 'es'
              ? `Sigo en la línea contigo. Mantente en la calle iluminada y toca SOS ${emergencyNumber} si necesitas ayuda inmediata.`
              : language === 'fr'
                ? `Je reste en ligne avec toi. Reste sur la rue éclairée et appuie sur SOS ${emergencyNumber} si tu as besoin d'aide.`
                : `I'm still on the line with you. Stay on the lit main street and tap SOS ${emergencyNumber} anytime if you need immediate help.`;
      setMessages((prev) => [...prev, { role: 'assistant', content: fallback }]);
      if (autoSpeak) speak(fallback, true, 'system');
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicHint('Live voice mic is unavailable on this device — tap any quick reply below or type.');
      window.setTimeout(() => setMicHint(null), 4500);
      return;
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setListening(false);
      return;
    }

    try {
      setMicHint(null);
      const rec = new SpeechRec();
      rec.lang =
        language === 'hi'
          ? 'hi-IN'
          : language === 'hinglish'
            ? 'en-IN'
            : language === 'es'
              ? 'es-ES'
              : language === 'fr'
                ? 'fr-FR'
                : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = () => {
        setListening(false);
        setMicHint('Could not hear microphone — check mic permission or tap a quick reply below.');
        window.setTimeout(() => setMicHint(null), 4000);
      };
      rec.onresult = (evt: any) => {
        const transcript = evt.results?.[0]?.[0]?.transcript;
        if (transcript) sendMessage(transcript);
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      setMicHint('Microphone unavailable — tap a quick reply or type below.');
      window.setTimeout(() => setMicHint(null), 4000);
    }
  };

  const prompts = QUICK_PROMPTS[language];

  return (
    <div className="fixed inset-0 z-[900] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#0B1221] border border-indigo-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Live Call Header */}
        <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-teal-950/80 p-4 border-b border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-400 to-teal-400 flex items-center justify-center text-slate-950 font-display font-extrabold text-lg shadow-lg shrink-0">
                {meta.initial}
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-[#0B1221]" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-white flex items-center gap-1.5 truncate">
                  {meta.title}
                  <Sparkles className="h-3.5 w-3.5 text-teal-300 shrink-0" />
                </div>
                <div className="text-[11px] text-emerald-300 font-semibold flex items-center gap-2">
                  <span>Live · {formatTimer(callSec)}</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    {providerLabel === 'gemini' ? 'Gemini AI' : meta.badge}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onMinimize}
                title="Minimize call to watch map"
                className="rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 p-1.5 text-slate-200 cursor-pointer"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoSpeak((v) => !v);
                  if (autoSpeak) stopSpeaking();
                }}
                className="rounded-xl bg-slate-800/90 border border-slate-700 p-1.5 text-slate-200 cursor-pointer"
                title={autoSpeak ? 'Mute companion voice' : 'Unmute companion voice'}
              >
                {autoSpeak ? <Volume2 className="h-4 w-4 text-teal-300" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Language & Persona Pills */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {(['en', 'es', 'fr', 'hinglish', 'hi'] as VoiceLang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => onChangeLanguage(l)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                    language === l
                      ? 'bg-teal-500 text-slate-950'
                      : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {l === 'en' ? 'EN' : l === 'es' ? 'ES' : l === 'fr' ? 'FR' : l === 'hinglish' ? 'Hinglish' : 'हिन्दी'}
                </button>
              ))}
            </div>
            <select
              aria-label="Caller Persona"
              value={persona}
              onChange={(e) => onChangePersona(e.target.value as CompanionPersona)}
              className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-indigo-200 cursor-pointer"
            >
              <option value="saathi">Persona: Saathi (AI)</option>
              <option value="didi">Persona: Didi ❤️</option>
              <option value="mom">Persona: Mom</option>
              <option value="papa">Persona: Papa</option>
            </select>
          </div>

          {/* Live Voice Waveform Indicator */}
          <div className="flex items-center justify-center gap-1.5 h-6">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bar) => (
              <span
                key={bar}
                className={`w-1 rounded-full transition-all ${
                  isSpeaking || listening ? 'bg-teal-400 voice-bar h-5' : 'bg-indigo-400/40 h-2'
                }`}
                style={{ animationDelay: `${bar * 90}ms` }}
              />
            ))}
            <span className="ml-2 text-[11px] text-slate-300">
              {listening
                ? 'Listening...'
                : isSpeaking
                  ? `${meta.title.split(' ')[0]} is speaking...`
                  : 'Connected · Tap mic or quick reply'}
            </span>
          </div>
        </div>

        {/* Conversation Feed */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto saathi-scroll p-4 space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-teal-500 text-slate-950 font-semibold rounded-br-sm'
                    : 'bg-slate-800/95 border border-slate-700/80 text-slate-100 rounded-bl-sm'
                }`}
              >
                {m.content}
              </div>

              {m.role === 'assistant' && m.action === 'reroute_haven' && nearestHaven && (
                <button
                  type="button"
                  onClick={() => {
                    onRerouteToHaven(nearestHaven);
                    onMinimize();
                  }}
                  className="mt-1.5 flex items-center gap-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/45 px-3 py-1.5 text-[11px] font-bold text-teal-200 cursor-pointer"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Reroute to {nearestHaven.name} (Keep Call Open)
                </button>
              )}

              {m.role === 'assistant' && m.action === 'open_sos' && (
                <button
                  type="button"
                  onClick={() => {
                    onMinimize();
                    onOpenSos();
                  }}
                  className="mt-1.5 flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Open Emergency SOS ({emergencyNumber})
                </button>
              )}
            </div>
          ))}
          {sending && <div className="text-xs text-slate-400 italic">Replying...</div>}
          {micHint && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-2 text-[11px] text-amber-200">
              {micHint}
            </div>
          )}
        </div>

        {/* One-Tap Reassurance & Roleplay Prompts */}
        <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-900/50">
          <div className="flex flex-wrap gap-1.5">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="rounded-xl bg-slate-800 hover:bg-indigo-500/25 border border-slate-700 hover:border-indigo-400/50 px-2.5 py-1 text-[11px] text-slate-200 transition cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Talk / Type Controls + Hang Up */}
        <div className="p-3.5 border-t border-slate-800 bg-[#080D1A] flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceInput}
            title="Speak to Saathi Companion"
            className={`rounded-2xl p-2.5 transition cursor-pointer ${
              listening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-200'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <form
            className="flex-1 flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Talk or type..."
              className="flex-1 rounded-2xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="rounded-2xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 p-2.5 transition cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={onClose}
            title="End Call"
            className="rounded-2xl bg-rose-600 hover:bg-rose-500 text-white p-2.5 shadow-lg shadow-rose-600/30 transition cursor-pointer"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
