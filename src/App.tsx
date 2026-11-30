import { useEffect, useState } from 'react';
import type { Agreement, AgreementFieldKey, LanguageCode, WorkReceipt } from './domain/types';
import { EMPTY_AGREEMENT } from './domain/types';
import { confirmByContractor, createReceipt, proposeCorrection, resolveLatestCorrection, saveReceipt } from './domain/receipt';
import { AgreementReview } from './components/AgreementReview';
import { ContractorConfirmation } from './components/ContractorConfirmation';
import { ProgressSteps } from './components/ProgressSteps';
import { ReceiptView } from './components/ReceiptView';
import { StartScreen } from './components/StartScreen';
import { WorkerCall } from './components/WorkerCall';
import './styles/app.css';

type Stage = 'start' | 'worker' | 'review' | 'contractor' | 'receipt';
const STAGE_INDEX: Record<Exclude<Stage, 'start'>, number> = { worker: 0, review: 1, contractor: 2, receipt: 3 };

export default function App(): JSX.Element {
  const [stage, setStage] = useState<Stage>('start');
  const [workerLanguage, setWorkerLanguage] = useState<LanguageCode>('hi-IN');
  const [contractorLanguage, setContractorLanguage] = useState<LanguageCode>('hi-IN');
  const [agreement, setAgreement] = useState<Agreement>(EMPTY_AGREEMENT);
  const [receipt, setReceipt] = useState<WorkReceipt | null>(null);
  const [workerAudioUrl, setWorkerAudioUrl] = useState<string>();

  useEffect(() => {
    if (receipt) saveReceipt(receipt);
  }, [receipt]);

  const handleWorkerCaptured = (captured: Agreement, audioUrl?: string): void => {
    setAgreement(captured);
    setWorkerAudioUrl(audioUrl);
    setStage('review');
  };

  const sendToContractor = (): void => {
    const nextReceipt = createReceipt(agreement, workerLanguage, contractorLanguage, workerAudioUrl);
    setReceipt(nextReceipt);
    setStage('contractor');
  };

  const contractorConfirm = (audioUrl?: string): void => {
    if (!receipt) return;
    setReceipt(confirmByContractor(receipt, audioUrl));
    setStage('receipt');
  };

  const contractorPropose = (field: AgreementFieldKey, value: string): void => {
    if (receipt) setReceipt(proposeCorrection(receipt, field, value));
  };

  const resolveCorrection = (accepted: boolean): void => {
    if (!receipt) return;
    const resolved = resolveLatestCorrection(receipt, accepted);
    setReceipt(resolved);
    setAgreement(resolved.agreement);
  };

  const reset = (): void => {
    setStage('start');
    setAgreement(EMPTY_AGREEMENT);
    setReceipt(null);
    setWorkerAudioUrl(undefined);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="site-header">
        <button className="wordmark" onClick={reset} aria-label="Voice Work Receipt home"><span className="wordmark-wave">|||</span><span>Voice Work Receipt</span></button>
        <div className="header-proof"><span className="live-dot" /> Works without API keys</div>
      </header>

      {stage === 'start' ? <StartScreen language={workerLanguage} onLanguageChange={setWorkerLanguage} onStart={() => setStage('worker')} /> : (
        <main className="flow-main" id="main-content">
          <ProgressSteps current={STAGE_INDEX[stage]} />
          {stage === 'worker' && <WorkerCall language={workerLanguage} onCaptured={handleWorkerCaptured} />}
          {stage === 'review' && <AgreementReview agreement={agreement} language={workerLanguage} onChange={setAgreement} onBack={() => setStage('worker')} onConfirm={sendToContractor} />}
          {stage === 'contractor' && receipt && <ContractorConfirmation receipt={receipt} language={contractorLanguage} onLanguageChange={setContractorLanguage} onConfirm={contractorConfirm} onPropose={contractorPropose} onResolve={resolveCorrection} />}
          {stage === 'receipt' && receipt && <ReceiptView receipt={receipt} language={workerLanguage} onNew={reset} />}
        </main>
      )}
      <footer className="site-footer"><span>Built for labour-chowk reality</span><span>Voice input · Local evidence · Explicit consent</span></footer>
    </div>
  );
}
