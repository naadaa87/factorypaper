// /api/auth/* — 가입·로그인(이메일·구글·카카오)·내 정보·출석·알림·프로필
import { db, json, fail, readJson, str, int, nowISO, kst, randomToken, HttpError } from '../../../lib/db.js';
import { hashPassword, verifyPassword, createSession, destroySession, currentUser, requireUser, sessionCookie, publicUser, NICK_RE, EMAIL_RE } from '../../../lib/auth.js';
import { rewards, onSignup } from '../../../lib/points.js';
import { levelOf, BADGES, MEMBER_TYPES } from '../../../lib/rules.js';

const TYPES = new Set(MEMBER_TYPES.map((m) => m.key));

function meOut(u, extra = {}) {
  const lv = levelOf(u.points || 0);
  return { ...publicUser(u), levelName: lv.name, levelColor: lv.color, next: lv.next, progress: lv.progress, ...extra };
}

async function uniqueNick(DB, base) {
  let nick = (base || '').replace(/[^가-힣a-zA-Z0-9_.\-]/g, '').slice(0, 12);
  if (nick.length < 2) nick = '공장인';
  for (let i = 0; i < 30; i++) {
    const cand = i === 0 ? nick : `${nick.slice(0, 11)}${Math.floor(1000 + Math.random() * 9000)}`;
    const r = await DB.prepare('SELECT 1 FROM users WHERE nickname = ?').bind(cand).first();
    if (!r) return cand;
  }
  return `공장인${randomToken(3)}`;
}

function redirect(url, cookie) {
  const h = new Headers({ Location: url, 'Cache-Control': 'no-store' });
  if (cookie) h.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers: h });
}

