const LAST_ACTIVE_KEY = 'vaidehi_admin_last_active';
const IDLE_LIMIT_MS = 8 * 60 * 60 * 1000;

const readLastActive = (): number => {
  try {
    return Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0;
  } catch {
    return 0;
  }
};

/** Sign the owner out after 8 hours without use, in case a phone or computer is lost or shared. */
export function startIdleSignOut(signOut: () => void): () => void {
  let lastSaved = 0;
  const touch = () => {
    if (Date.now() - lastSaved < 60_000) return;
    lastSaved = Date.now();
    try {
      localStorage.setItem(LAST_ACTIVE_KEY, String(lastSaved));
    } catch {
      // Storage blocked: the login still ends when the database session does
    }
  };
  const check = () => {
    const last = readLastActive();
    if (last && Date.now() - last > IDLE_LIMIT_MS) {
      localStorage.removeItem(LAST_ACTIVE_KEY);
      signOut();
      return true;
    }
    return false;
  };

  if (!check()) touch();
  const onVisible = () => document.visibilityState === 'visible' && check();
  const timer = window.setInterval(check, 60_000);
  window.addEventListener('pointerdown', touch);
  window.addEventListener('keydown', touch);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('pointerdown', touch);
    window.removeEventListener('keydown', touch);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
