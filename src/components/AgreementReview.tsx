import { useCallback, useMemo, useRef, useState } from 'react';
import { agreementSummary, missingRequiredFields, parseFieldValue } from '../domain/agreementParser';
import { speakDigits } from '../domain/indianNumberParser';
import type { Agreement, AgreementFieldKey, LanguageCode } from '../domain/types';
import { FIELD_LABELS } from '../domain/types';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { FIELD_PROMPTS } from '../data/spokenPrompts';
import { CheckIcon, MicIcon, SpeakerIcon } from './Icons';

interface AgreementReviewProps {
  agreement: Agreement;
  language: LanguageCode;
  onChange: (agreement: Agreement) => void;
  onConfirm: () => void;
  onBack: () => void;
}

const FIELD_ORDER: AgreementFieldKey[] = [
  'workerName', 'contractorName', 'site', 'workType', 'startDate', 'durationDays',
  'workingHours', 'dailyRate', 'overtimeRate', 'advance', 'paymentDate',
];
const NUMERIC_FIELDS = new Set<AgreementFieldKey>(['durationDays', 'workingHours', 'dailyRate', 'overtimeRate', 'advance']);
const OPTIONAL_FIELDS = new Set<AgreementFieldKey>(['contractorName', 'durationDays', 'overtimeRate', 'advance']);

function formatValue(value: string | number | null): string {
  return value === null ? '' : String(value);
}

function rateConfirmationMessage(language: LanguageCode, rate: number | null): string {
  if (rate === null) return 'Daily wage is still missing.';
  const digits = speakDigits(rate);
  switch (language) {
    case 'hi-IN': return `मैंने रोज की मजदूरी ₹${rate}, ${digits} रुपये सुनी। क्या यह सही है?`;
    case 'bho-IN': return `हम रोज के मजूरी ₹${rate}, ${digits} रुपया सुननी। का ई सही बा?`;
    case 'bn-IN': return `আমি দৈনিক মজুরি ₹${rate}, ${digits} টাকা শুনেছি। এটি কি ঠিক?`;
    case 'te-IN': return `రోజువారీ కూలి ₹${rate}, ${digits} రూపాయలు అని విన్నాను. ఇది సరైనదేనా?`;
    case 'en-IN': return `I heard ₹${rate} per day — ${digits} rupees. Is that correct?`;
  }
}

