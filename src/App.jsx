import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import {
  STEP, ANGLE_MAX, ANGLE_MIN, STYLES, STYLE_KEYS, HEIGHT_MIN, HEIGHT_MAX,
  clampAngle, formatAngle, formatHeight, formatLength, stanceType, stanceWidthCm,
} from './stance.js';
import { Disclosure, Rolling, Segmented, Stepper } from './ui.jsx';

const Scene = lazy(() => import('./Scene.jsx'));

const LEADS = [
  { value: 'regular', label: 'Regular' },
  { value: 'goofy', label: 'Goofy' },
];
const STYLE_OPTIONS = STYLE_KEYS.map((k) => ({ value: k, label: STYLES[k].label }));
const UNITS = [
  { value: 'cm', label: 'cm' },
  { value: 'in', label: 'in' },
];

export function StanceCard({ lead, setLead, style, setStyle, height, setHeight, unit, setUnit, front, back, setFront, setBack, widthCm, custom, onReset }) {
  const [helpOpen, setHelpOpen] = useState(false);
  return (
    <section className="card" aria-labelledby="title">
      <header className="card-head">
        <h1 id="title">Stance</h1>
        <p className="muted">Binding angles and stance width for your board.</p>
      </header>

      <div className="field">
        <span className="field-label" id="lead-label">Lead foot</span>
        <Segmented label="Lead foot" options={LEADS} value={lead} onChange={setLead} />
        <Disclosure open={helpOpen} onToggle={() => setHelpOpen((o) => !o)} summary="Not sure which foot leads?">
          Stand with your feet together and ask a friend for a gentle, unexpected push from behind.
          The foot you step forward with leads: <b>left is regular</b>, <b>right is goofy</b>.
          Sliding across a smooth floor in socks works too.
        </Disclosure>
      </div>

      <div className="field">
        <span className="field-label">Riding style</span>
        <Segmented label="Riding style" options={STYLE_OPTIONS} value={style} onChange={setStyle} />
      </div>

      <div className="field">
        <div className="field-row">
          <label className="field-label" htmlFor="height">Your height</label>
          <div className="field-row-end">
            <span className="value">{formatHeight(height, unit)}</span>
            <Segmented label="Units" options={UNITS} value={unit} onChange={setUnit} />
          </div>
        </div>
        <input
          id="height"
          type="range"
          min={HEIGHT_MIN}
          max={HEIGHT_MAX}
          step={1}
          value={height}
          aria-valuetext={formatHeight(height, unit)}
          onChange={(e) => setHeight(Number(e.target.value))}
          style={{ '--p': `${((height - HEIGHT_MIN) / (HEIGHT_MAX - HEIGHT_MIN)) * 100}%` }}
        />
      </div>

      <div className="result" aria-live="polite">
        <div className="result-tag">
          <span className="pill">{stanceType(front, back)}</span>
          {custom && (
            <button type="button" className="link" onClick={onReset}>Reset to {STYLES[style].label.toLowerCase()}</button>
          )}
        </div>
        <div className="angles">
          <div className="angle">
            <span className="field-label">Front</span>
            <Rolling className="big" value={formatAngle(front)} />
            <Stepper
              label="Front binding"
              onMinus={() => setFront(clampAngle(front - STEP))}
              onPlus={() => setFront(clampAngle(front + STEP))}
              minusDisabled={front <= ANGLE_MIN}
              plusDisabled={front >= ANGLE_MAX}
            />
          </div>
          <div className="angle">
            <span className="field-label">Back</span>
            <Rolling className="big" value={formatAngle(back)} />
            <Stepper
              label="Back binding"
              onMinus={() => setBack(clampAngle(back - STEP))}
              onPlus={() => setBack(clampAngle(back + STEP))}
              minusDisabled={back <= ANGLE_MIN}
              plusDisabled={back >= ANGLE_MAX}
            />
          </div>
        </div>
        <div className="width-row">
          <span className="field-label">Stance width</span>
          <Rolling className="mid" value={`≈ ${formatLength(widthCm, unit)}`} />
        </div>
        <p className="note">{STYLES[style].note}</p>
      </div>

      <footer className="card-foot muted">
        Starting points from{' '}
        <a href="https://www.burton.com/en-us/blogs/the-burton-blog/snowboard-stance-angles" target="_blank" rel="noreferrer">Burton</a>,{' '}
        <a href="https://www.redbull.com/us-en/how-to-adjust-snowboard-bindings-and-angles" target="_blank" rel="noreferrer">Red Bull</a> and{' '}
        <a href="https://www.jonessnowboards.com/pages/a-guide-on-how-to-find-your-snowboard-riding-stance" target="_blank" rel="noreferrer">Jones</a>.
        Check your board's reference stance, then fine-tune on snow in 3° steps.
      </footer>
    </section>
  );
}

export default function App() {
  const reduced = useReducedMotion();
  const [lead, setLead] = useState('regular');
  const [style, setStyleState] = useState('allMountain');
  const [height, setHeight] = useState(172);
  const [unit, setUnit] = useState(() => (navigator.language === 'en-US' ? 'in' : 'cm'));
  const [front, setFront] = useState(STYLES.allMountain.front);
  const [back, setBack] = useState(STYLES.allMountain.back);

  const setStyle = (s) => {
    setStyleState(s);
    setFront(STYLES[s].front);
    setBack(STYLES[s].back);
  };
  const custom = front !== STYLES[style].front || back !== STYLES[style].back;
  const widthCm = stanceWidthCm(height, style);

  const labels = useRef({});
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const nose = lead === 'regular' ? 1 : -1;

  const summary = `${lead === 'regular' ? 'Regular' : 'Goofy'} stance. Front binding ${formatAngle(front)}, back binding ${formatAngle(back)}, about ${formatLength(widthCm, unit)} apart.`;

  return (
    <MotionConfig reducedMotion="user">
      <main className="layout">
        <div className="stage">
          <p className="sr-only">{summary}</p>
          <Suspense fallback={<div className="scene-fallback" />}>
            <Scene lead={lead} front={front} back={back} widthCm={widthCm} reduced={!!reduced} labels={labels} onReady={onReady} />
          </Suspense>
          <div className={`scene-labels${ready ? ' ready' : ''}`} aria-hidden="true">
            {['front', 'back'].map((role) => (
              <div key={role} ref={(el) => (labels.current[role] = el)} className="scene-label">
                <span>{role === 'front' ? 'Front' : 'Back'}</span>
                <strong>{formatAngle(role === 'front' ? front : back)}</strong>
              </div>
            ))}
            <div ref={(el) => (labels.current.noseRight = el)} className={`scene-nose${nose > 0 ? ' on' : ''}`}>Nose →</div>
            <div ref={(el) => (labels.current.noseLeft = el)} className={`scene-nose${nose < 0 ? ' on' : ''}`}>← Nose</div>
          </div>
        </div>
        <StanceCard
          {...{ lead, setLead, style, setStyle, height, setHeight, unit, setUnit, front, back, setFront, setBack, widthCm, custom }}
          onReset={() => setStyle(style)}
        />
      </main>
    </MotionConfig>
  );
}
