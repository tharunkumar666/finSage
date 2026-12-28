import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import createGlobe from 'cobe';

// Degrees of longitude, turned into the angle cobe uses to face it.
const facing = (longitude: number) => (3 * Math.PI) / 2 - (longitude * Math.PI) / 180;
const TILT = 0.02; // Nearly level, so India passes above the line the globe is cut at.
const RADIANS_PER_MS = (2 * Math.PI) / 48_000; // One turn in 48 seconds.

const places: { location: [number, number]; size: number }[] = [
  { location: [19.076, 72.8777], size: 0.11 }, // Mumbai: NSE and BSE
  { location: [40.7128, -74.006], size: 0.05 },
  { location: [51.5074, -0.1278], size: 0.05 },
  { location: [50.1109, 8.6821], size: 0.04 },
  { location: [35.6762, 139.6503], size: 0.05 },
  { location: [22.3193, 114.1694], size: 0.04 },
  { location: [1.3521, 103.8198], size: 0.04 },
  { location: [-33.8688, 151.2093], size: 0.04 },
];

/** Keeps turning while it is on screen; drag to spin it, or pause it. Based on Magic UI's globe (cobe). */
const MarketGlobe = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  // The glass stays a moment after a press, then only the symbol is left.
  const [touched, setTouched] = useState(0);
  useEffect(() => {
    if (!touched) return;
    const timer = window.setTimeout(() => setTouched(0), 1200);
    return () => window.clearTimeout(timer);
  }, [touched]);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!document.createElement('canvas').getContext('webgl')) return;

    // The same ratio for the picture and for the canvas it is drawn on. If they differ, a resize cuts the globe off.
    const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    let size = canvas.offsetWidth;
    let phi = facing(105); // India comes to the front a few seconds in.
    let velocity = 0;
    let last = 0;
    let drag: { x: number; phi: number } | null = null;

    const globe = createGlobe(canvas, {
      width: size * ratio, height: size * ratio, devicePixelRatio: ratio, phi, theta: TILT,
      dark: 1, diffuse: 1.4, mapSamples: 16000, mapBrightness: 5, mapBaseBrightness: 0.02,
      // sRGB versions of the ink band's own colours: --color-field-accent for the markers, --color-field for the glow.
      baseColor: [0.42, 0.62, 0.53], markerColor: [0.55, 0.92, 0.72], glowColor: [0.05, 0.13, 0.1],
      markers: places,
      onRender: (state) => {
        const now = performance.now();
        const passed = last ? Math.min(now - last, 100) : 0;
        last = now;
        if (!drag) {
          velocity *= 0.94;
          phi += velocity + (pausedRef.current ? 0 : passed * RADIANS_PER_MS);
        }
        state.phi = phi;
        state.width = size * ratio;
        state.height = size * ratio;
      },
    });

    // Nothing is drawn while the globe is out of sight.
    const sight = new IntersectionObserver(([entry]) => { last = 0; globe.toggle(entry.isIntersecting); });
    sight.observe(canvas);

    const fit = new ResizeObserver(() => {
      if (!canvas.offsetWidth || canvas.offsetWidth === size) return;
      size = canvas.offsetWidth;
      globe.resize();
    });
    fit.observe(canvas);

    const down = (event: PointerEvent) => {
      velocity = 0;
      drag = { x: event.clientX, phi };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag) return;
      const next = drag.phi + (event.clientX - drag.x) / 200;
      velocity = Math.max(-0.08, Math.min(0.08, next - phi));
      phi = next;
    };
    const up = () => { drag = null; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    return () => {
      sight.disconnect();
      fit.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      globe.destroy();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="lp-globe__canvas" aria-hidden="true" />
      <button type="button" className="lp-globe__pause" aria-label="Pause the globe" aria-pressed={paused} data-touched={touched ? '' : undefined} onClick={() => { setPaused(!paused); setTouched(Date.now()); }}>
        {paused ? <Play key="play" className="h-5 w-5 translate-x-px" fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Pause key="pause" className="h-5 w-5" fill="currentColor" strokeWidth={0} aria-hidden="true" />}
      </button>
    </>
  );
};

export default MarketGlobe;
