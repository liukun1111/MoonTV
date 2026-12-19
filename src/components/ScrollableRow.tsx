import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';

export default function ScrollableRow({
  children,
  title,
  actions,
}: {
  children: ReactNode;
  title: string;
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const update = () => {
      setLeft(row.scrollLeft > 1);
      setRight(row.scrollWidth - row.scrollLeft - row.clientWidth > 1);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', update);
    };
  }, [children]);

  function scroll(direction: number) {
    const row = ref.current;
    if (!row) return;
    const first = row.children[0] as HTMLElement;
    const second = row.children[1] as HTMLElement;
    const step = second?.offsetLeft - first?.offsetLeft || row.clientWidth;
    const count = Math.max(1, Math.round(row.clientWidth / step));
    row.scrollBy({
      left: direction * count * step,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  }
  return (
    <section className='shelf' aria-label={title}>
      <div className='shelf-header'>
        <h2>{title}</h2>
        {actions}
        {(left || right) && (
          <div className='shelf-controls'>
            <button
              aria-label={title + '上一组'}
              disabled={!left}
              onClick={() => scroll(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              aria-label={title + '下一组'}
              disabled={!right}
              onClick={() => scroll(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
      <div ref={ref} className='shelf-track scrollbar-hide'>
        {children}
      </div>
    </section>
  );
}
