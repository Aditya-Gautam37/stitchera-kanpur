import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { DURATION, EASE } from '../lib/motion/tokens';
import { BOOKING_STEPS, type BookingStepKey } from '../lib/bookingSteps';
import './BookingProgress.css';

/** So the customer always knows where they are in the booking journey — shown
 *  at the top of every step from Choose a Service through Payment. */
export default function BookingProgress({ current }: { current: BookingStepKey }) {
  const currentIdx = BOOKING_STEPS.findIndex((s) => s.key === current);
  const reduceMotion = useReducedMotion();

  return (
    <div className="booking-progress" role="list" aria-label="Booking progress">
      {BOOKING_STEPS.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        // Only the active step's name renders as visible text — with 6
        // steps, spelling out every label at once is what made this feel
        // crowded. Screen-reader users still get every step's full name and
        // status via aria-label, regardless of what's visually shown.
        const status = done ? 'completed' : active ? 'current step' : 'upcoming';
        return (
          <div
            key={s.key}
            className={'bp-step' + (done ? ' done' : '') + (active ? ' active' : '')}
            role="listitem"
            aria-current={active ? 'step' : undefined}
            aria-label={`${s.label} — ${status}`}
          >
            <motion.span
              className="bp-dot"
              aria-hidden="true"
              animate={{ scale: active && !reduceMotion ? 1.14 : 1 }}
              transition={{ duration: DURATION.base, ease: EASE.out }}
            >
              {done ? <Check size={11} strokeWidth={3} /> : i + 1}
            </motion.span>
            {active && <span className="bp-label" aria-hidden="true">{s.label}</span>}
            {i < BOOKING_STEPS.length - 1 && (
              <span className="bp-line" aria-hidden="true">
                <motion.span
                  className="bp-line-fill"
                  animate={{ scaleX: done ? 1 : 0 }}
                  transition={{ duration: DURATION.slow, ease: EASE.out }}
                />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
