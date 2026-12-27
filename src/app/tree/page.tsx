import TreeOfLife from '@/components/TreeOfLife';

export const metadata = { title: 'The Tree of Life · 777 Ritual Designer' };

export default function TreePage() {
  return (
    <div className="space-y-8">
      <header className="pt-4">
        <p className="eyebrow text-gold/60">Sephiroth · Paths · Correspondences</p>
        <h1 className="display-title text-4xl sm:text-5xl mt-3">
          <span className="gilt">The Tree of Life</span>
        </h1>
        <p className="text-foreground/55 mt-3 text-lg max-w-2xl">
          The ten spheres of the Qabalah and the twenty-two paths between them, with what each means, what 777 gives
          it, and the gods, spirits and workings of the Generator that belong to it.
        </p>
      </header>
      <TreeOfLife />
      <footer className="text-xs text-foreground/45 max-w-3xl space-y-2">
        <p>
          Attributions follow the Hermetic Order of the Golden Dawn as Aleister Crowley tabulated them in 777 (1909):
          divine names, archangels and choirs, colors, stones, plants, perfumes, animals and the gods of other
          pantheons. Magical images, virtues, vices and spiritual experiences are from the Golden Dawn papers as Dion
          Fortune gives them in The Mystical Qabalah (1935). Some lists swap Raphael and Michael between Tiphareth and
          Hod; the Golden Dawn puts Raphael in Tiphareth. The paths take the Golden Dawn’s order of the tarot trumps,
          with Strength on Teth and Justice on Lamed; Crowley’s later Thoth deck swaps them, and swaps the Emperor and
          the Star.
        </p>
        <p>
          The Generator’s records are placed by their sphere: the seven classical planets by the sephiroth they
          govern, and the Earth by Malkuth. Modern tables give the outer planets to the Supernals; here Uranus is
          placed with the zodiac in Chokmah and Neptune and Pluto with the Primum Mobile in Kether.
        </p>
      </footer>
    </div>
  );
}
