const embeddedSupabaseConfig = {
  supabaseUrl: 'https://uehwlduouapkyxitpuqy.supabase.co',
  supabasePublishableKey: 'sb_publishable_Oq-Tyd2dy6_PukOCi8rqJA_a8JSIT0Z'
};
const tabSessionId = sessionStorage.getItem('vocab-pathfinder-tab-session') || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
sessionStorage.setItem('vocab-pathfinder-tab-session', tabSessionId);
const tabStorageKey = `vocab-pathfinder-auth-${tabSessionId}`;
const lastAccountSessionKey = 'vocab-pathfinder-last-account-session';
if (!localStorage.getItem(tabStorageKey)) {
  const lastSession = localStorage.getItem(lastAccountSessionKey);
  if (lastSession) localStorage.setItem(tabStorageKey, lastSession);
}

window.cloudReady = Promise.resolve().then(() => {
  if (!window.supabase?.createClient) return null;
  const client = window.supabase.createClient(embeddedSupabaseConfig.supabaseUrl, embeddedSupabaseConfig.supabasePublishableKey, { auth: { storageKey: tabStorageKey } });
  client.auth.onAuthStateChange((_event, session) => {
    if (session) localStorage.setItem(lastAccountSessionKey, JSON.stringify(session));
    else localStorage.removeItem(lastAccountSessionKey);
  });
  return client;
});
