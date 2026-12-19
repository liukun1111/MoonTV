import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '安全警告 - MoonTV',
  description: '站点安全配置警告',
};

export default function WarningPage() {
  return (
    <div className='min-h-screen flex items-center justify-center p-4'>
      <div className='glass-panel max-w-2xl w-full p-5 sm:p-9'>
        {/* 警告图标 */}
        <div className='flex justify-center mb-4 sm:mb-6'>
          <div className='w-16 h-16 bg-[var(--action)] shadow-[var(--glass-shadow)] rounded-full flex items-center justify-center'>
            <svg
              className='w-8 h-8 text-red-800 dark:text-red-300'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z'
              />
            </svg>
          </div>
        </div>

        {/* 标题 */}
        <div className='text-center mb-6 sm:mb-8'>
          <h1 className='text-2xl font-semibold tracking-tight'>
            安全合规配置警告
          </h1>
        </div>

        {/* 警告内容 */}
        <div className='space-y-4 sm:space-y-6 text-[var(--muted-foreground)]'>
          <div className='bg-red-500/5 p-4 rounded-2xl'>
            <p className='text-base sm:text-lg font-semibold text-red-800 dark:text-red-200 mb-2'>
              ⚠️ 安全风险提示
            </p>
            <p className='text-sm sm:text-base text-red-800 dark:text-red-200'>
              检测到您的站点未配置访问控制，存在潜在的安全风险和法律合规问题。
            </p>
          </div>

          <div className='space-y-3 sm:space-y-4'>
            <h2 className='text-lg sm:text-xl font-semibold text-[var(--foreground)]'>
              主要风险
            </h2>
            <ul className='space-y-2 sm:space-y-3 text-sm sm:text-base text-[var(--muted-foreground)]'>
              <li className='flex items-start'>
                <span className='text-red-500 mr-2 mt-0.5'>•</span>
                <span>未经授权的访问可能导致内容被恶意传播</span>
              </li>
              <li className='flex items-start'>
                <span className='text-red-500 mr-2 mt-0.5'>•</span>
                <span>服务器资源可能被滥用，影响正常服务</span>
              </li>
              <li className='flex items-start'>
                <span className='text-red-500 mr-2 mt-0.5'>•</span>
                <span>可能收到相关权利方的法律通知</span>
              </li>
              <li className='flex items-start'>
                <span className='text-red-500 mr-2 mt-0.5'>•</span>
                <span>服务提供商可能因合规问题终止服务</span>
              </li>
            </ul>
          </div>

          <div className='bg-[var(--film)] rounded-2xl p-3 sm:p-4'>
            <h3 className='text-base sm:text-lg font-semibold text-[var(--foreground)] mb-2'>
              🔒 安全配置建议
            </h3>
            <p className='text-sm sm:text-base text-[var(--muted-foreground)]'>
              请立即配置{' '}
              <code className='bg-[var(--selected)] px-1.5 py-0.5 rounded text-xs sm:text-sm font-mono'>
                PASSWORD
              </code>{' '}
              环境变量以启用访问控制。
            </p>
          </div>
        </div>

        {/* 底部装饰 */}
        <div className='mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-[var(--border)]'>
          <div className='text-center text-xs sm:text-sm text-[var(--muted-foreground)]'>
            <p>为确保系统安全性和合规性，请及时完成安全配置</p>
          </div>
        </div>
      </div>
    </div>
  );
}
