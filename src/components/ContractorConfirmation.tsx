import { useCallback, useState } from 'react';
import { agreementSummary } from '../domain/agreementParser';
import { detectVoiceIntent } from '../domain/voiceIntent';
import type { AgreementFieldKey, LanguageCode, WorkReceipt } from '../domain/types';
import { FIELD_LABELS } from '../domain/types';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { PROMPTS } from '../data/spokenPrompts';
import { CheckIcon, MicIcon, PhoneIcon, SpeakerIcon } from './Icons';
import { LanguagePicker } from './LanguagePicker';
import { languageOption } from '../domain/languages';

interface ContractorConfirmationProps {
  receipt: WorkReceipt;
  language: LanguageCode;
  onLanguageChange: (language: LanguageCode) => void;
  onConfirm: (audioUrl?: string) => void;
  onPropose: (field: AgreementFieldKey, value: string) => void;
  onResolve: (accepted: boolean) => void;
}

const CORRECTABLE_FIELDS: AgreementFieldKey[] = ['dailyRate', 'workingHours', 'overtimeRate', 'advance', 'paymentDate'];

export function ContractorConfirmation({ receipt, language, onLanguageChange, onConfirm, onPropose, onResolve }: ContractorConfirmationProps): JSX.Element {
  const [callAccepted, setCallAccepted] = useState(false);
  const [consented, setConsented] = useState(false);
  const [heardConfirmation, setHeardConfirmation] = useState(false);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [field, setField] = useState<AgreementFieldKey>('dailyRate');
  const [value, setValue] = useState('');
  const [notice, setNotice] = useState('');
  const audio = useAudioRecorder();
  const voice = useSpeechSynthesis(language);
  const summary = agreementSummary(receipt.agreement, language);

  const handleVoice = useCallback(({ transcript }: { transcript: string }) => {
    if (!consented) {
      if (detectVoiceIntent(transcript) === 'yes') {
        setConsented(true);
        setNotice('Recording consent received. Listen to the terms, then confirm.');
        voice.speak(`${PROMPTS[language].contractorIntro} ${summary}`, language);
      } else setNotice(`Consent was not heard. Say “${languageOption(language).yesHint}”.`);
      return;
    }
    audio.stop();
    const intent = detectVoiceIntent(transcript);
    if (intent === 'yes') {
      setHeardConfirmation(true);
      setNotice(`Voice confirmation heard: “${transcript}”.`);
    } else if (intent === 'no') {
      setCorrectionOpen(true);
      setNotice('No change will overwrite the worker’s terms. Propose it below.');
    } else {
      setNotice(`I heard “${transcript}”. Please say “${languageOption(language).yesHint}” or “${languageOption(language).noHint}”.`);
    }
  }, [audio, consented, language, summary, voice]);
  const speech = useSpeechRecognition(language, handleVoice);

  const beginResponse = async (): Promise<void> => {
    await audio.start();
    speech.start();
  };

  const latestCorrection = receipt.corrections[receipt.corrections.length - 1];

  if (!callAccepted) {
    return (
      <section className="incoming-call" aria-label="Simulated incoming contractor call">
        <div className="call-pulse"><PhoneIcon /></div>
        <span className="card-kicker">Prototype simulation</span>
        <h2>Incoming confirmation call</h2>
        <p>The contractor side hears exactly what the worker approved. Actual phone calling is planned for the next round.</p>
        <LanguagePicker value={language} onChange={onLanguageChange} centered />
        <button className="accept-call" onClick={() => { setCallAccepted(true); voice.speak(PROMPTS[language].contractorIntro, language); }}><PhoneIcon /> Answer call</button>
      </section>
    );
  }

  return (
    <section className="call-panel contractor-panel" aria-labelledby="contractor-title">
      <div className="call-header">
        <div className="caller-avatar contractor">C</div>
        <div><small>Incoming confirmation call</small><h2 id="contractor-title">Contractor checks the same terms</h2></div>
        <span className={`call-state ${speech.listening ? 'active' : ''}`}>{speech.listening ? 'Listening' : 'Connected'}</span>
      </div>

      {!consented ? (
        <div className="consent-card">
          <span className="card-kicker">Independent consent</span>
          <blockquote>“{PROMPTS[language].consent}”</blockquote>
          <div className="button-row">
            <button className="secondary-action" onClick={() => voice.speak(PROMPTS[language].consent, language)}><SpeakerIcon /> Hear request</button>
            <button className="voice-action" disabled={!speech.supported || speech.listening} onClick={speech.start}><MicIcon /> Say “{languageOption(language).yesHint}”</button>
            <button className="text-button" onClick={() => setConsented(true)}>Press 1 instead</button>
          </div>
        </div>
      ) : receipt.status === 'change-proposed' && latestCorrection ? (
        <div className="callback-card">
          <span className="card-kicker">Worker call-back required</span>
          <h3>The contractor proposed a change</h3>
          <div className="compare-values"><div><small>Worker confirmed</small><strong>{latestCorrection.previousValue}</strong></div><span>→</span><div><small>Contractor proposes</small><strong>{latestCorrection.proposedValue}</strong></div></div>
          <p>The original value is still preserved. Only the worker can accept this change.</p>
          <div className="button-row end"><button className="danger-action" onClick={() => onResolve(false)}>Worker rejects</button><button className="confirm-action" onClick={() => onResolve(true)}>Worker accepts</button></div>
        </div>
      ) : (
        <>
          <div className="spoken-summary">
            <div className="summary-mark"><SpeakerIcon /></div>
            <div><span className="card-kicker">Terms read in contractor’s language</span><p>{summary}</p></div>
            <button className="secondary-action" onClick={() => voice.speak(summary, language)}>Replay</button>
          </div>

          <div className={`voice-decision ${speech.listening ? 'listening' : ''}`}>
            <div className="wave-bars small" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</div>
            <h3>Are all the terms correct?</h3>
            <p>{PROMPTS[language].yesNoHelp}</p>
            {!heardConfirmation ? <button className="voice-action large" onClick={beginResponse} disabled={!speech.supported || speech.listening}><MicIcon /> {speech.listening ? 'Listening…' : 'Speak response'}</button> : <button className="confirm-action large" onClick={() => onConfirm(audio.audioUrl || undefined)} disabled={audio.recording}><CheckIcon /> Create confirmed receipt</button>}
            {!speech.supported && <button className="confirm-action" onClick={() => onConfirm()}><CheckIcon /> Confirm with accessible fallback</button>}
          </div>

          <button className="text-button centered-button" onClick={() => setCorrectionOpen((open) => !open)}>Propose a correction instead</button>
          {correctionOpen && (
            <form className="correction-form" onSubmit={(event) => { event.preventDefault(); if (value.trim()) { onPropose(field, value.trim()); setCorrectionOpen(false); setValue(''); } }}>
              <label><span>Term to change</span><select value={field} onChange={(event) => setField(event.target.value as AgreementFieldKey)}>{CORRECTABLE_FIELDS.map((key) => <option value={key} key={key}>{FIELD_LABELS[key]}</option>)}</select></label>
              <label><span>Proposed value</span><input value={value} onChange={(event) => setValue(event.target.value)} required placeholder="Say it, then enter what was heard" /></label>
              <button className="secondary-action" type="submit">Send change back to worker</button>
            </form>
          )}
        </>
      )}
      {(notice || speech.error || audio.error) && <p className={speech.error || audio.error ? 'inline-error' : 'inline-notice'} aria-live="polite">{speech.error || audio.error || notice}</p>}
    </section>
  );
}
