/* eslint-disable @typescript-eslint/no-explicit-any */

'use client';

import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Eye,
  EyeOff,
  MoonStar,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { checkForUpdates, CURRENT_VERSION, UpdateStatus } from '@/lib/version';

import { useSite } from '@/components/SiteProvider';
import { ThemeToggle } from '@/components/ThemeToggle';

// 版本显示组件
function VersionDisplay() {
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUpdate = async () => {
      try {
        const status = await checkForUpdates();
        setUpdateStatus(status);
      } catch (_) {
        // do nothing
      } finally {
        setIsChecking(false);
      }
    };

    checkUpdate();
  }, []);

  return (
    <button
      onClick={() =>
        window.open('https://github.com/senshinya/MoonTV', '_blank')
      }
      className='absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 transition-colors cursor-pointer'
    >
      <span className='font-mono'>v{CURRENT_VERSION}</span>
      {!isChecking && updateStatus !== UpdateStatus.FETCH_FAILED && (
        <div
          className={`flex items-center gap-1.5 ${
            updateStatus === UpdateStatus.HAS_UPDATE
              ? 'text-yellow-600 dark:text-yellow-400'
              : updateStatus === UpdateStatus.NO_UPDATE
              ? 'text-green-600 dark:text-green-400'
              : ''
          }`}
        >
          {updateStatus === UpdateStatus.HAS_UPDATE && (
            <>
              <AlertCircle className='w-3.5 h-3.5' />
              <span className='font-semibold text-xs'>有新版本</span>
            </>
          )}
          {updateStatus === UpdateStatus.NO_UPDATE && (
            <>
              <CheckCircle className='w-3.5 h-3.5' />
              <span className='font-semibold text-xs'>已是最新</span>
            </>
          )}
        </div>
      )}
    </button>
  );
}

type Settings = {
  StorageType: string;
  AllowRegister: boolean;
  RequireEmail: boolean;
};
const inputClass =
  'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-normal dark:bg-slate-800 dark:border-slate-700';

function LoginPageClient() {
  const search = useSearchParams();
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

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!settings || busy || sending) return;
    const data = new FormData(e.currentTarget);
    const username = data.get('username');
    const password = data.get('password');
    if (register && password !== data.get('confirm')) {
      setError('两次输入的密码不一致');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(register ? '/api/register' : '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          ...(register && settings.RequireEmail
            ? { email: data.get('email'), code: data.get('code') }
            : {}),
        }),
      });
      if (!res.ok) {
        setError((await res.json()).error || '请求失败，请重试');
        return;
      }
      const target = new URL(
        search.get('redirect') || '/',
        window.location.origin
      );
      window.location.replace(
        target.origin === window.location.origin &&
          target.protocol === window.location.protocol
          ? target.href
          : '/'
      );
    } catch {
      setError('连接失败，请稍后重试');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className='relative flex min-h-screen items-center justify-center px-4 py-16'>
      <div className='absolute top-3 right-4'>
        <ThemeToggle />
      </div>
      <div className='grid w-full max-w-[940px] overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-900/10 dark:bg-slate-900 md:grid-cols-2'>
        <div
          className='relative flex min-h-[155px] flex-col justify-between bg-[#092633] p-7 text-white md:min-h-[550px] md:p-10'
          style={{
            backgroundImage:
              "linear-gradient(0deg,#061e2f 0%,transparent 48%), url('/moon-bay.svg')",
            backgroundSize: 'cover',
            backgroundPosition: '82% center',
          }}
        >
          <div className='flex items-center gap-2 text-xl font-semibold tracking-tight'>
            <MoonStar className='text-teal-200' />
            {siteName}
          </div>
          <div className='hidden md:block'>
            <p className='mb-3 text-3xl font-bold'>
              {cloud ? '换个屏幕，接着看。' : '今晚，看点什么？'}
            </p>
            <p className='text-sm text-teal-50'>
              {cloud
                ? '收藏和观看进度，随账号同步到每台设备。'
                : '收藏和观看记录保存在当前浏览器。'}
            </p>
          </div>
        </div>
        <div className='flex flex-col justify-center p-7 sm:p-12'>
          <h1 className='text-3xl font-bold'>
            {register ? '创建账号' : '欢迎回来'}
          </h1>
          <p className='mt-3 mb-7 text-sm text-slate-500 dark:text-slate-400'>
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
                  className={inputClass + ' pr-12'}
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
                className='absolute right-3 bottom-4 text-slate-500'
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
                      className='shrink-0 rounded-xl px-3 font-semibold text-teal-800 bg-teal-50 disabled:opacity-60'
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
                      className='mt-2 break-all text-xs text-slate-500'
                    >
                      已发送至 {sentTo}，10 分钟内有效。
                    </p>
                  )}
                </div>
              </>
            )}
            {error && (
              <p role='alert' className='text-rose-600 dark:text-rose-300'>
                {error}
              </p>
            )}
            <button
              disabled={busy || sending || !settings}
              className='flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3.5 font-semibold text-white hover:bg-teal-800 disabled:opacity-60'
            >
              {busy ? '请稍候…' : register ? '注册并登录' : '登录'}
              <ArrowRight size={17} />
            </button>
          </form>
          {cloud && settings?.AllowRegister && (
            <button
              disabled={busy || sending}
              className='mt-6 text-sm font-semibold text-teal-700 dark:text-teal-300'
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
      <VersionDisplay />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginPageClient />
    </Suspense>
  );
}
