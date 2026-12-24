import { useCallback, useRef, useState } from 'react';
import type { SpokenLogEntry, VoiceLang } from '../types';

export function useVoiceAlerts() {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [language, setLanguage] = useState<VoiceLang>('en');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [log, setLog] = useState<SpokenLogEntry[]>([]);
  const lastSpokenRef = useRef<string>('');

  const cycleLanguage = useCallback(() => {
    const order: VoiceLang[] = ['en', 'es', 'fr', 'hinglish', 'hi'];
    setLanguage((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  }, []);

  const speak = useCallback(
    (text: string, force = false, kind: 'alert' | 'milestone' | 'system' = 'alert') => {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (force || lastSpokenRef.current !== text) {
        setLog((prev) => [{ id: `${Date.now()}-${Math.random()}`, time: nowTime, text, kind }, ...prev].slice(0, 20));
      }
      if (!voiceEnabled && !force) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (!force && lastSpokenRef.current === text) return;

      lastSpokenRef.current = text;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang =
          language === 'hi'
            ? 'hi-IN'
            : language === 'hinglish'
              ? 'en-IN'
              : language === 'es'
                ? 'es-ES'
                : language === 'fr'
                  ? 'fr-FR'
                  : 'en-US';
        utter.rate = 0.97;
        utter.pitch = 1.02;

        const voices = window.speechSynthesis.getVoices();
        const preferred =
          language === 'hi'
            ? voices.find((v) => v.lang.toLowerCase().includes('hi-in')) ||
              voices.find((v) => v.lang.toLowerCase().includes('en-in'))
            : language === 'es'
              ? voices.find((v) => v.lang.toLowerCase().startsWith('es'))
              : language === 'fr'
                ? voices.find((v) => v.lang.toLowerCase().startsWith('fr'))
                : language === 'hinglish'
                  ? voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
                    voices.find((v) => v.lang.toLowerCase().startsWith('en'))
                  : voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (preferred) utter.voice = preferred;

        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [voiceEnabled, language]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  return {
    voiceEnabled,
    setVoiceEnabled,
    language,
    setLanguage,
    cycleLanguage,
    isSpeaking,
    log,
    clearLog: () => setLog([]),
    speak,
    stopSpeaking,
  };
}
