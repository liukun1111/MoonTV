import { ArrowLeft } from 'lucide-react';

export function BackButton() {
  return (
    <button
      onClick={() => window.history.back()}
      className='glass-icon'
      aria-label='返回'
    >
      <ArrowLeft className='w-full h-full' />
    </button>
  );
}
