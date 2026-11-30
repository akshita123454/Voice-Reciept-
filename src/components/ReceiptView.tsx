import type { LanguageCode, WorkReceipt } from '../domain/types';
import { FIELD_LABELS } from '../domain/types';
import { agreementSummary } from '../domain/agreementParser';
import { serializeReceipt } from '../domain/receipt';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { CheckIcon, SpeakerIcon } from './Icons';

interface ReceiptViewProps {
  receipt: WorkReceipt;
  language: LanguageCode;
  onNew: () => void;
}

export function ReceiptView({ receipt, language, onNew }: ReceiptViewProps): JSX.Element {
  const voice = useSpeechSynthesis(language);
  const { agreement } = receipt;

  const download = (): void => {
    const blob = new Blob([serializeReceipt(receipt)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${receipt.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const facts: Array<[string, string]> = [
    ['Worker', agreement.workerName || 'Not captured'],
    ['Contractor', agreement.contractorName || 'Not captured'],
    ['Work', agreement.workType || 'Not captured'],
    ['Site', agreement.site || 'Not captured'],
    ['Start', agreement.startDate || 'Not captured'],
    ['Daily rate', agreement.dailyRate === null ? 'Not agreed' : `₹${agreement.dailyRate}`],
    ['Daily hours', String(agreement.workingHours ?? 'Not agreed')],
    ['Overtime', agreement.overtimeRate === null ? 'Not agreed' : `₹${agreement.overtimeRate}/hour`],
    ['Advance', agreement.advance === null ? 'Not recorded' : `₹${agreement.advance}`],
    ['Payment', agreement.paymentDate || 'Not agreed'],
  ];

  return (
    <section className="receipt-shell" aria-labelledby="receipt-title">
      <div className="receipt-success"><span><CheckIcon /></span><div><small>Evidence state</small><h2 id="receipt-title">Confirmed by both</h2><p>The worker and contractor approved identical terms.</p></div></div>
      <article className="receipt-paper">
        <header><div><span className="card-kicker">Voice Work Receipt</span><h3>{receipt.id}</h3></div><div className="date-stamp"><small>Created</small><strong>{new Date(receipt.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong></div></header>
        <div className="receipt-rate"><span>Agreed daily wage</span><strong>₹{agreement.dailyRate}</strong><small>Confirmed as {String(agreement.dailyRate).split('').join('-')}</small></div>
        <div className="receipt-facts">{facts.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className="voice-proof">
          <h4>Two-voice proof</h4>
          <div><span className="proof-dot worker" /><p><strong>Worker confirmed</strong><small>{receipt.workerConfirmedAt ? new Date(receipt.workerConfirmedAt).toLocaleString('en-IN') : 'Not confirmed'}</small></p>{receipt.workerAudioUrl && <audio controls src={receipt.workerAudioUrl} />}</div>
          <div><span className="proof-dot contractor" /><p><strong>Contractor confirmed</strong><small>{receipt.contractorConfirmedAt ? new Date(receipt.contractorConfirmedAt).toLocaleString('en-IN') : 'Not confirmed'}</small></p>{receipt.contractorAudioUrl && <audio controls src={receipt.contractorAudioUrl} />}</div>
        </div>
        {receipt.corrections.length > 0 && <div className="history-block"><h4>Correction history</h4>{receipt.corrections.map((correction) => <p key={correction.proposedAt}><strong>{FIELD_LABELS[correction.field]}:</strong> {correction.previousValue} → {correction.proposedValue} · {correction.accepted ? 'accepted' : 'rejected'}</p>)}</div>}
        <footer>This prototype records what both sides confirmed. It is not a government contract.</footer>
      </article>
      <div className="receipt-actions">
        <button className="secondary-action" onClick={() => voice.speak(agreementSummary(agreement, language), language)}><SpeakerIcon /> Call to replay</button>
        <button className="secondary-action" onClick={download}>Download text</button>
        <button className="secondary-action" onClick={() => window.print()}>Print receipt</button>
        <button className="primary-action compact" onClick={onNew}>Start another receipt</button>
      </div>
    </section>
  );
}
