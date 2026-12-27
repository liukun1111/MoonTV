'use client';

import { ChevronsRight } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

import styles from './GuestLaunch.module.css';

export interface GuestLaunchHandle {
  play: () => Promise<boolean>;
  dismiss: () => void;
}

// 按提供的 1024 × 780 字标描摹，保留原图留白，无需加载外部字体或图片。
function LaunchTitle() {
  return (
    <svg
      className={styles.title}
      viewBox='0 0 1024 780'
      fill='#131313'
      fillRule='evenodd'
      aria-hidden
    >
      <path
        d='M48 533
        C68 508 87 480 96 454 C103 433 111 418 111 404
        V246 C111 239 95 232 76 226 Q70 224 76 221
        C93 216 115 211 127 198 C133 189 139 171 144 154
        Q146 148 149 154 C156 181 164 199 177 208
        Q189 215 211 215 H513 C541 214 551 212 560 200
        C569 188 574 171 578 155 Q580 150 583 155
        C591 185 600 201 615 209 C626 215 637 216 650 221
        Q655 224 650 226 C627 232 598 236 587 279
        H595 L622 257 Q629 251 636 258
        C646 269 664 290 671 304 Q679 322 660 322
        H607 V503 C607 530 590 550 563 567 Q555 571 555 565
        V300 Q555 295 550 295 H489 Q485 295 489 286
        Q492 279 497 279 H574 C564 243 549 232 514 232
        H340 L362 254 Q365 257 362 260 L343 279 H397
        C406 272 418 263 424 263 C432 263 459 280 472 288
        Q477 291 473 297 L464 310 V404
        C464 412 431 424 398 423 V404 H368 Q363 404 363 411
        V504 C363 534 323 569 300 569 V409 Q300 404 294 404
        H260 C241 420 219 427 200 428 V271
        C200 259 232 267 264 279 H320 L301 260
        Q298 257 301 254 L323 232 H211 Q181 232 181 251
        V365 C181 429 145 483 109 504 Q83 520 48 533 Z
        M270 295 Q266 295 266 299 V333 H369
        C378 333 384 341 384 348 Q384 350 381 350 H266
        V385 Q266 389 270 389 H394 Q398 389 398 385 V299
        Q398 295 394 295 Z'
      />
      <path
        d='M262 530 C220 534 150 508 150 487
        C150 470 193 453 212 447 L251 435
        C269 429 260 462 288 465 Q294 466 291 474
        C286 484 233 477 195 501 Q193 503 197 506
        C211 520 233 522 262 529 Z'
      />
      <path
        d='M495 308 H542 V428 C542 451 534 479 515 496
        C487 521 439 532 402 531 V530
        C424 525 461 516 470 502 Q452 490 426 486
        L378 479 Q372 479 372 473 V465
        C392 464 392 457 401 438 C404 429 421 438 462 450
        Q475 454 492 464 C494 459 495 448 495 433 Z
        M620 346 H666 V408 C666 429 642 454 620 460 Z'
      />
      <path
        d='M816 34 Q819 27 822 34
        C833 140 842 179 859 200 Q869 213 896 222
        Q903 225 896 228 C864 237 842 240 829 279 H889
        C903 265 911 257 923 261 Q944 268 973 284
        Q979 288 974 294 L959 314 V471
        C936 475 924 464 904 450 Q895 444 889 430 H830
        L839 453 C847 474 877 480 900 487 Q906 490 900 493
        C870 502 852 519 844 555 C833 607 827 683 821 749
        Q819 754 817 749 C812 675 805 596 793 550
        C787 519 763 501 739 493 Q733 490 739 487
        C762 481 791 471 799 455 Q805 444 810 430 H750
        C745 442 739 447 721 459 Q701 473 682 471 V269
        C682 256 714 265 743 279 H810
        C798 239 778 239 743 229 Q737 227 743 224
        C758 217 777 207 783 197 C800 170 805 133 816 34 Z
        M754 295 Q750 295 750 299 V345
        Q779 334 790 325 Q798 317 807 295 Z
        M832 295 Q843 322 853 328 Q871 340 888 344
        V299 Q888 295 883 295 Z
        M750 364 V408 Q750 412 754 412 H807
        C798 384 781 371 750 364 Z
        M832 412 H884 Q888 412 888 408 V364
        C860 372 845 382 832 412 Z'
      />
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
      <audio ref={sound} src='/guest-launch-opgo.mp3' preload='auto' />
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
