import { Quote } from 'lucide-react';

export interface TestimonialCardProps {
  body: string;
  author: string;
  rating: number;
  avatarBg: string;
}

function initials(name: string) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

/** A single customer quote card — extracted from Home.tsx's testimonials
 *  section so it can be reused on the Services page's trust section. */
export default function TestimonialCard({ body, author, rating, avatarBg }: TestimonialCardProps) {
  return (
    <div className="card testimonial-card">
      <Quote size={22} style={{ color: 'var(--marigold)' }} fill="var(--marigold)" />
      <p style={{ fontSize: 13.5, lineHeight: 1.55, margin: 0, color: 'var(--ink)' }}>{body}</p>
      <div className="testimonial-head" style={{ justifyContent: 'space-between' }}>
        <div className="testimonial-head">
          <span className="avatar avatar-sm" style={{ background: avatarBg }}>{initials(author)}</span>
          <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--indigo)' }}>{author}</span>
        </div>
        <span className="mono" style={{ fontSize: 12, color: 'var(--marigold)' }}>{'★'.repeat(rating)}</span>
      </div>
    </div>
  );
}
