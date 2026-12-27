/* eslint-disable @typescript-eslint/no-explicit-any */

'use client';

import { ArrowRight, Eye, EyeOff, MonitorSmartphone } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { canVisitAsGuest } from '@/lib/guest';
import { CURRENT_VERSION, PROJECT_URL } from '@/lib/version';

import Brand from '@/components/Brand';
import GuestLaunch, { GuestLaunchHandle } from '@/components/GuestLaunch';
import ParticleLoader from '@/components/ParticleLoader';
import { useSite } from '@/components/SiteProvider';
import { ThemeToggle } from '@/components/ThemeToggle';

type Settings = {
  StorageType: string;
  AllowGuest: boolean;
  AllowRegister: boolean;
  RequireEmail: boolean;
};
const inputClass = 'glass-field mt-2';

function LoginPageClient() {
  const search = useSearchParams();
  const launch = useRef<GuestLaunchHandle>(null);
  const { siteName } = useSite();
  const [settings, setSettings] = useState<Settings>();
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sentTo, setSentTo] = useState('');
  const [visible, setVisible] = useState(false);
  const cloud = settings && settings.StorageType !== 'localstorage';
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/server-config', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data: Settings = await res.json();
        setSettings(data);
        setRegister(data.AllowRegister && search.get('mode') === 'register');
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('站点配置加载失败，请刷新重试');
      });
    return () => controller.abort();
  }, [search]);

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(e: React.MouseEvent<HTMLButtonElement>) {
    const email = e.currentTarget.form?.elements.namedItem('email');
    if (
      !(email instanceof HTMLInputElement) ||
      !email.reportValidity() ||
      sending ||
      cooldown
    )
      return;
    const address = email.value;
    setSending(true);
    setError('');
    setSentTo('');
    try {
      const res = await fetch('/api/register/code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: address }),
      });
      if (!res.ok) {
        setError((await res.json()).error || '验证码发送失败');
        return;
      }
      setSentTo(address);
      setCooldown(60);
    } catch {
      setError('验证码发送失败，请稍后重试');
    } finally {
      setSending(false);
    }
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings || busy || sending) return;
    const data = new FormData(e.currentTarget);
    const username = data.get('username');
    const password = data.get('password');
    if (register && password !== data.get('confirm')) {
      setError('两次输入的密码不一致');
      return;
    }
    signIn({
      username,
      password,
      ...(register && settings.RequireEmail
        ? { email: data.get('email'), code: data.get('code') }
        : {}),
    });
  }

  async function signIn(body: Record<string, unknown>) {
    if (!settings || busy || sending) return;
    const guest = body.mode === 'guest';
    setBusy(true);
    setError('');
    // 动画与登录并行。网络失败时立即回到表单，跳过动画仍需等登录成功。
    const intro = guest
      ? launch.current?.play().catch(() => launch.current?.dismiss())
      : undefined;
    const controller = new AbortController();
    const timer = guest
      ? window.setTimeout(() => controller.abort(), 12000)
      : undefined;
    try {
      const res = await fetch(
        register && !guest ? '/api/register' : '/api/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        }
      );
      if (!res.ok) {
        launch.current?.dismiss();
        setError((await res.json()).error || '请求失败，请重试');
        return;
      }
      const completed = await intro;
      const target = new URL(
        search.get('redirect') || '/',
        window.location.origin
      );
      if (completed) {
        try {
          sessionStorage.setItem('moontv:guest:arrival', String(Date.now()));
        } catch {
          // 禁用会话存储时仍正常进入。
        }
      }
      window.location.replace(
        target.origin === window.location.origin &&
          target.protocol === window.location.protocol &&
          (!guest || canVisitAsGuest(target.pathname))
          ? target.href
          : '/'
      );
    } catch {
      launch.current?.dismiss();
      setError(
        controller.signal.aborted ? '连接超时，请重试' : '连接失败，请稍后重试'
      );
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }
  return (
    <main className='access-page'>
      <header className='wrap access-header'>
        <Brand name={siteName} />
        <ThemeToggle />
      </header>
      <div className='wrap access-content'>
        <div className='glass-float access-panel'>
          <h1 className='text-3xl font-semibold tracking-tight'>
            {register ? '创建账号' : '欢迎回来'}
          </h1>
          <p className='mt-3 mb-7 text-sm text-[var(--muted-foreground)]'>
            {!settings
              ? '正在读取站点设置…'
              : register
              ? '使用新账号保存你的私人片单。'
              : cloud
              ? '登录后即可同步你的片单与进度。'
              : '请输入站点访问密码。'}
          </p>
          <form
            onSubmit={submit}
            className='space-y-5 text-sm font-medium'
            key={String(register)}
          >
            {cloud && (
              <label className='block'>
                用户名
                <input
                  name='username'
                  className={inputClass}
                  required
                  autoComplete='username'
                  maxLength={register ? 32 : undefined}
                  placeholder={
                    register
                      ? '2–32 位文字、数字、下划线或短横线'
                      : '输入用户名'
                  }
                />
              </label>
            )}
            <div className='relative'>
              <label className='block'>
                密码
                <input
                  className={inputClass + ' !pr-12'}
                  name='password'
                  type={visible ? 'text' : 'password'}
                  required
                  minLength={register ? 8 : undefined}
                  maxLength={register ? 128 : undefined}
                  placeholder={register ? '至少 8 位' : '输入密码'}
                  autoComplete={register ? 'new-password' : 'current-password'}
                />
              </label>
              <button
                type='button'
                className='absolute bottom-0 right-0 flex h-12 w-12 items-center justify-center text-[var(--muted-foreground)]'
                aria-label={visible ? '隐藏密码' : '显示密码'}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {register && (
              <label className='block'>
                确认密码
                <input
                  className={inputClass}
                  name='confirm'
                  type='password'
                  required
                  autoComplete='new-password'
                  placeholder='再输入一次密码'
                />
              </label>
            )}
            {register && settings?.RequireEmail && (
              <>
                <label className='block'>
                  邮箱
                  <input
                    type='email'
                    name='email'
                    required
                    autoComplete='email'
                    className={inputClass}
                    maxLength={254}
                    placeholder='接收验证码的邮箱'
                    readOnly={sending}
                    onChange={() => setSentTo('')}
                  />
                </label>
                <div>
                  <label htmlFor='signup-code'>邮箱验证码</label>
                  <div className='flex items-stretch gap-2 mt-2'>
                    <input
                      id='signup-code'
                      name='code'
                      autoComplete='one-time-code'
                      inputMode='numeric'
                      pattern='[0-9]{6}'
                      maxLength={6}
                      className={inputClass + ' min-w-0 !mt-0'}
                      required
                      placeholder='6 位数字'
                    />
                    <button
                      type='button'
                      onClick={sendCode}
                      disabled={busy || sending || cooldown > 0}
                      className='glass-button'
                    >
                      {sending
                        ? '发送中…'
                        : cooldown
                        ? cooldown + ' 秒后重发'
                        : '获取验证码'}
                    </button>
                  </div>
                  {sentTo && (
                    <p
                      role='status'
                      className='mt-2 break-all text-xs text-[var(--muted-foreground)]'
                    >
                      已发送至 {sentTo}，10 分钟内有效。
                    </p>
                  )}
                </div>
              </>
            )}
            {error && (
              <p role='alert' className='text-rose-900 dark:text-rose-300'>
                {error}
              </p>
            )}
            <button
              disabled={busy || sending || !settings}
              className='primary-action w-full'
            >
              {busy ? '请稍候…' : register ? '注册并登录' : '登录'}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
          {!register && settings?.AllowGuest && (
            <div className='guest-entry'>
              <GuestLaunch ref={launch} />
              <button
                type='button'
                className='glass-button w-full'
                aria-describedby='guest-note'
                disabled={busy || sending}
                onClick={() => signIn({ mode: 'guest' })}
              >
                <MonitorSmartphone size={18} aria-hidden />
                以访客身份进入
              </button>
              <p id='guest-note'>
                收藏、进度和搜索记录仅保存在此浏览器，不会同步到账号。
              </p>
            </div>
          )}
          {cloud && settings?.AllowRegister && (
            <button
              disabled={busy || sending}
              className='mt-5 w-full text-center text-sm font-semibold text-[var(--primary)] hover:underline'
              onClick={() => {
                setRegister(!register);
                setSentTo('');
                setError('');
                setVisible(false);
              }}
            >
              {register ? '已有账号？返回登录' : '没有账号？立即注册'}
            </button>
          )}
        </div>
      </div>
      <footer className='wrap access-footer'>
        <span>
          {cloud
            ? '登录账号可同步收藏与观看记录'
            : '收藏与观看记录保存在当前浏览器'}
        </span>
        <a href={PROJECT_URL} target='_blank' rel='noopener noreferrer'>
          v{CURRENT_VERSION}
        </a>
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className='loading-stage'>
          <ParticleLoader label='正在读取站点设置' />
        </div>
      }
    >
      <LoginPageClient />
    </Suspense>
  );
}
