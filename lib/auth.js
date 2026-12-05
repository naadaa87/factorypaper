// 공장백서 — 로그인·세션
// 세션은 무작위 토큰을 쿠키(fp_s)에 두고 D1 sessions 표와 대조합니다. 서명 비밀값이 필요 없습니다.
import { HttpError, nowISO, randomToken } from './db.js';

const COOKIE = 'fp_s';
const DAYS = 30;
const ITER = 100000; // Workers의 PBKDF2 상한

const enc = new TextEncoder();
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => new Uint8Array(s.match(/.{2}/g).map((h) => parseInt(h, 16)));

export async function hashPassword(pw, saltHex) {
  const salt = saltHex ? unhex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256);
  return `pbkdf2$${ITER}$${hex(salt)}$${hex(bits)}`;
}

export async function verifyPassword(pw, stored) {
  if (!stored || !stored.startsWith('pbkdf2$')) return false;
  const [, , salt, want] = stored.split('$');
  const got = (await hashPassword(pw, salt)).split('$')[3];
  if (got.length !== want.length) return false;
  let r = 0;
  for (let i = 0; i < got.length; i++) r |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return r === 0;
}

export function readCookie(request, name = COOKIE) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}

export function sessionCookie(token, maxAge = DAYS * 86400) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export async function createSession(DB, userId, request) {
  const token = randomToken(32);
  const exp = new Date(Date.now() + DAYS * 86400000).toISOString();
  await DB.batch([
    DB.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at, ua) VALUES (?,?,?,?,?)')
      .bind(token, userId, nowISO(), exp, (request.headers.get('user-agent') || '').slice(0, 160)),
    DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(nowISO(), userId),
  ]);
  return token;
}

export async function destroySession(DB, request) {
  const t = readCookie(request);
  if (t) await DB.prepare('DELETE FROM sessions WHERE token = ?').bind(t).run();
}

export async function currentUser(DB, request) {
  const t = readCookie(request);
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const u = await DB.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ?`).bind(t, nowISO()).first();
  if (!u || u.status === 'banned') return null;
  return u;
}

export async function requireUser(DB, request) {
  const u = await currentUser(DB, request);
  if (!u) throw new HttpError(401, '로그인이 필요합니다.');
  if (u.status === 'muted') throw new HttpError(403, '활동이 제한된 계정입니다. 운영자에게 문의해 주세요.');
  return u;
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// 관리자: 운영자 권한(role=admin) 회원이거나, 헤더 x-admin-key 가 ADMIN_KEY 와 같을 때
export async function requireAdmin(DB, request, env) {
  const key = request.headers.get('x-admin-key') || '';
  if (env.ADMIN_KEY && key && safeEqual(key, env.ADMIN_KEY)) return { id: 0, nickname: '운영자', role: 'admin' };
  const u = await currentUser(DB, request);
  if (u && u.role === 'admin') return u;
  throw new HttpError(401, '관리자 인증이 필요합니다.');
}

export const publicUser = (u) => u && ({
  id: u.id, nickname: u.nickname, member_type: u.member_type, company: u.company, region: u.region,
  industry: u.industry, bio: u.bio, role: u.role, points: u.points, level: u.level,
  streak: u.streak, last_attend: u.last_attend, posts: u.posts, comments: u.comments, accepted: u.accepted,
  provider: u.provider, email: u.email, marketing: u.marketing, created_at: u.created_at,
});

export const NICK_RE = /^[가-힣a-zA-Z0-9_.\-]{2,16}$/;
export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
