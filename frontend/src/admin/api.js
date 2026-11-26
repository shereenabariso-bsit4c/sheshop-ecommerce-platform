const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export function getApiBase() { return API_BASE; }

export async function apiRequest(path, { method = 'GET', token, body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Cannot reach the NestJS API. Verify localhost:3000 and CORS.');
  }
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json().catch(() => null) : await response.text().catch(() => null);
  if (!response.ok) {
    const detail = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    const error = new Error(detail || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

// Claims are used only to locate the account. NestJS must VERIFY the JWT and role.
export function jwtClaims(token) {
  try {
    const segment = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(segment.padEnd(Math.ceil(segment.length / 4) * 4, '=')));
  } catch { return null; }
}

export const peso = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value || 0));
export const when = value => value ? new Date(value).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
export const getCategoryId = p => p.category?.id ?? p.categoryId ?? null;
export const categoryName = (p, categories) => p.category?.name || categories.find(c => Number(c.id) === Number(p.categoryId))?.name || 'Uncategorized';
export const prettyStatus = value => String(value || 'pending').replace(/^./, x => x.toUpperCase());
