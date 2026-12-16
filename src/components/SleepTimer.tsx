'use client';

import { MoonStar } from 'lucide-react';
import { RefObject, useCallback, useEffect, useRef, useState } from 'react';

type Timer = 'off' | 'episode' | number;
type Player = { pause: () => void; notice: { show: string } };

export function useSleepTimer(player: RefObject<Player>) {
  const [timer, setTimer] = useState<Timer>('off');
  const current = useRef<Timer>('off');
  const stopped = useRef(false);

  const change = useCallback((next: Timer) => {
    stopped.current = false;
    current.current = next;
    setTimer(next);
  }, []);

  // Artplayer 的事件处理器只注册一次，通过 ref 读取最新的定时模式。
  const stopIfDue = useCallback(
    (episodeEnded = false) => {
      if (stopped.current) return true;
      const mode = current.current;
      if (
        mode === 'off' ||
        (mode === 'episode' ? !episodeEnded : Date.now() < mode)
      )
        return false;
      change('off');
      stopped.current = true;
      if (player.current) {
        player.current.pause();
        player.current.notice.show = '已按睡眠定时暂停';
      }
      return true;
    },
    [change, player]
  );

  useEffect(() => {
    if (typeof timer !== 'number') return;
    const check = () => stopIfDue();
    const timeout = window.setTimeout(check, Math.max(0, timer - Date.now()));
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', check);
    };
  }, [timer, stopIfDue]);
  return {
    timer,
    change,
    stopIfDue,
    resume: () => {
      stopped.current = false;
    },
  };
}

export default function SleepTimer({
  timer,
  change,
}: {
  timer: Timer;
  change: (value: Timer) => void;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (typeof timer !== 'number') return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [timer]);
  const seconds =
    typeof timer === 'number' ? Math.ceil(Math.max(0, timer - now) / 1000) : 0;
  return (
    <label className='inline-flex items-center gap-1 rounded-full border border-slate-300/60 bg-white/80 px-3 text-xs dark:border-slate-700 dark:bg-slate-800'>
      <MoonStar size={15} className='text-teal-700 dark:text-teal-300' />
      <select
        aria-label='睡眠定时'
        className='cursor-pointer border-0 bg-transparent py-2 pl-1 text-xs font-medium dark:[&>option]:bg-slate-800'
        value={typeof timer === 'number' ? 'counting' : timer}
        onChange={(e) => {
          const next = e.target.value;
          setNow(Date.now());
          change(
            next === 'off' || next === 'episode'
              ? next
              : Date.now() + Number(next) * 60000
          );
        }}
      >
        <option value='off'>{timer === 'off' ? '睡眠定时' : '取消定时'}</option>
        {typeof timer === 'number' && (
          <option value='counting' disabled>
            剩余 {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, '0')}
          </option>
        )}
        {[15, 30, 45, 60].map((n) => (
          <option key={n} value={n}>
            {n} 分钟后暂停
          </option>
        ))}
        <option value='episode'>本集结束暂停</option>
      </select>
    </label>
  );
}
