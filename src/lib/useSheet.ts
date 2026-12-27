import { useCallback, useEffect, useRef, useState } from 'react';

/** Shared behaviour for slide-up sheets: page lock, Escape key, focus and closing motion. */
export function useSheet(isOpen: boolean, onClose: () => void) {
  const [isClosing, setIsClosing] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    setIsClosing(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 230);
  }, [onClose]);

  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);

  useEffect(() => {
    if (!isOpen) return;
    const returnFocusTo = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    closeButtonRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer.current);
      setIsClosing(false);
      document.documentElement.style.overflow = previousOverflow;
      returnFocusTo?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  return { isClosing, close, closeButtonRef };
}
