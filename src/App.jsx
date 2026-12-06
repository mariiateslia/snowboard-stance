import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import {
  STEP, ANGLE_MAX, ANGLE_MIN, INSERT_ROWS_CM, STYLES, STYLE_KEYS, LEVELS, LEVEL_KEYS, FOCUS, FOCUS_KEYS, HEIGHT_MIN, HEIGHT_MAX,
  clampAngle, formatAngle, formatHeight, formatLength, mountBindings, recommend, stanceType, stanceWidthCm,
} from './stance.js';
import { Chips, Disclosure, Rolling, Segmented, Stepper } from './ui.jsx';

const Scene = lazy(() => import('./Scene.jsx'));

const LEADS = [
  { value: 'regular', label: 'Regular' },
  { value: 'goofy', label: 'Goofy' },
];
const STYLE_OPTIONS = STYLE_KEYS.map((k) => ({ value: k, label: STYLES[k].label }));
const LEVEL_OPTIONS = LEVEL_KEYS.map((k) => ({ value: k, label: LEVELS[k].label }));
const FOCUS_OPTIONS = FOCUS_KEYS.map((k) => ({ value: k, label: FOCUS[k].label }));
const UNITS = [
  { value: 'cm', label: 'cm' },
  { value: 'in', label: 'in' },
];
const EASE = [0.22, 1, 0.36, 1];

/** Everything the page derives from the filters, plus the rider's own ±3° tweaks. */
export function useStance(initial = {}) {
  const [lead, setLead] = useState(initial.lead ?? 'regular');
  const [style, setStyleRaw] = useState(initial.style ?? 'allMountain');
  const [level, setLevelRaw] = useState(initial.level ?? 'intermediate');
  const [focus, setFocusRaw] = useState(initial.focus ?? null);
  const [height, setHeight] = useState(initial.height ?? 172);
  const [unit, setUnit] = useState(initial.unit ?? 'cm');
  const [adj, setAdj] = useState(initial.adj ?? { front: 0, back: 0 });

  const rec = recommend(style, level, focus);
  const front = clampAngle(rec.front + adj.front);
  const back = clampAngle(rec.back + adj.back);
  const mount = mountBindings(stanceWidthCm(height, style, rec.widthAdj), rec.setbackCm);
  // a new filter means a new starting point
  const withReset = (set) => (v) => { set(v); setAdj({ front: 0, back: 0 }); };

  return {
    lead, setLead,
    style, setStyle: withReset(setStyleRaw),
    level, setLevel: withReset(setLevelRaw),
    focus, setFocus: withReset(setFocusRaw),
    height, setHeight,
    unit, setUnit,
    front, back, rec,
    nudge: (foot, d) => setAdj((a) => ({ ...a, [foot]: a[foot] + d })),
    custom: adj.front !== 0 || adj.back !== 0,
    reset: () => setAdj({ front: 0, back: 0 }),
    mount,
    widthCm: mount.widthCm,
    setbackCm: mount.setbackCm,
  };
}

function AngleColumn({ label, value, foot, nudge }) {
  return (
    <div className="angle">
      <span className="field-label">{label}</span>
      <Rolling className="big" value={formatAngle(value)} />
      <Stepper
        label={`${label} binding`}
        onMinus={() => nudge(foot, -STEP)}
        onPlus={() => nudge(foot, STEP)}
        minusDisabled={value <= ANGLE_MIN}
        plusDisabled={value >= ANGLE_MAX}
      />
    </div>
  );
}

const rowsText = (rows) => `rows ${rows[0]} & ${rows[1]}`;

