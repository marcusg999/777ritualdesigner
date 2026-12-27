'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Correspondence, RitualStep, EnrichmentData } from '@/lib/types';

interface RitualOutlineProps {
  steps: RitualStep[];
  disclaimer: string;
  enrichment?: EnrichmentData;
  /** The working's correspondences; given, the outline adds the steps the viewer's own birth chart asks for. */
  correspondences?: Correspondence;
}

type NatalModule = typeof import('@/lib/natal');
const noSubscribe = () => () => undefined;
const noBirth = () => null;

/**
 * The steps the viewer's saved birth chart adds. The chart's astronomy is
 * loaded only after the outline is shown, so it never weighs on the first page load.
 */
function useNatalSteps(c?: Correspondence): { personal: RitualStep[]; mod: NatalModule | null } {
  const [mod, setMod] = useState<NatalModule | null>(null);
  useEffect(() => {
    if (!c) return;
    let live = true;
    import('@/lib/natal').then((m) => live && setMod(m));
    return () => {
      live = false;
    };
  }, [c]);
  const birth = useSyncExternalStore(mod?.subscribeBirth ?? noSubscribe, mod?.getBirthSnapshot ?? noBirth, noBirth);
  const personal = useMemo(() => (mod && birth && c ? mod.natalStepsFor(birth, c, new Date()) : []), [mod, birth, c]);
  return { personal, mod };
}

export default function RitualOutline({ steps, disclaimer, enrichment, correspondences }: RitualOutlineProps) {
  const { personal, mod } = useNatalSteps(correspondences);
  const base = enrichment?.additionalSteps ? [...steps, ...enrichment.additionalSteps] : steps;
  const allSteps = mod && personal.length > 0 ? mod.weaveSteps(base, personal) : base;

  return (
    <div className="card space-y-5">
      <h3 className="text-xl font-display text-gold font-semibold">Ritual Outline</h3>

      <ol className="space-y-5">
        {allSteps.map((step, index) => (
          <li key={index} className="flex gap-3.5">
            <div
              className="step-num"
              style={{
                fontVariantNumeric: 'tabular-nums',
                ...(step.personal ? { borderStyle: 'dashed' } : {}),
              }}
            >
              {index + 1}
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <p className="section-label mb-1">
                {step.phase}
                {step.personal && <span className="text-gold"> · ✦ For your chart</span>}
              </p>
              <p className="text-[0.95rem] text-foreground/85 leading-relaxed">{step.action}</p>
              {step.notes && (
                <p className="text-sm text-foreground/45 mt-1 italic">{step.notes}</p>
              )}
            </div>
          </li>
        ))}
      </ol>

      {personal.length > 0 && (
        <p className="text-xs text-foreground/50">
          ✦ Steps fitted to your{' '}
          <Link href="/sidereal/#birth-chart" className="text-gold hover:underline">
            birth chart
          </Link>{' '}
          by Jyotish — see “Your chart in this working” below.
        </p>
      )}

      <div className="pt-4" style={{ borderTop: '1px solid var(--hairline)' }}>
        <p className="text-sm text-foreground/45 leading-relaxed italic">
          ⚐ {disclaimer}
        </p>
      </div>
    </div>
  );
}
