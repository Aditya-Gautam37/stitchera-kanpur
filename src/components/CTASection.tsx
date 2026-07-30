import { NavLink } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { buttonHoverMotion } from '../lib/motion/variants';
import Reveal from './Reveal';

export interface CTAButtonConfig {
  label: string;
  to?: string;
  onClick?: () => void;
}

export interface CTASectionProps {
  icon: LucideIcon;
  heading: string;
  body: string;
  primary: CTAButtonConfig;
  secondary?: CTAButtonConfig;
}

const MotionNavLink = motion(NavLink);

/** Final call-to-action banner — same visual treatment as Home.tsx's
 *  .cta-banner, generalized so other pages can reuse it with their own
 *  copy and button targets without changing the booking workflow itself. */
export default function CTASection({ icon: Icon, heading, body, primary, secondary }: CTASectionProps) {
  const reduceMotion = useReducedMotion();

  return (
    <Reveal className="cta-banner">
      <span className="cta-icon"><Icon size={24} /></span>
      <h2>{heading}</h2>
      <p>{body}</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        {primary.to ? (
          <MotionNavLink to={primary.to} className="btn btn-primary" {...(reduceMotion ? {} : buttonHoverMotion)}>
            {primary.label}
          </MotionNavLink>
        ) : (
          <button type="button" className="btn btn-primary" onClick={primary.onClick}>{primary.label}</button>
        )}
        {secondary && (
          secondary.to ? (
            <NavLink to={secondary.to} className="btn btn-ghost">{secondary.label}</NavLink>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={secondary.onClick}>{secondary.label}</button>
          )
        )}
      </div>
    </Reveal>
  );
}
