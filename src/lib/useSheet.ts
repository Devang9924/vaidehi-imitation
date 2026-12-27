import { useCallback, useEffect, useRef, useState } from 'react';
import { useBackToClose } from './useBackToClose';

/** Shared behaviour for slide-up sheets: back button, page lock, Escape key, focus and closing motion. */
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

  const isOnTop = useBackToClose(isOpen, close);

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
      // The order form opens over the product: close only the one on top
      if (e.key === 'Escape' && isOnTop()) closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer.current);
      setIsClosing(false);
      document.documentElement.style.overflow = previousOverflow;
      returnFocusTo?.focus?.({ preventScroll: true });
    };
  }, [isOpen, isOnTop]);

  return { isClosing, close, closeButtonRef };
}
