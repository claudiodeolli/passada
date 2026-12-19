import { useEffect } from 'preact/hooks';
import { notice } from '../appContext';

const VISIBLE_MILLISECONDS = 6000;

export function NoticeBar() {
  const { value: current } = notice;

  useEffect(() => {
    if (!current) return;
    const timeout = setTimeout(() => { notice.value = null; }, VISIBLE_MILLISECONDS);
    return () => clearTimeout(timeout);
  }, [current]);

  const handleAction = () => {
    current?.action?.();
    notice.value = null;
  };

  return (
    <div class="notice-area" role="status">
      {current && (
        <div class="notice">
          <span>{current.message}</span>
          {current.action && <button type="button" onClick={handleAction}>{current.actionLabel}</button>}
        </div>
      )}
    </div>
  );
}
