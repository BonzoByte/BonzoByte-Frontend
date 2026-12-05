// One server-owned policy. No local storage, URL flag, account or membership override.
let openUntil = 0;
const refreshMs = 60_000;
export const betaMatchWindowOpen = () => Date.now() < openUntil;

export async function watchPublicMatchAccess(): Promise<void> {
  if (typeof window === 'undefined') return;
  let busy = false, previous = false;
  const refresh = async (initial = false) => {
    if (busy) return;
    busy = true;
    let open = false;
    try {
      const r = await fetch('/api/match-access', {credentials:'omit', cache:'no-store', redirect:'error',
        signal: AbortSignal.timeout(3000)});
      if (r.ok) {
        const p = await r.json();
        open = p?.schema === 'bonzobyte.match-access.v1' && p?.mode === 'public-beta';
      }
    } catch { /* Missing or unavailable: ordinary match rules. */ }
    openUntil = open ? Date.now() + refreshMs + 5000 : 0;
    busy = false;
    // Drop in-memory details and reclassify already loaded rows on a real transition.
    if (!initial && open !== previous) window.location.reload();
    previous = open;
  };
  await refresh(true);
  const visible = () => { if (!document.hidden) void refresh(); };
  document.addEventListener('visibilitychange', visible);
  window.setInterval(visible, refreshMs);
}
