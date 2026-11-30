import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/types';

const RECOGNITION_LANG: Record<Lang, string> = {
  en: 'en-IN',
  te: 'te-IN',
};

const SYNTH_LANG: Record<Lang, string> = {
  en: 'en-IN',
  te: 'te-IN',
};

export function useSpeech(lang: Lang) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupported(!!Ctor);
  }, []);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = SYNTH_LANG[lang];
      u.rate = 0.95;
      u.onend = () => onEnd?.();
      window.speechSynthesis.speak(u);
    } catch { /* noop */ }
  }, [lang]);

  const stopSpeak = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const start = useCallback((onResult: (text: string) => void, onError?: (msg: string) => void) => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      onError?.('mic');
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = RECOGNITION_LANG[lang];
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = (e: SpeechRecognitionErrorEvent) => {
        setListening(false);
        onError?.(e.error);
      };
      rec.onresult = (e: SpeechRecognitionEvent) => {
        const text = e.results[0]?.[0]?.transcript ?? '';
        if (text) onResult(text);
      };
      recRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      onError?.('mic');
    }
  }, [lang]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  useEffect(() => () => { recRef.current?.abort(); }, []);

  return { listening, supported, speak, stopSpeak, start, stop };
}
