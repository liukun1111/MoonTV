'use client';

import { ChevronsRight } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

import styles from './GuestLaunch.module.css';

export interface GuestLaunchHandle {
  play: () => Promise<boolean>;
  dismiss: () => void;
}

// 原创字形和月牙标记，手机无需加载额外的中文字体。
function LaunchTitle() {
  return (
    <svg
      className={styles.title}
      viewBox='120 34 307 251'
      fill='currentColor'
      aria-hidden
    >
      <g>
        <path d='M157 89Q239 53 331 78Q247 41 157 89ZM335 41A25 25 0 1 0 366 75A23 23 0 0 1 335 41Z' />
        <path d='M362 32Q364 49 378 51Q364 53 362 70Q360 53 346 51Q360 49 362 32ZM164 220 170 228 164 236 158 228Z' />
        <g transform='translate(147 96) skewX(-8)'>
          <path d='M7 6 28 13 97 8 109 0 126 16 28 23Q30 88 -4 121Q14 76 7 6Z' />
          <path
            fillRule='evenodd'
            d='M66 16 89 21 71 35 97 33 105 25 121 36 115 42 114 79 97 83 97 75 50 78 49 82 33 85 34 29 51 36 60 36ZM51 43 51 53 98 50 98 40ZM51 60 51 70 98 67 98 57Z'
          />
          <path d='M66 74 84 74 83 109Q82 124 61 126Q61 117 44 111L65 111ZM43 84 61 92Q40 115 13 120Q33 103 43 84ZM90 85Q132 92 122 111Q115 119 109 108Q103 96 90 85Z' />
        </g>
        <g transform='translate(284 89) skewX(-8)'>
          <path d='M12 3Q47 5 36 25Q29 32 24 22L12 3ZM-2 36 35 31 44 23 57 36 48 42 30 64Q60 66 48 84Q43 89 38 78L32 70 31 124 13 130 16 78 -9 92Q17 65 30 40L3 46Z' />
          <path
            fillRule='evenodd'
            d='M53 25 69 32 112 28 120 20 135 32 129 38 128 91 111 95 111 86 70 89 70 95 53 100ZM70 40 70 56 112 53 112 36ZM70 64 70 81 112 78 112 61Z'
          />
          <path d='M80 0 105 5 99 12 98 126 80 132 82 61Z' />
        </g>
        <path d='M124 253 201 249 211 253 201 257ZM338 253 348 249 421 253 348 257Z' />
      </g>
      <g transform='translate(218 228) scale(.277) skewX(-9)'>
        <path d='M70 0 126 10 109 29 63 18ZM14 31 151 22 145 43 40 51 40 86Q37 135 -6 159Q15 117 14 77Z' />
        <path d='M118 38 146 33 136 87 31 93 31 75 112 69ZM51 56 101 54 45 64Z' />
        <path
          fillRule='evenodd'
          d='M45 103 157 91 146 155 116 161 118 151 71 155 70 161 42 166ZM72 119 71 136 120 132 123 114Z'
        />

        <path d='M193 21 258 11 253 32 186 42ZM176 55 262 43 259 65 228 69 191 124 219 113 213 90 236 99 248 137 225 147 222 133 166 158 158 134 171 126 198 74 170 78Z' />
        <path d='M265 42 347 30 334 120Q329 161 286 163L272 137 298 138Q306 138 308 123L317 56 259 64Z' />
        <path d='M282 5 313 -2Q300 133 227 166Q272 110 282 5Z' />
        <path d='M382 17 420 6 381 112 363 118ZM354 133 384 125 375 155 344 162Z' />
      </g>
    </svg>
  );
}

export default forwardRef<GuestLaunchHandle>(function GuestLaunch(_, ref) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sound = useRef<HTMLAudioElement>(null);
  const finish = useRef<(completed: boolean) => void>();

  function skip() {
    finish.current?.(false);
  }

  useEffect(() => skip, []);
  useImperativeHandle(ref, () => ({
    async play() {
      const screen = dialog.current;
      if (
        !screen?.showModal ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return false;
      delete screen.dataset.done;
      screen.showModal();
      // 在用户点击时播放。静音、资源加载失败都不会阻塞登录。
      const clip = sound.current;
      if (clip) {
        if (clip.currentTime) clip.currentTime = 0;
        clip.play().catch(() => undefined);
      }
      // 前 90% 在登录页播放，最后 700ms 在目标页揭开白幕，避免闪回登录表单。
      return new Promise<boolean>((resolve) => {
        const timer = window.setTimeout(() => finish.current?.(true), 6300);
        finish.current = (completed) => {
          finish.current = undefined;
          window.clearTimeout(timer);
          clip?.pause();
          screen.dataset.done = 'true';
          resolve(completed);
        };
      });
    },
    dismiss() {
      skip();
      dialog.current?.close?.();
    },
  }));

  return (
    <dialog
      ref={dialog}
      className={styles.screen}
      aria-label='原神，启动！'
      onCancel={(event) => {
        event.preventDefault();
        skip();
      }}
      onClick={skip}
    >
      <audio ref={sound} src='/guest-launch.mp3' preload='auto' />
      <LaunchTitle />
      <div className={styles.notice}>
        <p>拒绝剧透，警惕熬夜。说好只看一集，就只看一集。</p>
        <p>访客模式下，观看记录仅保存在此浏览器。</p>
      </div>
      <p className={styles.waiting} role='status'>
        正在进入访客模式…
      </p>
      <button className={styles.skip} type='button'>
        跳过 <ChevronsRight size={17} aria-hidden />
      </button>
    </dialog>
  );
});
