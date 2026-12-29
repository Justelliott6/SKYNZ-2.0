import { create } from 'zustand';

import { API } from '../api';

function loadSession() {
  try { return localStorage.getItem('skynz_token') || null; }
  catch { return null; }
}
function persist(token) {
  try {
    if (token) localStorage.setItem('skynz_token', token);
    else localStorage.removeItem('skynz_token');
  } catch { /* An in-memory session still works in private browsing. */ }
}

const saved = loadSession();
const useAuthStore = create((set, get) => ({
  token: saved,
  restoring: Boolean(saved),
  user: null,
  isLoading: false,
  error: null,

  restore: async () => {
    const {token, restoring} = get();
    if (!token || !restoring) return;
    try {
      const response = await fetch(`${API}/api/creator/profile`, {
        headers: {Authorization: `Bearer ${token}`}
      });
      if (get().token !== token) return;
      if ([401,403,404].includes(response.status)) {
        get().logout();
        return;
      }
      if (!response.ok) throw new Error('Unavailable');
      const user = await response.json();
      if (get().token === token) set({user, restoring:false});
    } catch {
      if (get().token === token) set({restoring:false, error:'Could not restore profile.'});
    }
  },

  setUser: (user) => set({ user }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  logout: () => {
    persist(null);
    set({ token: null, user: null, restoring: false });
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) throw new Error('Login failed');

      const data = await response.json();
      set({ token: data.token, user: data.creator, isLoading: false, restoring: false });
      persist(data.token);
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  register: async (email, password, name, handle) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, handle })
      });

      if (!response.ok) throw new Error('Registration failed');

      const data = await response.json();
      set({ token: data.token, user: data.creator, isLoading: false, restoring: false });
      persist(data.token);
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}));

export default useAuthStore;
