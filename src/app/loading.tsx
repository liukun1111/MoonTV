import ParticleLoader from '@/components/ParticleLoader';

export default function Loading() {
  return (
    <div className='loading-stage'>
      <ParticleLoader label='正在加载' />
    </div>
  );
}
