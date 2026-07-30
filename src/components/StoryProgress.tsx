import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface StorySection {
  id: string;
  label: string;
}

/** A quiet chapter rail down the side of the page — desktop only, purely a
 *  navigational reflection of the 6-section narrative, not a motion effect
 *  in its own right. Clicking a dot scrolls to that chapter. */
export default function StoryProgress({ sections }: { sections: StorySection[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const triggers = sections
      .map((s, i) => {
        const el = document.getElementById(s.id);
        if (!el) return null;
        return ScrollTrigger.create({
          trigger: el,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => { if (self.isActive) setActive(i); },
        });
      })
      .filter((t): t is ScrollTrigger => t !== null);

    return () => triggers.forEach((t) => t.kill());
  }, [sections]);

  function goTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <nav className="story-progress" aria-label="Page sections">
      {sections.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className={'story-dot' + (i === active ? ' active' : '')}
          onClick={() => goTo(s.id)}
          aria-label={s.label}
          aria-current={i === active ? 'true' : undefined}
        >
          <span className="story-dot-label">{s.label}</span>
        </button>
      ))}
    </nav>
  );
}
