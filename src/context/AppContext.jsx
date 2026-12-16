import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { store } from '../lib/store';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { VAULT_IDLE_MS } from '../lib/constants';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null); // { email }
  const [abds, setAbds] = useState([]);
  const [abdId, setAbdId] = useState(null);
  const [loadingAbds, setLoadingAbds] = useState(true);
  const [vaultPin, setVaultPin] = useState(null); // YALNIZCA RAM'de — asla persist edilmez
  const [locked, setLocked] = useState(false);
  const [view, setView] = useState('dashboard'); // aktif modül
  const idleTimer = useRef(null);

  const refreshAbds = useCallback(async () => {
    setLoadingAbds(true);
    try {
      const rows = await store.list('abds', { orderBy: 'ad', ascending: true });
      setAbds(rows);
      setAbdId((cur) => {
        if (cur && rows.some((r) => r.id === cur)) return cur;
        return rows[0]?.id || null;
      });
    } catch (e) {
      console.error('ABD listesi alınamadı:', e);
    } finally {
      setLoadingAbds(false);
    }
  }, []);

  useEffect(() => {
    refreshAbds();
  }, [refreshAbds]);

  // Supabase oturumunu dinle (OTP girişi sonrası)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) setUser({ email: data.session.user.email });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? { email: session.user.email } : null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // 15 dakika hareketsizlikte kasayı kilitle
  const resetIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (vaultPin && !locked) {
      idleTimer.current = setTimeout(() => setLocked(true), VAULT_IDLE_MS);
    }
  }, [vaultPin, locked]);

  useEffect(() => {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    const handler = () => resetIdle();
    events.forEach((e) => window.addEventListener(e, handler));
    resetIdle();
    return () => {
      events.forEach((e) => window.removeEventListener(e, handler));
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [resetIdle]);

  const setPin = useCallback((pin) => setVaultPin(pin || null), []);
  const unlock = useCallback((pin) => {
    setVaultPin(pin);
    setLocked(false);
  }, []);
  const lockNow = useCallback(() => setLocked(true), []);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut().catch(() => {});
    setUser(null);
    setVaultPin(null);
    setLocked(false);
  }, []);

  const selectedAbd = useMemo(() => abds.find((a) => a.id === abdId) || null, [abds, abdId]);

  const value = {
    user,
    setUser,
    abds,
    abdId,
    setAbdId,
    selectedAbd,
    refreshAbds,
    loadingAbds,
    vaultPin,
    setPin,
    unlock,
    locked,
    lockNow,
    logout,
    view,
    setView,
    store,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
