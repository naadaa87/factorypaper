// 공장백서 — D1 공통 모듈 (Cloudflare Pages Functions)
// 바인딩: DB (D1) · 비밀값: ADMIN_KEY · 선택: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / KAKAO_REST_API_KEY / KAKAO_CLIENT_SECRET
// 테이블은 첫 요청 때 자동으로 만들어집니다.

const SCHEMA = [
  // 회원
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT, pw TEXT, provider TEXT NOT NULL DEFAULT 'email', provider_id TEXT,
    nickname TEXT NOT NULL, member_type TEXT, company TEXT, region TEXT, industry TEXT, bio TEXT,
    role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'active',
    points INTEGER NOT NULL DEFAULT 0, level INTEGER NOT NULL DEFAULT 1,
    streak INTEGER NOT NULL DEFAULT 0, last_attend TEXT,
    posts INTEGER NOT NULL DEFAULT 0, comments INTEGER NOT NULL DEFAULT 0, accepted INTEGER NOT NULL DEFAULT 0, quiz INTEGER NOT NULL DEFAULT 0,
    marketing INTEGER NOT NULL DEFAULT 0, lang TEXT DEFAULT 'ko',
    created_at TEXT NOT NULL, last_login TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email ON users (email) WHERE email IS NOT NULL AND provider = 'email'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ux_users_provider ON users (provider, provider_id) WHERE provider_id IS NOT NULL`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ux_users_nick ON users (nickname)`,
  `CREATE INDEX IF NOT EXISTS idx_users_points ON users (points DESC)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, ua TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS oauth_states (state TEXT PRIMARY KEY, provider TEXT, next TEXT, created_at TEXT NOT NULL)`,
  // 점수 기록 (랭킹 기간 집계에 씀)
  `CREATE TABLE IF NOT EXISTS point_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, action TEXT NOT NULL, pt INTEGER NOT NULL,
    memo TEXT, day TEXT NOT NULL, created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pl_user ON point_log (user_id, day)`,
  `CREATE INDEX IF NOT EXISTS idx_pl_day ON point_log (day)`,
  `CREATE TABLE IF NOT EXISTS badges (user_id INTEGER NOT NULL, badge TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (user_id, badge))`,
  `CREATE TABLE IF NOT EXISTS notices (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, kind TEXT, body TEXT NOT NULL, link TEXT, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_notices_user ON notices (user_id, read)`,
  // 커뮤니티
  `CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, board TEXT NOT NULL, user_id INTEGER NOT NULL,
    title TEXT NOT NULL, body TEXT NOT NULL, tags TEXT, region TEXT, industry TEXT,
    views INTEGER NOT NULL DEFAULT 0, likes INTEGER NOT NULL DEFAULT 0, comments INTEGER NOT NULL DEFAULT 0,
    reports INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0,
    accepted_id INTEGER, created_at TEXT NOT NULL, updated_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_posts_board ON posts (board, hidden, id DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_posts_user ON posts (user_id, id DESC)`,
  `CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, user_id INTEGER NOT NULL, body TEXT NOT NULL,
    likes INTEGER NOT NULL DEFAULT 0, reports INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_comments_post ON comments (post_id, id)`,
  `CREATE TABLE IF NOT EXISTS reactions (target TEXT NOT NULL, user_id INTEGER NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (target, user_id))`,
  `CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT, target TEXT NOT NULL, user_id INTEGER, reason TEXT, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL
  )`,
  // 의뢰·신청 (공장 찾기 의뢰, 검증 리포트 신청, 외국어 문의를 한 표에)
  `CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, kind TEXT NOT NULL DEFAULT 'find',
    status TEXT NOT NULL DEFAULT 'received', user_id INTEGER, lang TEXT DEFAULT 'ko',
    deal TEXT, purpose TEXT, industry TEXT, product TEXT,
    regions TEXT, area_min INTEGER, area_max INTEGER, budget TEXT, move_in TEXT,
    power TEXT, height TEXT, hoist TEXT, vehicle TEXT, water TEXT, wastewater TEXT, odor_noise TEXT, gas TEXT,
    address TEXT, report_type TEXT,
    company TEXT, name TEXT, phone TEXT, email TEXT, contact_time TEXT, memo TEXT,
    agree_third INTEGER NOT NULL DEFAULT 0, src TEXT,
    admin_memo TEXT, customer_message TEXT, created_at TEXT NOT NULL, updated_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_requests_created ON requests (created_at)`,
  // 공실·매물 정보 등록 (공장주·중개사)
  `CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, role TEXT, address TEXT NOT NULL, building TEXT,
    area TEXT, floor TEXT, power TEXT, height TEXT, hoist TEXT, vehicle TEXT, deal TEXT, memo TEXT,
    company TEXT, name TEXT, phone TEXT, email TEXT, status TEXT NOT NULL DEFAULT 'new', admin_memo TEXT, created_at TEXT NOT NULL
  )`,
  // 공장 정보 정정·삭제 요청
  `CREATE TABLE IF NOT EXISTS corrections (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, factory_id TEXT, factory_name TEXT, kind TEXT, body TEXT NOT NULL,
    name TEXT, contact TEXT, status TEXT NOT NULL DEFAULT 'new', admin_memo TEXT, created_at TEXT NOT NULL
  )`,
  // 방문 통계 (KPI) — 이름·연락처·IP 원문은 저장하지 않습니다
  `CREATE TABLE IF NOT EXISTS pv (
    id TEXT PRIMARY KEY, day TEXT NOT NULL, hour INTEGER NOT NULL, vid TEXT NOT NULL, sid TEXT NOT NULL,
    path TEXT NOT NULL, kind TEXT NOT NULL, lang TEXT, ref_type TEXT, ref_host TEXT, kw TEXT, device TEXT,
    is_new INTEGER NOT NULL DEFAULT 0, entry INTEGER NOT NULL DEFAULT 0, dwell_ms INTEGER NOT NULL DEFAULT 0,
    user_id INTEGER, created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pv_day ON pv (day)`,
  `CREATE TABLE IF NOT EXISTS ev (
    id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, hour INTEGER NOT NULL, vid TEXT NOT NULL, sid TEXT,
    path TEXT, type TEXT NOT NULL, label TEXT, lang TEXT, created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ev_day ON ev (day, type)`,
  // 운영 설정 (공지 배너 등)
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT, updated_at TEXT)`,
];

let schemaReady = false;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function db(env) {
  if (!env.DB) throw new HttpError(503, '데이터베이스가 아직 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.');
  if (!schemaReady) {
    await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
    schemaReady = true;
  }
  return env.DB;
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export function fail(err) {
  const status = err instanceof HttpError ? err.status : 500;
  const message = err instanceof HttpError ? err.message : '서버에서 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.';
  if (!(err instanceof HttpError)) console.error(err);
  return json({ ok: false, error: message }, status);
}

export async function readJson(request, maxBytes = 200_000) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > maxBytes) throw new HttpError(413, '보내는 내용이 너무 깁니다.');
  try { return await request.json(); } catch { throw new HttpError(400, '요청 형식이 올바르지 않습니다.'); }
}

export const str = (v, max = 200) => (v == null ? '' : String(Array.isArray(v) ? v.join(', ') : v).replace(/\r/g, '').trim().slice(0, max));
export const int = (v, min = 0, max = 1e9) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };

export const nowISO = () => new Date().toISOString();
export const kst = (d = new Date()) => {
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return { day: k.toISOString().slice(0, 10), hour: k.getUTCHours(), stamp: k.toISOString().replace('T', ' ').slice(0, 16) };
};

export function randomToken(bytes = 24) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

const BOTS = /bot|crawl|spider|slurp|yeti|daumoa|bingpreview|headless|lighthouse|facebookexternalhit|embedly|preview|monitor|uptime|curl|wget|python|go-http|java\/|node-fetch|axios|gptbot|claude|perplexity/i;
export const isBot = (request) => BOTS.test(request.headers.get('User-Agent') || '') || !request.headers.get('User-Agent');

export async function getSetting(DB, k, fallback = null) {
  const r = await DB.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first();
  if (!r) return fallback;
  try { return JSON.parse(r.v); } catch { return r.v; }
}
