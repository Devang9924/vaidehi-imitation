import { useCallback, useEffect, useRef, useState } from 'react';
import { isTopScreen, openScreen } from './backStack';

/**
 * While `isOpen`, the back button (or back swipe) calls `onClose` instead of leaving the page.
 * Returns a check for whether this screen is the one on top.
 */
export function useBackToClose(isOpen: boolean, onClose: () => void): () => boolean {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const [close] = useState(() => () => onCloseRef.current());

  useEffect(() => {
    if (!isOpen) return;
    return openScreen(close);
  }, [isOpen, close]);

  return useCallback(() => isTopScreen(close), [close]);
}
