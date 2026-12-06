import { useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1];

/**
 * Pill segmented control, a radio group with arrow-key support.
 * The dark pill is measured from the active button and slides with x/width only,
 * so it never drifts when the page around it changes size.
 */
export function Segmented({ label, options, value, onChange }) {
  const track = useRef(null);
  const refs = useRef([]);
  const index = options.findIndex((o) => o.value === value);
  const [pill, setPill] = useState(null);
  const animated = useRef(false);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[index];
      if (el) setPill({ x: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    return () => ro.disconnect();
  }, [index]);

  const onKey = (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = (index + dir + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  const first = !animated.current;
  if (pill) animated.current = true;

  return (
    <div className="segmented" role="radiogroup" aria-label={label} onKeyDown={onKey} ref={track}>
      {pill && (
        <motion.span
          className="segmented-pill"
          aria-hidden="true"
          initial={false}
          animate={{ x: pill.x, width: pill.width }}
          transition={first ? { duration: 0 } : { duration: 0.4, ease: EASE }}
        />
      )}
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
      <button type="button" onClick={onMinus} disabled={minusDisabled} aria-label={`${label}: −3° to tail`}>
        <span>−3°</span>
        <small>to tail</small>
      </button>
      <button type="button" onClick={onPlus} disabled={plusDisabled} aria-label={`${label}: +3° to nose`}>
        <span>+3°</span>
        <small>to nose</small>
      </button>
    </div>
  );
}

/** Optional single choice: pressing the active chip clears it. */
export function Chips({ label, options, value, onChange }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            className={on ? 'on' : ''}
            onClick={() => onChange(on ? null : o.value)}
          >
            {o.label}
          </button>
        );
      })}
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
