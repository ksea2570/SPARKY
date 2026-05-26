const BASE_URL = 'http://127.0.0.1:8000/api';

// ── Token helpers ─────────────────────────────────────────────────────────────

export const saveTokens = (access, refresh) => {
    localStorage.setItem('sparky_access',  access);
    localStorage.setItem('sparky_refresh', refresh);
};

export const getAccessToken  = () => localStorage.getItem('sparky_access');
export const getRefreshToken = () => localStorage.getItem('sparky_refresh');

export const clearTokens = () => {
    localStorage.removeItem('sparky_access');
    localStorage.removeItem('sparky_refresh');
};

// ── Fetch con JWT + refresh automático ───────────────────────────────────────

async function apiFetch(path, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

    if (res.status === 401 && getRefreshToken()) {
        const refreshRes = await fetch(`${BASE_URL}/token/refresh/`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ refresh: getRefreshToken() }),
        });

        if (refreshRes.ok) {
            const { access } = await refreshRes.json();
            localStorage.setItem('sparky_access', access);
            headers['Authorization'] = `Bearer ${access}`;
            res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
        } else {
            clearTokens();
            window.location.href = '/login';
            throw new Error('Sesión expirada. Inicia sesión de nuevo.');
        }
    }

    if (!res.ok) {
        let msg  = `Error ${res.status}`;
        let code = null;
        try {
            const data = await res.json();
            msg  = data.detail || data.email?.[0] || JSON.stringify(data);
            code = data.code || null;
        } catch (_) {}
        const err  = new Error(msg);
        err.code   = code;
        err.status = res.status;
        throw err;
    }

    if (res.status === 204) return null;
    return res.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function apiRegister(payload) {
    const data = await apiFetch('/register/', { method: 'POST', body: JSON.stringify(payload) });
    saveTokens(data.access, data.refresh);
    return data.user;
}

export async function apiLogin(email, password) {
    const data = await apiFetch('/login/', { method: 'POST', body: JSON.stringify({ email, password }) });
    saveTokens(data.access, data.refresh);
    return data.user;
}

export async function apiResetPassword(email, newPassword) {
    return apiFetch('/reset-password/', {
        method: 'POST',
        body:   JSON.stringify({ email, new_password: newPassword }),
    });
}

export function apiLogout() {
    clearTokens();
}

// ── Profile ───────────────────────────────────────────────────────────────────

export async function apiGetProfile() {
    return apiFetch('/profile/');
}

export async function apiUpdateProfile(payload) {
    return apiFetch('/profile/', { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function apiUploadPhoto(file) {
    const token    = getAccessToken();
    const formData = new FormData();
    formData.append('foto', file);
    const res = await fetch(`${BASE_URL}/upload-photo/`, {
        method:  'POST',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        body:    formData,
    });
    if (!res.ok) throw new Error('Error subiendo la foto');
    return res.json();
}

// ── Feed / Likes ──────────────────────────────────────────────────────────────

export async function apiGetUsers(filters = {}) {
    const params = new URLSearchParams();
    if (filters.facultad) params.append('facultad', filters.facultad);
    if (filters.genero)   params.append('genero',   filters.genero);
    if (filters.semestre) params.append('semestre',  filters.semestre);
    if (filters.carrera)  params.append('carrera',   filters.carrera);
    const qs = params.toString();
    return apiFetch(`/users/${qs ? '?' + qs : ''}`);
}

export async function apiLike(userId) {
    return apiFetch(`/like/${userId}/`, { method: 'POST' });
}

export async function apiDislike(userId) {
    return apiFetch(`/dislike/${userId}/`, { method: 'POST' });
}

// ── Matches (legacy) ──────────────────────────────────────────────────────────

export async function apiGetMatches() {
    return apiFetch('/matches/');
}

// ── Monedas ───────────────────────────────────────────────────────────────────

export async function apiGetCoins() {
    return apiFetch('/users/me/coins/');
}

export async function apiRequestCoins(amount, reason = '') {
    return apiFetch('/users/me/request-coins/', { method: 'POST', body: JSON.stringify({ amount, reason }) });
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export async function apiAdminGetRequests(status = 'pending') {
    return apiFetch(`/admin/coin-requests/?status=${status}`);
}
export async function apiAdminReviewRequest(id, action) {
    return apiFetch(`/admin/coin-requests/${id}/review/`, { method: 'POST', body: JSON.stringify({ action }) });
}
export async function apiAdminGiveCoins(userId, amount) {
    return apiFetch('/admin/give-coins/', { method: 'POST', body: JSON.stringify({ user_id: userId, amount }) });
}
export async function apiAdminGetUsers() {
    return apiFetch('/admin/users/');
}

// ── Chats ─────────────────────────────────────────────────────────────────────

export async function apiGetChats() {
    return apiFetch('/chats/');
}

export async function apiGetChatMessages(chatId) {
    return apiFetch(`/chats/${chatId}/messages/`);
}

export async function apiSendChatMessage(chatId, text) {
    return apiFetch(`/chats/${chatId}/messages/`, {
        method: 'POST',
        body:   JSON.stringify({ text }),
    });
}

// Devuelve { chat, charged } o lanza error con err.code = 'INSUFFICIENT_COINS'
export async function apiReportUser(userId, reason, detail = '') {
    return apiFetch(`/report/${userId}/`, {
        method: 'POST',
        body:   JSON.stringify({ reason, detail }),
    });
}

export async function apiStartDirectChat(userId) {
    return apiFetch(`/chats/direct/${userId}/`, { method: 'POST' });
}

export async function apiGetChatLimits(chatId) {
    return apiFetch(`/chats/${chatId}/limits/`);
}