/** Top view of the insert holes, the ones to screw into in the accent colour. Nose follows the lead foot. */
function InsertMap({ lead, mount }) {
  const nose = lead === 'regular' ? 1 : -1;
  const K = 4.2; // px per cm
  const CX = 160, CY = 24, Z = 2 * K;
  const label = `Front binding: ${rowsText(mount.front.rows)} from the centre. Back binding: ${rowsText(mount.back.rows)}.`;
  return (
    <div className="inserts">
      <span className="field-label">Insert holes</span>
      <svg viewBox="0 0 320 64" role="img" aria-label={label}>
        <line x1={CX} x2={CX} y1={CY - 16} y2={CY + 16} className="inserts-centre" />
        {['front', 'back'].map((role) => {
          const side = role === 'front' ? nose : -nose;
          const c = mount[role].centerCm;
          const on = (cm) => cm === c - 2 || cm === c + 2;
          return (
            <g key={role}>
              <circle cx={CX + side * c * K} cy={CY} r={4.6 * K} className="inserts-disc" />
              {INSERT_ROWS_CM.map((cm) => [-Z, Z].map((dz) => (
                <circle
                  key={`${cm}${dz}`}
                  cx={CX + side * cm * K}
                  cy={CY + dz}
                  r={on(cm) ? 3.1 : 2.1}
                  className={on(cm) ? 'inserts-hole on' : 'inserts-hole'}
                />
              )))}
              <text x={Math.min(268, Math.max(52, CX + side * c * K))} y={60} textAnchor="middle" className="inserts-text" aria-hidden="true">
                {role === 'front' ? 'Front' : 'Back'} · {rowsText(mount[role].rows)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="muted inserts-note">Rows count out from the centre of the board.</p>
    </div>
  );
}

export function StanceCard({ s }) {
  const [leadHelp, setLeadHelp] = useState(false);
  const [stepHelp, setStepHelp] = useState(false);
  return (
    <section className="card" aria-labelledby="title">
      <header className="card-head">
        <h1 id="title">Stance</h1>
        <p className="muted">Binding angles and stance width for your board.</p>
      </header>

      <div className="field">
        <span className="field-label">Lead foot</span>
        <Segmented label="Lead foot" options={LEADS} value={s.lead} onChange={s.setLead} />
        <Disclosure open={leadHelp} onToggle={() => setLeadHelp((o) => !o)} summary="Not sure which foot leads?">
          Stand with your feet together and ask a friend for a gentle, unexpected push from behind.
          The foot you step forward with leads: <b>left is regular</b>, <b>right is goofy</b>.
          Sliding across a smooth floor in socks works too.
        </Disclosure>
      </div>

      <div className="field">
        <span className="field-label">Riding style</span>
        <Segmented label="Riding style" options={STYLE_OPTIONS} value={s.style} onChange={s.setStyle} />
      </div>

      <div className="field">
        <span className="field-label">Level</span>
        <Segmented label="Level" options={LEVEL_OPTIONS} value={s.level} onChange={s.setLevel} />
      </div>

      <div className="field">
        <span className="field-label">Focus <span className="optional">optional</span></span>
        <Chips label="Focus" options={FOCUS_OPTIONS} value={s.focus} onChange={s.setFocus} />
      </div>

      <div className="field">
        <div className="field-row">
          <label className="field-label" htmlFor="height">Your height</label>
          <div className="field-row-end">
            <span className="value">{formatHeight(s.height, s.unit)}</span>
            <Segmented label="Units" options={UNITS} value={s.unit} onChange={s.setUnit} />
          </div>
        </div>
        <input
          id="height"
          type="range"
          min={HEIGHT_MIN}
          max={HEIGHT_MAX}
          step={1}
          value={s.height}
          aria-valuetext={formatHeight(s.height, s.unit)}
          onChange={(e) => s.setHeight(Number(e.target.value))}
          style={{ '--p': `${((s.height - HEIGHT_MIN) / (HEIGHT_MAX - HEIGHT_MIN)) * 100}%` }}
        />
      </div>

      <div className="result" aria-live="polite">
        <div className="result-tag">
          <span className="pill">{stanceType(s.front, s.back)}</span>
          {s.custom && (
            <button type="button" className="link" onClick={s.reset}>Back to recommended</button>
          )}
        </div>
        <div className="angles">
          <AngleColumn label="Front" value={s.front} foot="front" nudge={s.nudge} />
          <AngleColumn label="Back" value={s.back} foot="back" nudge={s.nudge} />
        </div>
        <Disclosure open={stepHelp} onToggle={() => setStepHelp((o) => !o)} summary="What do −3° and +3° mean?">
          Each binding sits on a round disc you can turn in small notches of 3°.
          <b> +3°</b> turns your toes toward the nose, <b>−3°</b> toward the tail.
          The numbers above are a starting point: try them for a few runs, then change one notch at a time
          until your knees feel relaxed and turns come easily.
        </Disclosure>

        <div className="specs">
          <div className="width-row">
            <span className="field-label">Stance width</span>
            <Rolling className="mid" value={formatLength(s.widthCm, s.unit)} />
          </div>
          <AnimatePresence initial={false}>
            {s.setbackCm > 0 && (
              <motion.div
                key="setback"
                className="width-row"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                style={{ overflow: 'hidden' }}
              >
                <span className="field-label">Setback toward tail</span>
                <Rolling className="mid" value={formatLength(s.setbackCm, s.unit)} />
              </motion.div>
            )}
          </AnimatePresence>
          <InsertMap lead={s.lead} mount={s.mount} />
        </div>

        <div className="why">
          <span className="field-label">Why these numbers</span>
          <ul>
            {s.rec.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </div>
      </div>

      <footer className="card-foot muted">
        Starting points from{' '}
        <a href="https://www.burton.com/en-us/blogs/the-burton-blog/snowboard-stance-angles" target="_blank" rel="noreferrer">Burton</a>,{' '}
        <a href="https://www.redbull.com/us-en/how-to-adjust-snowboard-bindings-and-angles" target="_blank" rel="noreferrer">Red Bull</a> and{' '}
        <a href="https://www.jonessnowboards.com/pages/a-guide-on-how-to-find-your-snowboard-riding-stance" target="_blank" rel="noreferrer">Jones</a>.
        Check your board's reference stance, then fine-tune on snow.
      </footer>
    </section>
  );
}

export default function App() {
  const reduced = useReducedMotion();
  const s = useStance({ unit: navigator.language === 'en-US' ? 'in' : 'cm' });

  const labels = useRef({});
  const view = useRef(null);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onMoved = useCallback(() => setMoved(true), []);
  const nose = s.lead === 'regular' ? 1 : -1;

  const summary = `${s.lead === 'regular' ? 'Regular' : 'Goofy'} stance. Front binding ${formatAngle(s.front)}, back binding ${formatAngle(s.back)}, about ${formatLength(s.widthCm, s.unit)} apart.`;

  return (
    <MotionConfig reducedMotion="user">
      <main className="layout">
        <div className="stage">
          <p className="sr-only">{summary}</p>
          <Suspense fallback={<div className="scene-fallback" />}>
            <Scene
              lead={s.lead}
              front={s.front}
              back={s.back}
              mount={s.mount}
              reduced={!!reduced}
              labels={labels}
              onReady={onReady}
              view={view}
              onMoved={onMoved}
            />
          </Suspense>
          <div className={`scene-labels${ready ? ' ready' : ''}`} aria-hidden="true">
            {['front', 'back'].map((role) => (
              <div key={role} ref={(el) => (labels.current[role] = el)} className="scene-label">
                <span>{role === 'front' ? 'Front' : 'Back'}</span>
                <strong>{formatAngle(role === 'front' ? s.front : s.back)}</strong>
              </div>
            ))}
            <div ref={(el) => (labels.current.noseRight = el)} className={`scene-nose${nose > 0 ? ' on' : ''}`}>Nose →</div>
            <div ref={(el) => (labels.current.noseLeft = el)} className={`scene-nose${nose < 0 ? ' on' : ''}`}>← Nose</div>
          </div>
          <div className={`stage-hint${ready ? ' ready' : ''}`}>
            <AnimatePresence mode="wait" initial={false}>
              {moved ? (
                <motion.button
                  key="reset"
                  type="button"
                  className="pill-button"
                  onClick={() => { view.current?.reset(); setMoved(false); }}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  Reset view
                </motion.button>
              ) : (
                <motion.span
                  key="hint"
                  className="hint"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  Drag to turn the board
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
        <StanceCard s={s} />
      </main>
    </MotionConfig>
  );
}
