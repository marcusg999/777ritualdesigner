'use client';

import { useEffect, useRef, useState } from 'react';
import { SiderealTime } from 'astronomy-engine';
import type * as THREE from 'three';
import { SIGNS, type Planet } from '@/lib/timing';
import type { SkyPosition } from '@/lib/cycles';
import { ASTRO_GLYPH } from '@/lib/tarot';
import { glowTexture, labelTexture, moonTexture } from './textures';
import { earthTexture, OBLIQUITY } from './earth';

// The zodiac band, and each planet on its own Chaldean sphere inside it.
const BAND_IN = 5.25;
const BAND_OUT = 6.25;
const ORBIT: Record<Planet, number> = { Moon: 1.35, Mercury: 1.95, Venus: 2.5, Sun: 3.1, Mars: 3.7, Jupiter: 4.25, Saturn: 4.8 };
const SIZE: Record<Planet, number> = { Moon: 0.13, Mercury: 0.1, Venus: 0.14, Sun: 0.3, Mars: 0.12, Jupiter: 0.22, Saturn: 0.19 };
const COLOR: Record<Planet, number> = {
  Moon: 0xd8d4c8, Mercury: 0xb8b0a4, Venus: 0xeadcae, Sun: 0xffd36b, Mars: 0xc8553a, Jupiter: 0xd9b38a, Saturn: 0xd8c38e,
};
// Fire, earth, air, water, in the signs' order from Aries.
const ELEMENT_COLOR = [0xd0453a, 0x5d8a3c, 0xe0c25a, 0x3d6fc0];

/** A longitude on the ecliptic plane (y is the ecliptic's north pole), counter-clockwise from 0° Aries. */
const at = (lon: number, r: number, y = 0): [number, number, number] => {
  const a = (lon * Math.PI) / 180;
  return [r * Math.cos(a), y, -r * Math.sin(a)];
};

interface Built {
  /** Place the planets, and turn the Earth to the given sidereal time (degrees). */
  setPositions: (p: SkyPosition[], sidereal: number) => void;
  dispose: () => void;
}

interface BuildOptions {
  reducedMotion: boolean;
  OrbitControls: typeof import('three/examples/jsm/controls/OrbitControls.js').OrbitControls;
  /** The browser took the 3D context away (a GPU reset, or too many contexts). */
  onLost: () => void;
  /** …and gave it back. */
  onRestored: () => void;
}

