const API_BASE = import.meta.env.VITE_API_URL || '';

function getHeaders(withAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  const profileId = localStorage.getItem('profileId');
  if (withAuth && token) headers['Authorization'] = `Bearer ${token}`;
  if (profileId) headers['X-Profile-Id'] = profileId;
  return headers;
}

async function handleRes(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed: ${res.status}`);
  return data;
}

export const api = {
  async login(email, password) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: getHeaders(false),
      body: JSON.stringify({ email, password }),
    });
    return handleRes(res);
  },

  async register(body) {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: getHeaders(false),
      body: JSON.stringify(body),
    });
    return handleRes(res);
  },

  async getProfiles() {
    const res = await fetch(`${API_BASE}/api/profiles`, { headers: getHeaders() });
    return handleRes(res);
  },

  async selectProfile(profileId) {
    const res = await fetch(`${API_BASE}/api/profiles/${profileId}/select`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleRes(res);
  },

  async getHome() {
    const res = await fetch(`${API_BASE}/api/content/home`, { headers: getHeaders() });
    const data = await handleRes(res);
    return data.sections || [];
  },

  async getMovies(params = {}) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/api/content/movies${q ? '?' + q : ''}`);
    const data = await handleRes(res);
    return data.movies || [];
  },

  async getShows(params = {}) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/api/content/shows${q ? '?' + q : ''}`);
    const data = await handleRes(res);
    return data.shows || [];
  },

  async getSports(params = {}) {
    const q = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/api/content/sports${q ? '?' + q : ''}`);
    const data = await handleRes(res);
    return data.sports || [];
  },

  async getContent(id) {
    const res = await fetch(`${API_BASE}/api/content/${id}`);
    const data = await handleRes(res);
    return data.content;
  },

  async getSeasons(contentId) {
    const res = await fetch(`${API_BASE}/api/content/${contentId}/seasons`);
    const data = await handleRes(res);
    return data.seasons || [];
  },

  async getEpisodes(seasonId) {
    const res = await fetch(`${API_BASE}/api/content/season/${seasonId}/episodes`);
    const data = await handleRes(res);
    return data.episodes || [];
  },

  async getWatchlist() {
    const res = await fetch(`${API_BASE}/api/watchlist`, { headers: getHeaders() });
    const data = await handleRes(res);
    return data.watchlist || [];
  },

  async addToWatchlist(contentId, contentType) {
    const res = await fetch(`${API_BASE}/api/watchlist/add`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ contentId, contentType }),
    });
    return handleRes(res);
  },

  async removeFromWatchlist(contentId) {
    const res = await fetch(`${API_BASE}/api/watchlist/${contentId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleRes(res);
  },

  async search(q, type = 'all') {
    const res = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(q)}&type=${type}`);
    const data = await handleRes(res);
    return data.results || { movies: [], shows: [], sports: [], channels: [] };
  },

  async getTrending() {
    const res = await fetch(`${API_BASE}/api/search/trending`);
    const data = await handleRes(res);
    return data.trending || [];
  },

  async getSubscriptionPlans() {
    const res = await fetch(`${API_BASE}/api/subscription/plans`, { headers: getHeaders(false) });
    const data = await handleRes(res);
    return data.plans || [];
  },

  async getMySubscription() {
    const res = await fetch(`${API_BASE}/api/subscription/me`, { headers: getHeaders(true) });
    return handleRes(res);
  },

  async upgradeSubscription(planId) {
    const res = await fetch(`${API_BASE}/api/subscription/upgrade`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ planId }),
    });
    return handleRes(res);
  },

  async cancelSubscription() {
    const res = await fetch(`${API_BASE}/api/subscription/cancel`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    return handleRes(res);
  },

  async getSubscriptionPayments() {
    const res = await fetch(`${API_BASE}/api/subscription/payments`, { headers: getHeaders(true) });
    return handleRes(res);
  },
};
