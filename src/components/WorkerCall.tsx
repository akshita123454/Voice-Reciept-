import { useCallback, useState } from 'react';
import { parseAgreement } from '../domain/agreementParser';
import { detectVoiceIntent } from '../domain/voiceIntent';
import type { Agreement, LanguageCode } from '../domain/types';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { PROMPTS } from '../data/spokenPrompts';
import { MicIcon, SpeakerIcon } from './Icons';
import { languageOption } from '../domain/languages';

interface WorkerCallProps {
  language: LanguageCode;
  onCaptured: (agreement: Agreement, workerAudioUrl?: string) => void;
}

const SAMPLE = 'Mera naam Raju hai. Kal se Rajendra Nagar mein masonry ka kaam. Saat sau pachaas rupaye roz, 8 ghante, overtime 100 rupaye ghanta, 500 advance, payment Saturday.';

export function WorkerCall({ language, onCaptured }: WorkerCallProps): JSX.Element {
  const [consented, setConsented] = useState(false);
  const [notice, setNotice] = useState('');
  const [text, setText] = useState('');
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const audio = useAudioRecorder();
  const voice = useSpeechSynthesis(language);

  const handleVoice = useCallback(({ transcript }: { transcript: string }) => {
    if (!consented) {
      if (detectVoiceIntent(transcript) === 'yes') {
        setConsented(true);
        setNotice('Consent recorded. Now speak the full agreement.');
        voice.speak(PROMPTS[language].agreement, language);
      } else {
        setNotice(`Consent was not heard. Say “${languageOption(language).yesHint}” to continue.`);
      }
      return;
    }
    audio.stop();
    setText(transcript);
    setAgreement(parseAgreement(transcript));
    setNotice('Voice captured. Check the transcript before continuing.');
  }, [audio, consented, language, voice]);

  const speech = useSpeechRecognition(language, handleVoice, {
    continuous: consented,
    maxDurationMs: 60_000,
  });

  const startAgreement = async (): Promise<void> => {
    setNotice('Listening for up to 60 seconds. Pause if needed, then tap the microphone again when finished.');
    await audio.start();
    speech.start();
  };

  const analyzeText = (): void => {
    if (!text.trim()) return;
    setAgreement(parseAgreement(text));
    setNotice('Transcript analysed. You can correct every field next.');
  };

  const liveTranscript = [speech.transcript, speech.interimTranscript].filter(Boolean).join(' ').trim();

  return (
    <section className="call-panel" aria-labelledby="worker-call-title">
      <div className="call-header">
        <div className="caller-avatar">W</div>
        <div><small>Outgoing voice call</small><h2 id="worker-call-title">Worker records the agreement</h2></div>
        <span className={`call-state ${speech.listening ? 'active' : ''}`}>{speech.listening ? 'Listening' : 'Ready'}</span>
      </div>

      {!speech.supported && (
        <div className="warning-banner"><strong>Live recognition is unavailable in this browser.</strong> Use Chrome or Edge for voice input. The transcript box remains available as an accessibility fallback.</div>
      )}

      {!consented ? (
        <div className="consent-card">
          <span className="card-kicker">Consent first</span>
          <blockquote>“{PROMPTS[language].consent}”</blockquote>
          <div className="button-row">
            <button className="secondary-action" onClick={() => voice.speak(PROMPTS[language].consent, language)}><SpeakerIcon /> Hear request</button>
            <button className="voice-action" disabled={!speech.supported || speech.listening} onClick={speech.start}><MicIcon /> Say “{languageOption(language).yesHint}”</button>
            <button className="text-button" onClick={() => { setConsented(true); setNotice('Consent recorded using the accessible fallback.'); }}>Press 1 instead</button>
          </div>
        </div>
      ) : (
        <>
          <div className={`wave-stage ${speech.listening ? 'listening' : ''}`}>
            <div className="wave-bars" aria-hidden="true">{Array.from({ length: 13 }, (_, index) => <i key={index} />)}</div>
            <p>{speech.listening ? (liveTranscript || 'Listening for the work terms…') : 'Speak the whole deal the way it was agreed.'}</p>
            <button className="round-mic" onClick={speech.listening ? speech.stop : startAgreement} disabled={!speech.supported} aria-label={speech.listening ? 'Stop listening' : 'Start listening'}><MicIcon /></button>
            <small>{audio.recording ? `Original audio recording · ${audio.durationSeconds}s of 60s · tap again to finish` : 'Tap once, speak naturally, then tap again to finish'}</small>
          </div>
          <details className="demo-coach">
            <summary>Need a phrase for the demo?</summary>
            <p>{SAMPLE}</p>
            <button className="text-button" onClick={() => { setText(SAMPLE); setAgreement(parseAgreement(SAMPLE)); setNotice('Demo phrase loaded as text. For judging, use the microphone to prove voice input.'); }}>Load as fallback text</button>
          </details>
          <label className="transcript-box">
            <span>Live transcript <small>Editable fallback</small></span>
            <textarea value={text || liveTranscript} onChange={(event) => { setText(event.target.value); setAgreement(null); }} placeholder="The spoken agreement appears here…" rows={4} />
          </label>
          <div className="button-row end">
            <button className="secondary-action" onClick={analyzeText} disabled={!text.trim()}>Analyse transcript</button>
            <button className="primary-action compact" onClick={() => agreement && onCaptured(agreement, audio.audioUrl || undefined)} disabled={!agreement}>Check extracted terms</button>
          </div>
        </>
      )}
      {(notice || speech.error || audio.error) && <p className={speech.error || audio.error ? 'inline-error' : 'inline-notice'} aria-live="polite">{speech.error || audio.error || notice}</p>}
    </section>
  );
}