const safeNext = (n) => (typeof n === 'string' && /^\/(?!\/)[\w\-./?=&%#가-힣]*$/.test(n) ? n : '/mypage/');

async function oauthStart(DB, env, request, provider) {
  const url = new URL(request.url);
  const origin = url.origin;
  const next = safeNext(url.searchParams.get('next') || '/mypage/');
  if (provider === 'google' && !env.GOOGLE_CLIENT_ID) return redirect('/login/?err=google_off');
  if (provider === 'kakao' && !env.KAKAO_REST_API_KEY) return redirect('/login/?err=kakao_off');
  const state = randomToken(16);
  await DB.batch([
    DB.prepare('DELETE FROM oauth_states WHERE created_at < ?').bind(new Date(Date.now() - 3600e3).toISOString()),
    DB.prepare('INSERT INTO oauth_states (state, provider, next, created_at) VALUES (?,?,?,?)').bind(state, provider, next, nowISO()),
  ]);
  const cb = `${origin}/api/auth/${provider}/callback`;
  if (provider === 'google') {
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: cb, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' });
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q);
  }
  const q = new URLSearchParams({ client_id: env.KAKAO_REST_API_KEY, redirect_uri: cb, response_type: 'code', state });
  return redirect('https://kauth.kakao.com/oauth/authorize?' + q);
}

async function oauthCallback(DB, env, request, provider) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) return redirect('/login/?err=oauth');
  const st = await DB.prepare('SELECT * FROM oauth_states WHERE state = ? AND provider = ?').bind(state, provider).first();
  if (!st) return redirect('/login/?err=state');
  await DB.prepare('DELETE FROM oauth_states WHERE state = ?').bind(state).run();
  const cb = `${url.origin}/api/auth/${provider}/callback`;
  let pid, email = null, name = '';
  try {
    if (provider === 'google') {
      const t = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET || '', code, grant_type: 'authorization_code', redirect_uri: cb }),
      }).then((r) => r.json());
      if (!t.access_token) throw new Error('google token');
      const u = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${t.access_token}` } }).then((r) => r.json());
      pid = u.sub; email = u.email_verified ? u.email : null; name = u.name || (u.email || '').split('@')[0];
    } else {
      const body = { grant_type: 'authorization_code', client_id: env.KAKAO_REST_API_KEY, redirect_uri: cb, code };
      if (env.KAKAO_CLIENT_SECRET) body.client_secret = env.KAKAO_CLIENT_SECRET;
      const t = await fetch('https://kauth.kakao.com/oauth/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body: new URLSearchParams(body),
      }).then((r) => r.json());
      if (!t.access_token) throw new Error('kakao token');
      const u = await fetch('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: `Bearer ${t.access_token}` } }).then((r) => r.json());
      pid = String(u.id || '');
      const acc = u.kakao_account || {};
      email = acc.is_email_valid && acc.is_email_verified ? acc.email : null;
      name = (acc.profile && acc.profile.nickname) || (u.properties && u.properties.nickname) || '';
    }
  } catch (e) {
    console.error('oauth', provider, e);
    return redirect('/login/?err=oauth');
  }
  if (!pid) return redirect('/login/?err=oauth');
  let user = await DB.prepare('SELECT * FROM users WHERE provider = ? AND provider_id = ?').bind(provider, pid).first();
  let isNew = false;
  if (!user) {
    const nick = await uniqueNick(DB, name);
    const r = await DB.prepare('INSERT INTO users (email, provider, provider_id, nickname, created_at) VALUES (?,?,?,?,?)').bind(email, provider, pid, nick, nowISO()).run();
    user = { id: r.meta.last_row_id };
    isNew = true;
    await onSignup(DB, user.id, rewards());
  } else if (user.status === 'banned') {
    return redirect('/login/?err=banned');
  }
  const token = await createSession(DB, user.id, request);
  return redirect(isNew ? '/mypage/?welcome=1' : safeNext(st.next), sessionCookie(token));
}

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  const parts = params.path || [];
  const route = parts.join('/');
  const method = request.method;
  try {
    const DB = await db(env);

    if (route === 'providers') return json({ ok: true, google: !!env.GOOGLE_CLIENT_ID, kakao: !!env.KAKAO_REST_API_KEY });
    if (/^(google|kakao)\/start$/.test(route)) return oauthStart(DB, env, request, parts[0]);
    if (/^(google|kakao)\/callback$/.test(route)) return oauthCallback(DB, env, request, parts[0]);

    if (route === 'me' && method === 'GET') {
      const u = await currentUser(DB, request);
      if (!u) return json({ ok: true, user: null });
      const n = await DB.prepare('SELECT COUNT(*) AS n FROM notices WHERE user_id = ? AND read = 0').bind(u.id).first();
      return json({ ok: true, user: meOut(u, { unread: n?.n || 0, attendedToday: u.last_attend === kst().day }) });
    }

    if (route === 'signup' && method === 'POST') {
      const b = await readJson(request);
      if (b.website) return json({ ok: true });
      const email = str(b.email, 120).toLowerCase();
      const pw = String(b.password || '');
      const nick = str(b.nickname, 16);
      if (!EMAIL_RE.test(email)) throw new HttpError(400, '이메일 주소를 확인해 주세요.');
      if (pw.length < 8 || !/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) throw new HttpError(400, '비밀번호는 영문과 숫자를 섞어 8자 이상으로 정해 주세요.');
      if (!NICK_RE.test(nick)) throw new HttpError(400, '닉네임은 2~16자 한글·영문·숫자로 정해 주세요.');
      if (!b.agree_terms) throw new HttpError(400, '이용약관과 개인정보처리방침에 동의해 주세요.');
      if (await DB.prepare("SELECT 1 FROM users WHERE email = ? AND provider = 'email'").bind(email).first()) throw new HttpError(409, '이미 가입된 이메일입니다. 로그인해 주세요.');
      if (await DB.prepare('SELECT 1 FROM users WHERE nickname = ?').bind(nick).first()) throw new HttpError(409, '이미 쓰고 있는 닉네임입니다.');
      const mt = TYPES.has(b.member_type) ? b.member_type : null;
      const hash = await hashPassword(pw);
      const r = await DB.prepare("INSERT INTO users (email, pw, provider, nickname, member_type, marketing, created_at) VALUES (?,?,'email',?,?,?,?)")
        .bind(email, hash, nick, mt, b.marketing ? 1 : 0, nowISO()).run();
      const uid = r.meta.last_row_id;
      const R = rewards();
      await onSignup(DB, uid, R);
      const token = await createSession(DB, uid, request);
      return json({ ok: true, ...R.out() }, 200, { 'Set-Cookie': sessionCookie(token) });
    }

    if (route === 'login' && method === 'POST') {
      const b = await readJson(request);
      const email = str(b.email, 120).toLowerCase();
      const u = await DB.prepare("SELECT * FROM users WHERE email = ? AND provider = 'email'").bind(email).first();
      if (!u || !(await verifyPassword(String(b.password || ''), u.pw))) throw new HttpError(401, '이메일 또는 비밀번호가 맞지 않습니다.');
      if (u.status === 'banned') throw new HttpError(403, '이용이 정지된 계정입니다.');
      const token = await createSession(DB, u.id, request);
      return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(token) });
    }

    if (route === 'logout') {
      await destroySession(DB, request);
      return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
    }

    if (route === 'nick' && method === 'GET') {
      const n = str(new URL(request.url).searchParams.get('n'), 16);
      const taken = !!(await DB.prepare('SELECT 1 FROM users WHERE nickname = ?').bind(n).first());
      return json({ ok: true, valid: NICK_RE.test(n), taken });
    }

    // 이하 로그인 필요
    const u = await requireUser(DB, request);

    if (route === 'profile' && method === 'POST') {
      const b = await readJson(request);
      const nick = str(b.nickname, 16) || u.nickname;
      if (!NICK_RE.test(nick)) throw new HttpError(400, '닉네임은 2~16자 한글·영문·숫자로 정해 주세요.');
      if (nick !== u.nickname && (await DB.prepare('SELECT 1 FROM users WHERE nickname = ? AND id != ?').bind(nick, u.id).first())) throw new HttpError(409, '이미 쓰고 있는 닉네임입니다.');
      const f = { nickname: nick, member_type: TYPES.has(b.member_type) ? b.member_type : u.member_type, company: str(b.company, 60), region: str(b.region, 40), industry: str(b.industry, 60), bio: str(b.bio, 300), marketing: b.marketing ? 1 : 0 };
      await DB.prepare('UPDATE users SET nickname=?, member_type=?, company=?, region=?, industry=?, bio=?, marketing=? WHERE id=?')
        .bind(f.nickname, f.member_type, f.company, f.region, f.industry, f.bio, f.marketing, u.id).run();
      const R = rewards();
      if (f.member_type && f.region && f.industry && f.bio) {
        const had = await DB.prepare("SELECT 1 FROM badges WHERE user_id = ? AND badge = 'profile'").bind(u.id).first();
        if (!had) { await R.award(DB, u.id, 'profile'); await R.badge(DB, u.id, 'profile'); }
      }
      return json({ ok: true, ...R.out() });
    }

    if (route === 'attend' && method === 'POST') {
      const { day } = kst();
      if (u.last_attend === day) return json({ ok: true, already: true, streak: u.streak });
      const y = kst(new Date(Date.now() - 86400e3)).day;
      const streak = u.last_attend === y ? (u.streak || 0) + 1 : 1;
      await DB.prepare('UPDATE users SET last_attend = ?, streak = ? WHERE id = ?').bind(day, streak, u.id).run();
      const R = rewards();
      await R.award(DB, u.id, 'attend');
      if (streak % 7 === 0) await R.award(DB, u.id, 'attend_week');
      if (streak % 30 === 0) await R.award(DB, u.id, 'attend_month');
      await R.check(DB, u.id);
      return json({ ok: true, streak, ...R.out() });
    }

    if (route === 'detail' && method === 'GET') {
      const [badges, log, notices, reqs, posts] = await Promise.all([
        DB.prepare('SELECT badge, created_at FROM badges WHERE user_id = ?').bind(u.id).all(),
        DB.prepare('SELECT action, pt, memo, created_at FROM point_log WHERE user_id = ? ORDER BY id DESC LIMIT 30').bind(u.id).all(),
        DB.prepare('SELECT id, kind, body, link, read, created_at FROM notices WHERE user_id = ? ORDER BY id DESC LIMIT 40').bind(u.id).all(),
        DB.prepare('SELECT code, kind, status, industry, regions, address, customer_message, created_at, updated_at FROM requests WHERE user_id = ? ORDER BY id DESC LIMIT 30').bind(u.id).all(),
        DB.prepare('SELECT id, board, title, likes, comments, views, created_at FROM posts WHERE user_id = ? AND hidden = 0 ORDER BY id DESC LIMIT 20').bind(u.id).all(),
      ]);
      const rank = await DB.prepare('SELECT COUNT(*) + 1 AS r FROM users WHERE points > ? AND status != ?').bind(u.points, 'banned').first();
      return json({ ok: true, user: meOut(u, { attendedToday: u.last_attend === kst().day, rank: rank?.r }), myBadges: badges.results, allBadges: BADGES, log: log.results, notices: notices.results, requests: reqs.results, posts: posts.results });
    }

    if (route === 'notices/read' && method === 'POST') {
      await DB.prepare('UPDATE notices SET read = 1 WHERE user_id = ?').bind(u.id).run();
      return json({ ok: true });
    }

    if (route === 'withdraw' && method === 'POST') {
      const b = await readJson(request);
      if (b.confirm !== '탈퇴') throw new HttpError(400, "확인 문구로 '탈퇴'를 입력해 주세요.");
      const anon = `탈퇴회원${u.id}`;
      await DB.batch([
        DB.prepare("UPDATE users SET email = NULL, pw = NULL, provider_id = NULL, nickname = ?, company = NULL, region = NULL, industry = NULL, bio = NULL, status = 'withdrawn', marketing = 0 WHERE id = ?").bind(anon, u.id),
        DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id),
        DB.prepare('DELETE FROM notices WHERE user_id = ?').bind(u.id),
      ]);
      return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
    }

    throw new HttpError(404, '없는 주소입니다.');
  } catch (e) {
    return fail(e);
  }
}
