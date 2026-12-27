import SiderealView from '@/components/SiderealView';

export const metadata = { title: 'The Sidereal Zodiac · 777 Ritual Designer' };

export default function SiderealPage() {
  return (
    <div className="space-y-8">
      <header className="pt-4">
        <p className="eyebrow text-gold/60">Rashis · Nakshatras · Navagraha · Birth chart</p>
        <h1 className="display-title text-4xl sm:text-5xl mt-3">
          <span className="gilt">The Sidereal Zodiac</span>
        </h1>
        <p className="text-foreground/55 mt-3 text-lg max-w-2xl">
          The signs as the stars hold them, the twenty-seven mansions of the Moon, and where the nine grahas of Jyotish
          stand today — with what each governs and the workings it suits — and your own birth chart, to time each
          working to you.
        </p>
      </header>
      <SiderealView />
      <footer className="text-xs text-foreground/45 max-w-3xl space-y-2">
        <p>
          Two zodiacs, one sky. The tropical zodiac of Western astrology begins at the spring equinox, so it keeps
          step with the seasons. The sidereal zodiac of Jyotish begins among the fixed stars, opposite Spica. The
          Earth’s axis wobbles like a top, once in about 25,800 years, so the equinox slides back along the stars
          by about a degree every 72 years — the precession of the equinoxes. The two zodiacs coincided around 285
          CE; the gap between them, the ayanamsa, is now about 24°.
        </p>
        <p>
          Positions are computed with astronomy-engine and set back by the Lahiri (Chitrapaksha) ayanamsa, the one
          the Indian government’s calendar uses. Rahu and Ketu are the Moon’s mean nodes, which move steadily
          backwards; eclipses happen only when the Sun and Moon are near them. Rulers, exaltations and the parts of
          Kalapurusha follow the Brihat Parashara Hora Shastra; the natures of the nakshatras follow the muhurta
          texts.
        </p>
        <p>
          The birth chart counts whole-sign houses from the rising sign, as Parashara does; the Navamsa divides each
          sign into nine parts of 3°20′. The Vimshottari dasha runs 120 years from the lord of the Moon’s birth
          nakshatra, counted in years of 365.25 days; other reckonings of the year move its dates by days to weeks.
          Tara Bala counts the day’s nakshatra from the birth nakshatra in nines; Chandra Bala finds the Moon strong in
          the 1st, 3rd, 6th, 7th, 10th and 11th signs from the birth Moon.
        </p>
      </footer>
    </div>
  );
}
