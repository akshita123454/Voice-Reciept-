import type { LanguageCode } from '../domain/types';
import { MicIcon } from './Icons';
import { LanguagePicker } from './LanguagePicker';

interface StartScreenProps {
  language: LanguageCode;
  onLanguageChange: (language: LanguageCode) => void;
  onStart: () => void;
}

export function StartScreen({ language, onLanguageChange, onStart }: StartScreenProps): JSX.Element {
  return (
    <main className="landing" id="main-content">
      <section className="hero-copy">
        <div className="eyebrow"><span className="live-dot" /> Voice-first evidence for everyday work</div>
        <h1>The conversation that sets the wage should not disappear.</h1>
        <p className="hero-lead">
          Speak the job terms. Check every number. Let both sides confirm. Leave with one dated receipt that can be heard again.
        </p>
        <div className="problem-strip" aria-label="Example wage dispute">
          <div><small>Worker remembers</small><strong>₹750/day</strong></div>
          <div className="versus">but</div>
          <div><small>Contractor remembers</small><strong>₹700/day</strong></div>
          <div className="loss"><small>6-day gap</small><strong>₹300</strong></div>
        </div>
        <LanguagePicker value={language} onChange={onLanguageChange} />
        <button className="primary-action" onClick={onStart}>
          <span className="button-icon"><MicIcon /></span>
          Start a voice receipt
        </button>
        <p className="privacy-line">No account. No API key. Prototype data stays in this browser.</p>
      </section>
      <aside className="phone-preview" aria-label="Preview of a confirmed receipt">
        <div className="phone-speaker" />
        <div className="preview-top"><span>Voice work receipt</span><span className="secure-pill">Local</span></div>
        <div className="sound-orbit"><MicIcon /><i /><i /><i /></div>
        <p className="preview-label">Both voices agree</p>
        <div className="preview-card">
          <span>Daily rate</span><strong>₹750</strong><small>Seven-five-zero confirmed</small>
        </div>
        <div className="preview-row"><span>Work</span><b>Masonry</b></div>
        <div className="preview-row"><span>Payment</span><b>Saturday</b></div>
        <div className="confirmed-band">Confirmed by both</div>
      </aside>
    </main>
  );
}