export function AgreementReview({ agreement, language, onChange, onConfirm, onBack }: AgreementReviewProps): JSX.Element {
  const [rateConfirmed, setRateConfirmed] = useState(false);
  const [activeVoiceField, setActiveVoiceField] = useState<AgreementFieldKey | null>(null);
  const [fieldNotice, setFieldNotice] = useState('');
  const activeFieldRef = useRef<AgreementFieldKey | null>(null);
  const voice = useSpeechSynthesis(language);
  const missing = useMemo(() => missingRequiredFields(agreement), [agreement]);
  const summary = agreementSummary(agreement, language);

  const updateField = useCallback((
    field: AgreementFieldKey,
    value: string,
    sourceText = 'Checked manually',
    confidence = 1,
  ): void => {
    const numericValue = value === '' ? null : Number(value);
    const nextValue = NUMERIC_FIELDS.has(field)
      ? (numericValue !== null && Number.isFinite(numericValue) ? numericValue : null)
      : value;
    onChange({
      ...agreement,
      [field]: nextValue,
      evidence: {
        ...agreement.evidence,
        [field]: { confidence, sourceText, confirmed: true },
      },
    });
    if (field === 'dailyRate') setRateConfirmed(false);
  }, [agreement, onChange]);

  const handleFieldVoice = useCallback(({ transcript, confidence }: { transcript: string; confidence: number }) => {
    const field = activeFieldRef.current;
    if (!field) return;
    const parsed = parseFieldValue(field, transcript);
    if (parsed === null || parsed === '') {
      setFieldNotice(`I heard “${transcript}”, but could not find a value. Try saying only the ${FIELD_LABELS[field].toLowerCase()}.`);
      return;
    }
    updateField(field, String(parsed), `Voice correction: ${transcript}`, confidence);
    setFieldNotice(`${FIELD_LABELS[field]} updated from voice: “${transcript}”.`);
    activeFieldRef.current = null;
    setActiveVoiceField(null);
  }, [updateField]);

  const speech = useSpeechRecognition(language, handleFieldVoice);

  const chooseVoiceField = (field: AgreementFieldKey): void => {
    speech.reset();
    activeFieldRef.current = field;
    setActiveVoiceField(field);
    setFieldNotice('');
  };

  const cancelVoiceField = (): void => {
    speech.stop();
    activeFieldRef.current = null;
    setActiveVoiceField(null);
    setFieldNotice('');
  };

  const rateMessage = rateConfirmationMessage(language, agreement.dailyRate);

  return (
    <section className="review-panel" aria-labelledby="review-title">
      <div className="section-heading">
        <div><span className="card-kicker">Worker review</span><h2 id="review-title">Check every term before it leaves your voice</h2><p className="muted-copy">Wrong field? Tap its microphone and say only the correct value in the selected language.</p></div>
        <button className="secondary-action" onClick={() => voice.speak(summary, language)}><SpeakerIcon /> Read everything</button>
      </div>

      {activeVoiceField && (
        <div className={`field-voice-panel ${speech.listening ? 'listening' : ''}`}>
          <div className="field-voice-title"><span className="voice-field-icon"><MicIcon /></span><div><span className="card-kicker">Correct {FIELD_LABELS[activeVoiceField]} by voice</span><h3>{FIELD_PROMPTS[language][activeVoiceField]}</h3></div></div>
          <p>{speech.listening ? (speech.interimTranscript || 'Listening… say only the new value.') : 'Hear the question if needed, then speak the answer.'}</p>
          <div className="button-row end">
            <button className="text-button" onClick={cancelVoiceField}>Cancel</button>
            <button className="secondary-action" onClick={() => voice.speak(FIELD_PROMPTS[language][activeVoiceField], language)} disabled={speech.listening}><SpeakerIcon /> Hear question</button>
            <button className="voice-action" onClick={speech.listening ? speech.stop : speech.start}><MicIcon /> {speech.listening ? 'Stop' : 'Speak value'}</button>
          </div>
        </div>
      )}

      <div className="evidence-grid">
        {FIELD_ORDER.map((field) => {
          const evidence = agreement.evidence[field];
          const lowConfidence = evidence && evidence.confidence < 0.85;
          const missingField = missing.includes(field);
          return (
            <div className={`field-card ${lowConfidence || missingField ? 'needs-check' : ''} ${activeVoiceField === field ? 'voice-active' : ''}`} key={field}>
              <div className="field-label-row">
                <label htmlFor={`agreement-${field}`}>{FIELD_LABELS[field]} {OPTIONAL_FIELDS.has(field) && <small>Optional</small>}</label>
                <button type="button" className="field-mic" onClick={() => chooseVoiceField(field)} disabled={speech.listening} aria-label={`Correct ${FIELD_LABELS[field]} by voice`} title="Correct this field by voice"><MicIcon /></button>
              </div>
              <input
                id={`agreement-${field}`}
                type={NUMERIC_FIELDS.has(field) ? 'number' : 'text'}
                min={NUMERIC_FIELDS.has(field) ? 0 : undefined}
                value={formatValue(agreement[field])}
                onChange={(event) => updateField(field, event.target.value)}
                placeholder={OPTIONAL_FIELDS.has(field) ? 'Not agreed' : 'Required'}
              />
              <small className="field-source">
                {missingField ? 'Missing — add by voice or typing' : lowConfidence ? 'Low confidence — check this' : evidence ? `${Math.round(evidence.confidence * 100)}% voice match` : 'Entered during review'}
              </small>
            </div>
          );
        })}
      </div>

      {(fieldNotice || speech.error) && <p className={speech.error ? 'inline-error' : 'inline-notice'} aria-live="polite">{speech.error || fieldNotice}</p>}

      <div className={`number-guard ${rateConfirmed ? 'confirmed' : ''}`}>
        <div className="guard-icon">₹</div>
        <div><span className="card-kicker">Indian Number Guard</span><h3>{rateMessage}</h3><p>Critical money values are never accepted silently.</p></div>
        <div className="guard-actions">
          <button className="secondary-action" onClick={() => voice.speak(rateMessage, language)} disabled={agreement.dailyRate === null}><SpeakerIcon /> Hear it</button>
          <button className="confirm-action" onClick={() => setRateConfirmed(true)} disabled={agreement.dailyRate === null}><CheckIcon /> {rateConfirmed ? 'Confirmed' : 'Yes, correct'}</button>
        </div>
      </div>

      {missing.length > 0 && <p className="inline-error">Add the highlighted required terms: {missing.map((field) => FIELD_LABELS[field]).join(', ')}.</p>}
      <div className="button-row between">
        <button className="text-button" onClick={onBack}>Back to recording</button>
        <button className="primary-action compact" disabled={missing.length > 0 || !rateConfirmed} onClick={onConfirm}>Send for the other side’s confirmation</button>
      </div>
    </section>
  );
}