function build(T: typeof THREE, canvasHolder: HTMLDivElement, { reducedMotion, OrbitControls, onLost, onRestored }: BuildOptions): Built | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null; // WebGL is off, unsupported, or blocked for this site
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  canvasHolder.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0, 8.2, 10.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  // No zoom: the mouse wheel and pinch keep scrolling the page, and the camera
  // distance is set so the wheel always fits the frame (see fitDistance).
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.9; // one turn a minute or so
  // Between nearly overhead and a little below the ecliptic.
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.6;
  // A vertical swipe over the heavens scrolls the page; a sideways one turns them.
  renderer.domElement.style.touchAction = 'pan-y';

  const disposables: Array<{ dispose: () => void }> = [];
  // Labels keep their size on screen as the camera steps back for a narrow frame.
  const labels: Array<{ sprite: THREE.Sprite; w: number; h: number }> = [];
  const sized = (sprite: THREE.Sprite, w: number, h: number) => {
    labels.push({ sprite, w, h });
    sprite.scale.set(w, h, 1);
    return sprite;
  };
  const keep = <D extends { dispose: () => void }>(d: D) => (disposables.push(d), d);

  // Stars
  {
    const n = 900;
    const pos = new Float32Array(n * 3);
    let s = 7;
    const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1;
      const t = rand() * Math.PI * 2;
      const r = 60 + rand() * 30;
      pos.set([r * Math.sqrt(1 - u * u) * Math.cos(t), r * u, r * Math.sqrt(1 - u * u) * Math.sin(t)], i * 3);
    }
    const geo = keep(new T.BufferGeometry());
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    scene.add(new T.Points(geo, keep(new T.PointsMaterial({ color: 0xe8e2d0, size: 0.18, sizeAttenuation: true, transparent: true, opacity: 0.7 }))));
  }

  // The zodiac band, colored by element, with its sign glyphs.
  for (let i = 0; i < 12; i++) {
    const seg = new T.Mesh(
      keep(new T.RingGeometry(BAND_IN, BAND_OUT, 24, 1, (i * Math.PI) / 6, Math.PI / 6)),
      keep(new T.MeshBasicMaterial({ color: ELEMENT_COLOR[i % 4], transparent: true, opacity: i % 2 ? 0.2 : 0.3, side: T.DoubleSide, depthWrite: false }))
    );
    seg.rotation.x = -Math.PI / 2;
    scene.add(seg);
    const label = new T.Sprite(keep(new T.SpriteMaterial({ map: keep(labelTexture(T, ASTRO_GLYPH[SIGNS[i]], '#f0e2b6')), depthWrite: false })));
    label.position.set(...at(i * 30 + 15, (BAND_IN + BAND_OUT) / 2, 0.05));
    scene.add(sized(label, 1.3, 0.65));
  }
  // Sign boundaries, the band's edges and the planets' spheres.
  {
    const pts: number[] = [];
    for (let i = 0; i < 12; i++) pts.push(...at(i * 30, BAND_IN), ...at(i * 30, BAND_OUT));
    const geo = keep(new T.BufferGeometry());
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    scene.add(new T.LineSegments(geo, keep(new T.LineBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.55 }))));
    const circle = (r: number, opacity: number) => {
      const c: number[] = [];
      for (let a = 0; a <= 360; a += 2) c.push(...at(a, r));
      const g = keep(new T.BufferGeometry());
      g.setAttribute('position', new T.Float32BufferAttribute(c, 3));
      scene.add(new T.Line(g, keep(new T.LineBasicMaterial({ color: 0xd4af37, transparent: true, opacity }))));
    };
    circle(BAND_IN, 0.6);
    circle(BAND_OUT, 0.6);
    for (const r of Object.values(ORBIT)) circle(r, 0.12);
  }

  // Earth at the centre. Its axis leans 23.4° from the ecliptic's pole toward
  // 0° Cancer (the north pole faces the Sun at the June solstice), and it is
  // turned so that Greenwich faces the right ascension of the sidereal time:
  // the side toward the Sun is in daylight.
  const axis = new T.Group();
  axis.rotation.x = -(OBLIQUITY * Math.PI) / 180;
  scene.add(axis);
  const earth = new T.Mesh(
    keep(new T.SphereGeometry(0.46, 96, 64)),
    keep(new T.MeshStandardMaterial({ map: keep(earthTexture(T)), roughness: 0.78, metalness: 0 }))
  );
  axis.add(earth);
  // A thin blue rim of atmosphere.
  const air = new T.Mesh(
    keep(new T.SphereGeometry(0.5, 64, 32)),
    keep(new T.MeshBasicMaterial({ color: 0x7fb2ff, transparent: true, opacity: 0.14, side: T.BackSide, depthWrite: false }))
  );
  axis.add(air);
  scene.add(new T.AmbientLight(0xb8c4e0, 0.35));
  const sunlight = new T.PointLight(0xfff1d6, 60, 0, 1.6);
  scene.add(sunlight);

  // The planets.
  const moonTex = keep(moonTexture(T));
  const bodies = new Map<Planet, { mesh: THREE.Mesh; label: THREE.Sprite; pointer: THREE.Line; retro: boolean | null }>();
  for (const planet of Object.keys(ORBIT) as Planet[]) {
    const material =
      planet === 'Sun'
        ? keep(new T.MeshBasicMaterial({ color: COLOR.Sun }))
        : keep(new T.MeshStandardMaterial({ color: COLOR[planet], roughness: 0.9, map: planet === 'Moon' ? moonTex : null }));
    const mesh = new T.Mesh(keep(new T.SphereGeometry(SIZE[planet], 40, 24)), material);
    if (planet === 'Sun') {
      const glow = new T.Sprite(keep(new T.SpriteMaterial({ map: keep(glowTexture(T, 'rgba(255,210,110,1)')), blending: T.AdditiveBlending, depthWrite: false })));
      glow.scale.set(1.6, 1.6, 1);
      mesh.add(glow);
    }
    if (planet === 'Saturn') {
      const ring = new T.Mesh(keep(new T.RingGeometry(0.26, 0.38, 48)), keep(new T.MeshStandardMaterial({ color: 0xcdb987, side: T.DoubleSide, transparent: true, opacity: 0.8 })));
      ring.rotation.x = -Math.PI / 2 + 0.47;
      mesh.add(ring);
    }
    scene.add(mesh);
    const label = sized(new T.Sprite(keep(new T.SpriteMaterial({ depthWrite: false }))), 1.1, 0.55);
    scene.add(label);
    // A faint line from the planet out to the band, where its sign is read.
    const pg = keep(new T.BufferGeometry());
    pg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    const pointer = new T.Line(pg, keep(new T.LineDashedMaterial({ color: COLOR[planet], dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.55 })));
    scene.add(pointer);
    bodies.set(planet, { mesh, label, pointer, retro: null });
  }

  const labelTextures = new Map<string, THREE.CanvasTexture>();
  const labelFor = (planet: Planet, retro: boolean) => {
    const key = `${planet}${retro}`;
    if (!labelTextures.has(key)) {
      labelTextures.set(key, labelTexture(T, `${ASTRO_GLYPH[planet]}${retro ? ' ℞' : ''}`, retro ? '#ff9a8a' : '#f6ead0'));
    }
    return labelTextures.get(key)!;
  };

  const setPositions = (positions: SkyPosition[], sidereal: number) => {
    earth.rotation.y = (sidereal * Math.PI) / 180;
    for (const p of positions) {
      const b = bodies.get(p.planet)!;
      const [x, y, z] = at(p.lon, ORBIT[p.planet]);
      b.mesh.position.set(x, y, z);
      b.label.position.set(x, SIZE[p.planet] + 0.32, z);
      if (b.retro !== p.retrograde) {
        (b.label.material as THREE.SpriteMaterial).map = labelFor(p.planet, p.retrograde);
        (b.label.material as THREE.SpriteMaterial).needsUpdate = true;
        b.retro = p.retrograde;
      }
      const attr = b.pointer.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.setXYZ(0, x, y, z);
      attr.setXYZ(1, ...at(p.lon, BAND_IN));
      attr.needsUpdate = true;
      b.pointer.computeLineDistances();
      if (p.planet === 'Sun') sunlight.position.set(x, y, z);
    }
    render();
  };

  // The nearest distance at which the whole band (and its labels) fits the
  // frame, for a camera at this angle above the ecliptic. The wheel is round,
  // so the turn around it doesn't matter. Cached per angle; cleared on resize.
  const fits = new Map<number, number>();
  const probe = new T.PerspectiveCamera();
  const rim: THREE.Vector3[] = [];
  for (let a = 0; a < 360; a += 5) rim.push(new T.Vector3(...at(a, BAND_OUT + 0.35)), new T.Vector3(...at(a, BAND_OUT + 0.35, 0.6)));
  const v = new T.Vector3();
  const fitDistance = (polar: number) => {
    const key = Math.round(polar * 200);
    const cached = fits.get(key);
    if (cached) return cached;
    probe.fov = camera.fov;
    probe.aspect = camera.aspect;
    probe.near = 0.1;
    probe.far = 200;
    probe.updateProjectionMatrix();
    const fitsAt = (d: number) => {
      probe.position.set(0, d * Math.cos(polar), d * Math.sin(polar));
      probe.lookAt(0, 0, 0);
      probe.updateMatrixWorld();
      return rim.every((p) => {
        v.copy(p).project(probe);
        return Math.abs(v.x) <= 0.97 && Math.abs(v.y) <= 0.95 && v.z < 1;
      });
    };
    let lo = BAND_OUT + 1;
    let hi = 80;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (fitsAt(mid)) hi = mid;
      else lo = mid;
    }
    fits.set(key, hi);
    return hi;
  };
  const refit = () => {
    const d = fitDistance(controls.getPolarAngle());
    if (Math.abs(camera.position.length() - d) > 1e-4) camera.position.setLength(d);
  };

  const resize = () => {
    const w = canvasHolder.clientWidth;
    const h = canvasHolder.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fits.clear();
    refit();
    // Labels keep their size on screen when the camera stands further back.
    const k = Math.min(1.9, Math.max(1, fitDistance(Math.atan2(10.5, 8.2)) / 13.5));
    for (const l of labels) l.sprite.scale.set(l.w * k, l.h * k, 1);
    render();
  };
  const render = () => renderer.render(scene, camera);

  // One frame is scheduled at a time, and only while the heavens are on screen
  // and the tab is visible. Auto-rotation keeps the loop going; otherwise it
  // runs only while the view is being moved or is settling after a drag.
  let frame = 0;
  let visible = false;
  const schedule = () => {
    if (!frame && !lost && visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  function loop() {
    frame = 0;
    // update() fires 'change' when the view moved, which schedules the next frame.
    controls.update();
    refit();
    render();
    if (controls.autoRotate) schedule();
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    schedule();
  });
  io.observe(canvasHolder);
  const onVisibility = () => schedule();
  document.addEventListener('visibilitychange', onVisibility);
  controls.addEventListener('change', schedule);

  // If the browser takes the context away, stop drawing and say so; three.js
  // rebuilds its state if the context comes back.
  let lost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault(); // ask for it back
    lost = true;
    cancelAnimationFrame(frame);
    frame = 0;
    onLost();
  };
  const onContextRestored = () => {
    lost = false;
    render();
    schedule();
    onRestored();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
  const ro = new ResizeObserver(resize);
  ro.observe(canvasHolder);
  resize();

  return {
    setPositions,
    dispose: () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      controls.dispose();
      for (const t of labelTextures.values()) t.dispose();
      for (const d of disposables) d.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.dispose();
      // Hand the context back now rather than at garbage collection: browsers
      // allow only a few at once, and drop the oldest when there are too many.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/**
 * The heavens at a moment: the twelve signs around the Earth, and the Sun,
 * Moon and planets each at its true ecliptic longitude on its Chaldean sphere.
 * Drag to turn it. The list beside it says the same in words.
 */
export default function Heavens3D({ positions, at, caption }: { positions: SkyPosition[]; at: Date; caption: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const built = useRef<Built | null>(null);
  // Greenwich apparent sidereal time, in degrees: how far the Earth has turned.
  const sidereal = SiderealTime(at) * 15;
  const latest = useRef({ positions, sidereal });
  // none: WebGL couldn't start at all; lost: it started, then the browser took it away.
  const [state, setState] = useState<'loading' | 'ready' | 'none' | 'lost'>('loading');

  useEffect(() => {
    latest.current = { positions, sidereal };
    built.current?.setPositions(positions, sidereal);
  }, [positions, sidereal]);

  useEffect(() => {
    let disposed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')]).then(([T, { OrbitControls }]) => {
      if (disposed || !holder.current) return;
      const b = build(T, holder.current, {
        reducedMotion,
        OrbitControls,
        onLost: () => setState('lost'),
        onRestored: () => setState('ready'),
      });
      if (!b) {
        setState('none'); // no WebGL: the list below still says where everything stands
        return;
      }
      built.current = b;
      b.setPositions(latest.current.positions, latest.current.sidereal);
      setState('ready');
    });
    return () => {
      disposed = true;
      built.current?.dispose();
      built.current = null;
    };
  }, []);

  return (
    <figure className="space-y-3">
      <div
        ref={holder}
        hidden={state === 'none' || state === 'lost'}
        className="relative w-full aspect-[4/3] sm:aspect-[16/9] rounded-lg overflow-hidden cursor-grab active:cursor-grabbing"
        style={{ background: 'radial-gradient(ellipse at center, color-mix(in srgb, var(--amethyst) 14%, transparent), transparent 70%)' }}
      >
        {state === 'loading' && <div className="absolute inset-0 animate-pulse" aria-hidden="true" />}
      </div>
      {state === 'none' || state === 'lost' ? (
        <figcaption className="text-xs text-foreground/55 italic">
          {state === 'none'
            ? 'The turning wheel needs 3D graphics (WebGL), which this browser has turned off or blocked for this site. Restarting the browser, or turning on hardware acceleration in its settings, usually brings it back.'
            : 'The browser paused 3D graphics for this page. Reloading the page usually brings the wheel back.'}{' '}
          Where each planet stands is listed below.
        </figcaption>
      ) : (
        <figcaption className="text-xs text-foreground/45">{caption}</figcaption>
      )}
      <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-x-4 gap-y-1.5 list-none" aria-label="Where the planets stand">
        {positions.map((p) => (
          <li key={p.planet} className="text-sm text-foreground/80 flex items-baseline gap-1.5">
            <span className="text-gold" aria-hidden="true" style={{ fontFamily: 'serif' }}>
              {ASTRO_GLYPH[p.planet]}
            </span>
            <span>
              {p.planet} <span className="text-foreground/55">{Math.floor(p.degree)}° {p.sign}</span>
              {p.retrograde && (
                <span style={{ color: 'var(--caution-title)' }} title="Retrograde">
                  {' '}
                  ℞
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
