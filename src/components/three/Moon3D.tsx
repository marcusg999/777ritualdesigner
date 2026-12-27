'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type * as THREE from 'three';
import { moonTexture } from './textures';

/**
 * The Moon as a lit sphere, at the phase given by its elongation from the Sun
 * (0 new, 90 first quarter, 180 full, 270 last quarter), as seen from the
 * north. Until WebGL is ready — or where there is none — the fallback shows.
 */
export default function Moon3D({ angle, size, fallback }: { angle: number; size: number; fallback: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null);
  const draw = useRef<((angle: number) => void) | null>(null);
  const [ready, setReady] = useState(false);
  const latestAngle = useRef(angle);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    import('three').then((T) => {
      if (disposed || !holder.current) return;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return; // no WebGL: the fallback stays
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size);
      // If the browser takes the context away, show the flat moon until it comes back.
      const onLost = (e: Event) => {
        e.preventDefault();
        setReady(false);
      };
      const onRestored = () => {
        draw.current?.(latestAngle.current);
        setReady(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', onLost);
      renderer.domElement.addEventListener('webglcontextrestored', onRestored);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      holder.current.appendChild(renderer.domElement);

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(30, 1, 0.1, 20);
      camera.position.set(0, 0, 4.1);
      const texture = moonTexture(T);
      const moon = new T.Mesh(
        new T.SphereGeometry(1, 96, 64),
        new T.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 1.5, roughness: 1, metalness: 0 })
      );
      scene.add(moon);
      // Earthshine: the dark limb is faintly visible.
      scene.add(new T.AmbientLight(0x8fa3c8, 0.06));
      const sun = new T.DirectionalLight(0xfff6e8, 3.2);
      scene.add(sun);

      draw.current = (a: number) => {
        const r = (a * Math.PI) / 180;
        // Waxing (0–180) lights the right-hand side; full moon is lit from behind the viewer.
        sun.position.set(Math.sin(r) * 10, 0.6, -Math.cos(r) * 10);
        renderer.render(scene, camera);
      };
      draw.current(angle);
      setReady(true);

      cleanup = () => {
        draw.current = null;
        moon.geometry.dispose();
        (moon.material as THREE.Material).dispose();
        texture.dispose();
        renderer.domElement.removeEventListener('webglcontextlost', onLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
        renderer.dispose();
        renderer.forceContextLoss(); // free the context now; browsers allow only a few
        renderer.domElement.remove();
      };
    });
    return () => {
      disposed = true;
      cleanup();
    };
    // The renderer is built once per size; the phase is redrawn below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  useEffect(() => {
    latestAngle.current = angle;
    draw.current?.(angle);
  }, [angle]);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {!ready && <div className="absolute inset-0 flex items-center justify-center">{fallback}</div>}
      <div ref={holder} className="absolute inset-0" style={{ visibility: ready ? 'visible' : 'hidden' }} />
    </div>
  );
}
