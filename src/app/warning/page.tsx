import { RefreshCw, ShieldAlert } from 'lucide-react';
import { Metadata } from 'next';
import Link from 'next/link';

import Brand from '@/components/Brand';
import { ThemeToggle } from '@/components/ThemeToggle';

export const metadata: Metadata = {
  title: '访问设置 - MoonTV',
  description: '站点访问控制尚未配置',
};

export default function WarningPage() {
  return (
    <main className='access-page'>
      <header className='wrap access-header'>
        <Brand name={process.env.SITE_NAME || 'MoonTV'} />
        <ThemeToggle />
      </header>
      <div className='wrap access-content'>
        <div className='glass-float access-panel setup-panel'>
          <ShieldAlert size={30} />
          <h1>请先设置访问密码</h1>
          <p>
            站点尚未启用访问控制，暂时无法进入。设置密码可以减少未经授权的访问和服务器资源滥用。
          </p>
          <p>
            如果你是站长，请在部署环境中配置 <code>PASSWORD</code>
            ，然后重启服务或重新部署。访客请联系站长。
          </p>
          <Link href='/' prefetch={false} className='primary-action'>
            <RefreshCw size={16} />
            重新检查
          </Link>
        </div>
      </div>
    </main>
  );
}
