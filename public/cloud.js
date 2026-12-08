const cloudApiBase = window.location.protocol === 'file:' ? 'http://127.0.0.1:3000' : '';
const tabSessionId = sessionStorage.getItem('vocab-pathfinder-tab-session') || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
sessionStorage.setItem('vocab-pathfinder-tab-session', tabSessionId);
const tabStorageKey = `vocab-pathfinder-auth-${tabSessionId}`;
const lastAccountSessionKey = 'vocab-pathfinder-last-account-session';
if (!localStorage.getItem(tabStorageKey)) {
  const lastSession = localStorage.getItem(lastAccountSessionKey);
  if (lastSession) localStorage.setItem(tabStorageKey, lastSession);
}

window.cloudReady = fetch(`${cloudApiBase}/api/config`)
  .then((response) => response.ok ? response.json() : null)
  .then((config) => {
    if (!config?.supabaseUrl || !config?.supabasePublishableKey || !window.supabase?.createClient) return null;
    const client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, { auth: { storageKey: tabStorageKey } });
    client.auth.onAuthStateChange((_event, session) => {
      if (session) localStorage.setItem(lastAccountSessionKey, JSON.stringify(session));
      else localStorage.removeItem(lastAccountSessionKey);
    });
    return client;
  })
  .catch(() => null);
