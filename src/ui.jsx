import { useId, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1];

/** Pill segmented control, a radio group with arrow-key support. */
export function Segmented({ label, options, value, onChange }) {
  const id = useId();
  const refs = useRef([]);
  const index = options.findIndex((o) => o.value === value);
  const onKey = (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = (index + dir + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className="segmented" role="radiogroup" aria-label={label} onKeyDown={onKey}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={on ? 'on' : ''}
            onClick={() => onChange(o.value)}
          >
            {on && <motion.span layoutId={`${id}-pill`} className="segmented-pill" transition={{ duration: 0.4, ease: EASE }} />}
            <span className="segmented-text">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Number that rolls with a soft blur when it changes. */
export function Rolling({ value, className }) {
  const prev = useRef(value);
  const dirRef = useRef(1);
  if (prev.current !== value) {
    dirRef.current = parseFloat(String(value).replace('−', '-')) >= parseFloat(String(prev.current).replace('−', '-')) ? 1 : -1;
    prev.current = value;
  }
  const dir = dirRef.current;
  return (
    <span className={`rolling ${className ?? ''}`}>
      <span className="sr-only">{value}</span>
      <AnimatePresence initial={false} mode="popLayout" custom={dir}>
        <motion.span
          key={value}
          aria-hidden="true"
          custom={dir}
          variants={{
            enter: (d) => ({ y: `${d * 45}%`, opacity: 0, filter: 'blur(6px)' }),
            center: { y: '0%', opacity: 1, filter: 'blur(0px)' },
            exit: (d) => ({ y: `${d * -45}%`, opacity: 0, filter: 'blur(6px)' }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.45, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Stepper({ label, onMinus, onPlus, minusDisabled, plusDisabled }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={onMinus} disabled={minusDisabled} aria-label={`${label}: 3° toward the tail`}>
        −3°
      </button>
      <button type="button" onClick={onPlus} disabled={plusDisabled} aria-label={`${label}: 3° toward the nose`}>
        +3°
      </button>
    </div>
  );
}

export function Disclosure({ open, onToggle, summary, children }) {
  const id = useId();
  return (
    <div className="disclosure">
      <button type="button" className="link" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        {summary}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            style={{ overflow: 'hidden' }}
          >
            <div className="disclosure-body">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
