'use client';

import { useEffect, useRef } from 'react';

import { moonPath, playPath } from '@/lib/moon';

import { MoonMark } from './Brand';

const width = 440;
const height = 190;
const center = { x: width / 2, y: height / 2 };

function cloud(ctx: CanvasRenderingContext2D, compact: boolean) {
  const moon = new Path2D(moonPath);
  const play = new Path2D(playPath);
  const points = [];
  const spacing = compact ? 1 : 0.72;
  for (let y = 2; y <= 46; y += spacing) {
    for (let x = 2; x <= 46; x += spacing) {
      const inner = ctx.isPointInPath(play, x, y);
      if (!inner && !ctx.isPointInPath(moon, x, y)) continue;
      const distance = 28 + Math.random() * 180;
      const arm: number = points.length % 3;
      const phase =
        (arm * Math.PI * 2) / 3 +
        distance * 0.024 +
        (Math.random() - 0.5) * 0.74;
      points.push({
        x: (x - 24) * 2.85,
        y: (y - 24) * 2.85,
        angle: phase,
        radius: distance,
        offset: (inner ? 0.16 : 0) + Math.random() * 0.31,
        size: (0.67 + Math.random() * 0.8) * (compact ? 1.5 : 1),
        color: inner
          ? '#eaeaff'
          : ['#ae89ff', '#c6baff', '#8daaff', '#f1edff'][points.length % 4],
      });
    }
  }
  return points;
}

function Particles({ compact }: { compact: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.Path2D) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const points = cloud(ctx, compact);
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    const pointer = { x: -999, y: -999 };
    let hovering = false;
    let force = 0;
    const move = (e: PointerEvent) => {
      hovering = true;
      const box = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - box.left) / box.width) * width;
      pointer.y = ((e.clientY - box.top) / box.height) * height;
    };
    const leave = () => {
      hovering = false;
    };
    let frame = 0;
    let start = 0;
    let last = -100;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < (!hovering && start && now - start > 1600 ? 32 : 15))
        return;
      last = now;
      if (!start) start = now;
      const t = (now - start) / 1000;
      force += ((hovering ? 1 : 0) - force) * 0.18;
      // Start by assembling once, then release a travelling band of particles.
      // The mark remains legible even on long requests.
      ctx.clearRect(0, 0, width, height);
      for (const point of points) {
        const settle = Math.max(
          0,
          1 - Math.max(0, t * (compact ? 1.4 : 1) - point.offset) / 0.96
        );
        const sweep =
          Math.max(0, Math.sin(2.15 * t - point.x / 34 - point.offset * 3)) **
          10;
        const drift = settle ** 2 + (1 - settle) * sweep * 0.055;
        const a = point.angle + drift * 2.5 + t * 0.4;
        const spread = point.radius * drift;
        let x = center.x + point.x * (1 - drift) + Math.cos(a) * spread;
        let y = center.y + point.y * (1 - drift) + Math.sin(a) * spread * 0.44;
        const dx = x - pointer.x,
          dy = y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1600) {
          const push = force * (1 - d2 / 1600) ** 2 * 2.3;
          x += dx * push;
          y += dy * push;
        }
        ctx.globalAlpha =
          (0.86 + 0.14 * Math.sin(t * 3 + point.angle)) * (1 - drift * 0.5);
        ctx.fillStyle = point.color;
        ctx.beginPath();
        ctx.arc(x, y, point.size, 0, Math.PI * 2);
        ctx.fill();
      }
      // A few loose stars orbit the assembled mark on longer loads.
      if (t > 0.5) {
        for (let i = 0; i < Math.min(40, points.length); i++) {
          const p = points[i];
          const angle = p.angle + t * (0.4 + (i % 5) * 0.09);
          const r = 68 + p.radius * 0.48;
          const x = center.x + Math.cos(angle) * r;
          const y =
            center.y + Math.sin(angle) * r * 0.35 - (x - center.x) * 0.18;
          ctx.globalAlpha =
            Math.min(1, t - 0.5) * (0.25 + 0.24 * Math.cos(i * 7 + t * 2));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(x, y, p.size * 0.83, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (motion.matches) delete canvas.dataset.ready;
      else if (!document.hidden) frame = requestAnimationFrame(draw);
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    canvas.addEventListener('pointerup', leave);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointercancel', leave);
      canvas.removeEventListener('pointerup', leave);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, [compact]);

  return (
    <div className='particle-field' aria-hidden>
      <canvas ref={ref} width={width} height={height} />
      <MoonMark size={124} />
    </div>
  );
}

export default function ParticleLoader({
  label,
  title,
  compact = false,
}: {
  label: string;
  title?: string;
  compact?: boolean;
}) {
  return (
    <div
      role='status'
      className={'particle-loader' + (compact ? ' is-compact' : '')}
    >
      <Particles compact={compact} />
      {title && <h1>{title}</h1>}
      <span>{label}</span>
    </div>
  );
}
