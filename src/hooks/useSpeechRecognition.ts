import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../domain/types';
import { languageOption } from '../domain/languages';

interface SpeechResult {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionOptions {
  continuous?: boolean;
  maxDurationMs?: number;
}

interface SpeechRecognitionState {
  supported: boolean;
  listening: boolean;
  transcript: string;
  interimTranscript: string;
  confidence: number;
  error: string;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone permission was denied. Allow microphone access, then try again.',
  'audio-capture': 'No microphone was found. Check the device and try again.',
  network: 'Speech recognition needs a network connection in this browser.',
  'no-speech': 'No speech was heard. Move closer to the microphone and continue.',
  aborted: 'Listening stopped.',
};

export function useSpeechRecognition(
  language: LanguageCode,
  onFinalResult?: (result: SpeechResult) => void,
  options: SpeechRecognitionOptions = {},
): SpeechRecognitionState {
  const continuous = options.continuous ?? false;
  const maxDurationMs = options.maxDurationMs ?? 60_000;
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const resultCallbackRef = useRef(onFinalResult);
  const accumulatedRef = useRef('');
  const confidenceValuesRef = useRef<number[]>([]);
  const sessionActiveRef = useRef(false);
  const manuallyStoppedRef = useRef(false);
  const finalizedRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const durationTimerRef = useRef<number | null>(null);
  const finalizeRef = useRef<() => void>(() => undefined);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState('');
  const supported = typeof window !== 'undefined'
    && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    resultCallbackRef.current = onFinalResult;
  }, [onFinalResult]);

  useEffect(() => {
    if (!supported) return undefined;
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) return undefined;

    const clearTimers = (): void => {
      if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
      if (durationTimerRef.current !== null) window.clearTimeout(durationTimerRef.current);
      restartTimerRef.current = null;
      durationTimerRef.current = null;
    };

    const finalize = (): void => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      sessionActiveRef.current = false;
      clearTimers();
      setListening(false);
      setInterimTranscript('');
      const finalText = accumulatedRef.current.trim();
      if (!continuous || !finalText) return;
      const values = confidenceValuesRef.current;
      const averageConfidence = values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : 0.75;
      setTranscript(finalText);
      setConfidence(averageConfidence);
      resultCallbackRef.current?.({ transcript: finalText, confidence: averageConfidence });
    };
    finalizeRef.current = finalize;

    const recognition = new Recognition();
    recognition.lang = languageOption(language).recognitionLocale;
    recognition.interimResults = true;
    recognition.continuous = continuous;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setError('');
    };
    recognition.onend = () => {
      if (continuous && sessionActiveRef.current && !manuallyStoppedRef.current) {
        setListening(true);
        restartTimerRef.current = window.setTimeout(() => {
          if (!sessionActiveRef.current || manuallyStoppedRef.current) return;
          try {
            recognition.start();
          } catch {
            restartTimerRef.current = window.setTimeout(() => {
              if (sessionActiveRef.current && !manuallyStoppedRef.current) {
                try { recognition.start(); } catch { finalize(); }
              }
            }, 250);
          }
        }, 120);
        return;
      }
      finalize();
    };
    recognition.onerror = (event) => {
      const recoverableSilence = continuous && event.error === 'no-speech' && sessionActiveRef.current;
      if (recoverableSilence) {
        setError('');
        return;
      }
      if (event.error === 'aborted' && manuallyStoppedRef.current) return;
      setError(ERROR_MESSAGES[event.error] ?? `Voice recognition error: ${event.error}`);
      sessionActiveRef.current = false;
      setListening(false);
    };
    recognition.onresult = (event) => {
      let interim = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const alternative = result[0];
        if (result.isFinal) {
          const finalText = alternative.transcript.trim();
          const resultConfidence = alternative.confidence || 0.75;
          if (continuous) {
            accumulatedRef.current = `${accumulatedRef.current} ${finalText}`.trim();
            confidenceValuesRef.current.push(resultConfidence);
            setTranscript(accumulatedRef.current);
            setConfidence(resultConfidence);
          } else {
            setTranscript(finalText);
            setConfidence(resultConfidence);
            resultCallbackRef.current?.({ transcript: finalText, confidence: resultConfidence });
          }
          setInterimTranscript('');
        } else {
          interim += alternative.transcript;
        }
      }
      setInterimTranscript(interim.trim());
    };

    recognitionRef.current = recognition;
    return () => {
      clearTimers();
      sessionActiveRef.current = false;
      finalizedRef.current = true;
      recognition.abort();
      recognitionRef.current = null;
    };
  }, [continuous, language, maxDurationMs, supported]);

  const start = useCallback(() => {
    if (!recognitionRef.current || listening) return;
    setError('');
    setTranscript('');
    setInterimTranscript('');
    setConfidence(0);
    accumulatedRef.current = '';
    confidenceValuesRef.current = [];
    manuallyStoppedRef.current = false;
    finalizedRef.current = false;
    sessionActiveRef.current = true;
    try {
      recognitionRef.current.start();
      if (continuous) {
        durationTimerRef.current = window.setTimeout(() => {
          manuallyStoppedRef.current = true;
          sessionActiveRef.current = false;
          try { recognitionRef.current?.stop(); } catch { finalizeRef.current(); }
          window.setTimeout(() => finalizeRef.current(), 250);
        }, maxDurationMs);
      }
    } catch {
      sessionActiveRef.current = false;
      setError('Listening is already active. Stop and try again.');
    }
  }, [continuous, listening, maxDurationMs]);

  const stop = useCallback(() => {
    manuallyStoppedRef.current = true;
    sessionActiveRef.current = false;
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    try { recognitionRef.current?.stop(); } catch { finalizeRef.current(); }
    window.setTimeout(() => finalizeRef.current(), 250);
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setConfidence(0);
    setError('');
    accumulatedRef.current = '';
    confidenceValuesRef.current = [];
  }, []);

  return { supported, listening, transcript, interimTranscript, confidence, error, start, stop, reset };
}
