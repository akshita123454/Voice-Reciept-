import { useCallback, useEffect, useState } from 'react';
import type { LanguageCode } from '../domain/types';
import { languageOption } from '../domain/languages';

interface SpeechSynthesisState {
  supported: boolean;
  speaking: boolean;
  speak: (text: string, language?: LanguageCode) => void;
  cancel: () => void;
}

export function useSpeechSynthesis(defaultLanguage: LanguageCode): SpeechSynthesisState {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);

  const cancel = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback((text: string, language = defaultLanguage) => {
    if (!supported || !text.trim()) return;
    window.speechSynthesis.cancel();
    const locale = languageOption(language).synthesisLocale;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = locale === 'hi-IN' ? 0.9 : 0.95;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find((voice) => voice.lang.toLowerCase() === locale.toLowerCase())
      ?? voices.find((voice) => voice.lang.toLowerCase().startsWith(locale.slice(0, 2).toLowerCase()));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [defaultLanguage, supported]);

  useEffect(() => cancel, [cancel]);
  return { supported, speaking, speak, cancel };
}
