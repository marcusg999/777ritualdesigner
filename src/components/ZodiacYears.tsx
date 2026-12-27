'use client';

import { useSyncExternalStore } from 'react';
import { animalYears, ZODIAC_ANIMALS, type AnimalYear } from '@/lib/chinese';

const subscribe = () => () => {};

/**
 * Which years are past, current and next depends on today's date, which a
 * static build would freeze, so they are worked out once the page is in the
 * browser.
 */
function useInBrowser(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

const formatDay = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** The zodiac animal an entity id names, if any (0 = Rat). */
export function zodiacBranch(entityId?: string): number {
  return ZODIAC_ANIMALS.findIndex((a) => `zodiac-${a.toLowerCase()}` === entityId);
}

function Row({ label, y, now }: { label: string; y: AnimalYear; now: boolean }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className={`eyebrow w-16 shrink-0 ${now ? 'text-gold' : 'text-foreground/45'}`}>{label}</span>
      <span className={now ? 'text-foreground/90' : 'text-foreground/70'}>
        {y.year} · Year of the {y.element} {y.animal}
      </span>
      <span className="text-xs text-foreground/45">
        {formatDay(y.start)} – {formatDay(y.end)}
      </span>
    </li>
  );
}

/** The animal's most recent past year, its current year if this is one, and its next — with their Lunar New Years. */
export default function ZodiacYears({ entityId }: { entityId?: string }) {
  const inBrowser = useInBrowser();
  const branch = zodiacBranch(entityId);
  if (branch < 0 || !inBrowser) return null;
  const { past, current, next } = animalYears(branch, new Date());
  return (
    <div>
      <h4 className="section-label mb-1.5">Years of the {ZODIAC_ANIMALS[branch]}</h4>
      <ul className="space-y-1 list-none">
        <Row label="Last" y={past} now={false} />
        {current && <Row label="Now" y={current} now />}
        <Row label="Next" y={next} now={false} />
      </ul>
    </div>
  );
}
