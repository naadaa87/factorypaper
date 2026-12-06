// /api/admin/* — 관리자: KPI, 의뢰·공실·정정·게시물·신고·회원 관리, 설정, 내보내기
import { db, json, fail, readJson, str, int, nowISO, kst, HttpError } from '../../../lib/db.js';
import { requireAdmin } from '../../../lib/auth.js';
import { rewards, notify, award } from '../../../lib/points.js';
import { levelOf } from '../../../lib/rules.js';

const STATUS = ['received', 'checking', 'searching', 'proposed', 'visiting', 'reported', 'contracted', 'waiting', 'closed'];
const DATA_KINDS = "('data','region','region-hub','sgg','industry','industry-hub','division','complex','complex-hub','kic','kic-hub','factory')";
const KDAY = "substr(datetime(created_at, '+9 hours'), 1, 10)";

function range(days) {
  const end = kst().day;
  const d = new Date(end + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - (days - 1));
  const start = d.toISOString().slice(0, 10);
  const p = new Date(start + 'T00:00:00Z'); p.setUTCDate(p.getUTCDate() - days);
  const pe = new Date(start + 'T00:00:00Z'); pe.setUTCDate(pe.getUTCDate() - 1);
  return { start, end, pstart: p.toISOString().slice(0, 10), pend: pe.toISOString().slice(0, 10) };
}
const utc = (day) => new Date(Date.parse(day + 'T00:00:00+09:00')).toISOString();
const utcEnd = (day) => new Date(Date.parse(day + 'T00:00:00+09:00') + 86400e3).toISOString();

async function summary(DB, s, e) {
  const [v, b, reqs, users, posts, cmts, lists, corr, act, form] = await Promise.all([
    DB.prepare(`SELECT COUNT(*) AS pv, COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions, COUNT(DISTINCT CASE WHEN is_new = 1 THEN vid END) AS newv,
      AVG(CASE WHEN dwell_ms > 0 THEN dwell_ms END) AS dwell, SUM(CASE WHEN kind IN ${DATA_KINDS} THEN 1 ELSE 0 END) AS datapv, SUM(CASE WHEN kind = 'factory' THEN 1 ELSE 0 END) AS factorypv,
      SUM(CASE WHEN kind = 'guide' THEN 1 ELSE 0 END) AS guidepv FROM pv WHERE day BETWEEN ? AND ?`).bind(s, e).first(),
    DB.prepare(`SELECT COUNT(*) AS n, SUM(CASE WHEN c = 1 THEN 1 ELSE 0 END) AS one FROM (SELECT sid, COUNT(*) AS c FROM pv WHERE day BETWEEN ? AND ? GROUP BY sid)`).bind(s, e).first(),
    DB.prepare(`SELECT kind, COUNT(*) AS n FROM requests WHERE created_at >= ? AND created_at < ? GROUP BY kind`).bind(utc(s), utcEnd(e)).all(),
    DB.prepare(`SELECT provider, COUNT(*) AS n FROM users WHERE created_at >= ? AND created_at < ? GROUP BY provider`).bind(utc(s), utcEnd(e)).all(),
    DB.prepare(`SELECT COUNT(*) AS n FROM posts WHERE created_at >= ? AND created_at < ?`).bind(utc(s), utcEnd(e)).first(),
    DB.prepare(`SELECT COUNT(*) AS n FROM comments WHERE created_at >= ? AND created_at < ?`).bind(utc(s), utcEnd(e)).first(),
    DB.prepare(`SELECT COUNT(*) AS n FROM listings WHERE created_at >= ? AND created_at < ?`).bind(utc(s), utcEnd(e)).first(),
    DB.prepare(`SELECT COUNT(*) AS n FROM corrections WHERE created_at >= ? AND created_at < ?`).bind(utc(s), utcEnd(e)).first(),
    DB.prepare(`SELECT COUNT(DISTINCT user_id) AS n FROM point_log WHERE day BETWEEN ? AND ?`).bind(s, e).first(),
    DB.prepare(`SELECT COUNT(DISTINCT CASE WHEN kind IN ('find','verify','intl-contact') THEN sid END) AS formv FROM pv WHERE day BETWEEN ? AND ?`).bind(s, e).first(),
  ]);
  const rq = Object.fromEntries(reqs.results.map((r) => [r.kind, r.n]));
  const us = Object.fromEntries(users.results.map((r) => [r.provider, r.n]));
  const req = (rq.find || 0) + (rq.verify || 0) + (rq.foreign || 0);
  return {
    pv: v?.pv || 0, visitors: v?.visitors || 0, sessions: v?.sessions || 0, newVisitors: v?.newv || 0, dwell: Math.round((v?.dwell || 0) / 1000),
    pps: v?.sessions ? +(v.pv / v.sessions).toFixed(2) : 0, bounce: b?.n ? +((b.one * 100) / b.n).toFixed(1) : 0,
    dataPv: v?.datapv || 0, factoryPv: v?.factorypv || 0, guidePv: v?.guidepv || 0,
    requests: req, find: rq.find || 0, verify: rq.verify || 0, foreign: rq.foreign || 0, conv: v?.visitors ? +((req * 100) / v.visitors).toFixed(2) : 0,
    formSessions: form?.formv || 0, formConv: form?.formv ? +(((rq.find || 0) + (rq.verify || 0) + (rq.foreign || 0)) * 100 / form.formv).toFixed(1) : 0,
    signups: Object.values(us).reduce((a, c) => a + c, 0), signupBy: us, activeMembers: act?.n || 0,
    posts: posts?.n || 0, comments: cmts?.n || 0, listings: lists?.n || 0, corrections: corr?.n || 0,
  };
}

async function kpi(DB, days) {
  const r = range(days);
  const [cur, prev, daily, dreq, dsign, pipeline, totals, funnel, recent, hours] = await Promise.all([
    summary(DB, r.start, r.end), summary(DB, r.pstart, r.pend),
    DB.prepare('SELECT day, COUNT(*) AS pv, COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions FROM pv WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day').bind(r.start, r.end).all(),
    DB.prepare(`SELECT ${KDAY} AS day, COUNT(*) AS n FROM requests WHERE created_at >= ? GROUP BY day`).bind(utc(r.start)).all(),
    DB.prepare(`SELECT ${KDAY} AS day, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY day`).bind(utc(r.start)).all(),
    DB.prepare('SELECT status, COUNT(*) AS n FROM requests GROUP BY status').all(),
    DB.prepare(`SELECT (SELECT COUNT(*) FROM users WHERE status = 'active') AS users, (SELECT COUNT(*) FROM requests) AS requests, (SELECT COUNT(*) FROM posts WHERE hidden = 0) AS posts,
      (SELECT COUNT(*) FROM requests WHERE status = 'received') AS newReq, (SELECT COUNT(*) FROM listings WHERE status = 'new') AS newList, (SELECT COUNT(*) FROM corrections WHERE status = 'new') AS newCorr,
      (SELECT COUNT(*) FROM reports WHERE status = 'new') AS newRep, (SELECT COUNT(*) FROM requests WHERE status = 'contracted') AS contracted`).first(),
    DB.prepare(`SELECT label, COUNT(DISTINCT sid) AS n FROM ev WHERE type = 'form' AND day BETWEEN ? AND ? GROUP BY label`).bind(r.start, r.end).all(),
    DB.prepare('SELECT code, kind, status, name, industry, regions, address, created_at FROM requests ORDER BY id DESC LIMIT 8').all(),
    DB.prepare("SELECT CAST(strftime('%w', day) AS INTEGER) AS dow, hour, COUNT(*) AS n FROM pv WHERE day BETWEEN ? AND ? GROUP BY dow, hour").bind(r.start, r.end).all(),
  ]);
  const map = (rows) => Object.fromEntries(rows.results.map((x) => [x.day, x.n]));
  const rq = map(dreq), sg = map(dsign), dm = Object.fromEntries(daily.results.map((x) => [x.day, x]));
  const series = [];
  for (let d = new Date(r.start + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= r.end; d.setUTCDate(d.getUTCDate() + 1)) {
    const k = d.toISOString().slice(0, 10);
    series.push({ day: k, pv: dm[k]?.pv || 0, visitors: dm[k]?.visitors || 0, sessions: dm[k]?.sessions || 0, requests: rq[k] || 0, signups: sg[k] || 0 });
  }
  return { range: r, cur, prev, series, pipeline: pipeline.results, totals, funnel: funnel.results, recent: recent.results, hours: hours.results };
}

async function traffic(DB, days) {
  const r = range(days);
  const q = (sql) => DB.prepare(sql).bind(r.start, r.end).all().then((x) => x.results);
  const [pages, kinds, refs, hosts, kws, devices, langs, entries, clicks, searches, contacts, calcs, features] = await Promise.all([
    q(`SELECT path, COUNT(*) AS pv, COUNT(DISTINCT vid) AS visitors, ROUND(AVG(CASE WHEN dwell_ms > 0 THEN dwell_ms END) / 1000.0, 1) AS dwell FROM pv WHERE day BETWEEN ? AND ? GROUP BY path ORDER BY pv DESC LIMIT 40`),
    q(`SELECT kind, COUNT(*) AS pv, COUNT(DISTINCT vid) AS visitors FROM pv WHERE day BETWEEN ? AND ? GROUP BY kind ORDER BY pv DESC`),
    q(`SELECT ref_type, COUNT(DISTINCT sid) AS sessions FROM pv WHERE day BETWEEN ? AND ? AND entry = 1 GROUP BY ref_type ORDER BY sessions DESC`),
    q(`SELECT ref_host, ref_type, COUNT(DISTINCT sid) AS sessions FROM pv WHERE day BETWEEN ? AND ? AND entry = 1 AND ref_host != '' AND ref_type != 'internal' GROUP BY ref_host ORDER BY sessions DESC LIMIT 25`),
    q(`SELECT kw, COUNT(*) AS n FROM pv WHERE day BETWEEN ? AND ? AND kw != '' GROUP BY kw ORDER BY n DESC LIMIT 25`),
    q(`SELECT device, COUNT(DISTINCT vid) AS visitors FROM pv WHERE day BETWEEN ? AND ? GROUP BY device`),
    q(`SELECT lang, COUNT(*) AS pv, COUNT(DISTINCT vid) AS visitors FROM pv WHERE day BETWEEN ? AND ? GROUP BY lang`),
    q(`SELECT path, COUNT(*) AS n FROM pv WHERE day BETWEEN ? AND ? AND entry = 1 GROUP BY path ORDER BY n DESC LIMIT 20`),
    q(`SELECT label, COUNT(*) AS n FROM ev WHERE day BETWEEN ? AND ? AND type = 'click' GROUP BY label ORDER BY n DESC LIMIT 25`),
    q(`SELECT label, COUNT(*) AS n FROM ev WHERE day BETWEEN ? AND ? AND type = 'search' AND label != '' GROUP BY label ORDER BY n DESC LIMIT 25`),
    q(`SELECT label, COUNT(*) AS n FROM ev WHERE day BETWEEN ? AND ? AND type = 'contact' GROUP BY label`),
    q(`SELECT label, COUNT(*) AS n FROM ev WHERE day BETWEEN ? AND ? AND type = 'calc' GROUP BY label ORDER BY n DESC LIMIT 15`),
    q(`SELECT type, COUNT(*) AS n, COUNT(DISTINCT sid) AS s FROM ev WHERE day BETWEEN ? AND ? AND type IN ('fav','compare','explore','start','quick','share','fontsize','search','calc','quiz') GROUP BY type ORDER BY n DESC`),
  ]);
  return { range: r, pages, kinds, refs, hosts, kws, devices, langs, entries, clicks, searches, contacts, calcs, features };
}

function csv(rows) {
  if (!rows.length) return '﻿';
  const cols = Object.keys(rows[0]);
  const e = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => e(r[c])).join(','))].join('\n');
}

export async function onRequest({ request, env, params }) {
  const p = params.path || [];
  const route = p.join('/');
  const m = request.method;
  try {
    const DB = await db(env);
    const admin = await requireAdmin(DB, request, env);
    const url = new URL(request.url);
    const qp = (k) => url.searchParams.get(k);
    const days = int(qp('days'), 1, 365) || 30;
    const page = int(qp('page'), 1, 10000) || 1;
    const lim = 30;

    if (route === 'whoami') return json({ ok: true, admin: { nickname: admin.nickname } });
    if (route === 'kpi') return json({ ok: true, ...(await kpi(DB, days)) });
    if (route === 'traffic') return json({ ok: true, ...(await traffic(DB, days)) });

    if (route === 'requests' && m === 'GET') {
      const w = ['1=1'], a = [];
      if (qp('status')) { w.push('status = ?'); a.push(qp('status')); }
      if (qp('kind')) { w.push('kind = ?'); a.push(qp('kind')); }
      if (qp('q')) { const s = `%${qp('q')}%`; w.push('(code LIKE ? OR name LIKE ? OR phone LIKE ? OR company LIKE ? OR industry LIKE ? OR regions LIKE ? OR address LIKE ? OR memo LIKE ?)'); a.push(s, s, s, s, s, s, s, s); }
      const W = w.join(' AND ');
      const [rows, c] = await Promise.all([DB.prepare(`SELECT * FROM requests WHERE ${W} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...a, lim, (page - 1) * lim).all(), DB.prepare(`SELECT COUNT(*) AS n FROM requests WHERE ${W}`).bind(...a).first()]);
      return json({ ok: true, items: rows.results, total: c.n, pages: Math.ceil(c.n / lim) || 1, statuses: STATUS });
    }
    if (p[0] === 'requests' && p[1] && m === 'POST') {
      const id = int(p[1], 1); const b = await readJson(request);
      const r = await DB.prepare('SELECT * FROM requests WHERE id = ?').bind(id).first();
      if (!r) throw new HttpError(404, '의뢰를 찾을 수 없습니다.');
      const st = STATUS.includes(b.status) ? b.status : r.status;
      await DB.prepare('UPDATE requests SET status = ?, admin_memo = ?, customer_message = ?, updated_at = ? WHERE id = ?').bind(st, str(b.admin_memo, 4000), str(b.customer_message, 1000), nowISO(), id).run();
      if (r.user_id && (st !== r.status || (b.customer_message && b.customer_message !== r.customer_message))) await notify(DB, r.user_id, `의뢰 ${r.code} 진행 상황이 바뀌었어요.`, '/mypage/#requests', 'request');
      return json({ ok: true });
    }
    if (route === 'listings' && m === 'GET') {
      const rows = await DB.prepare('SELECT * FROM listings ORDER BY id DESC LIMIT ? OFFSET ?').bind(lim, (page - 1) * lim).all();
      return json({ ok: true, items: rows.results });
    }
    if (p[0] === 'listings' && p[1] && m === 'POST') {
      const b = await readJson(request);
      await DB.prepare('UPDATE listings SET status = ?, admin_memo = ? WHERE id = ?').bind(str(b.status, 20) || 'new', str(b.admin_memo, 2000), int(p[1], 1)).run();
      return json({ ok: true });
    }
    if (route === 'corrections' && m === 'GET') {
      const rows = await DB.prepare('SELECT * FROM corrections ORDER BY id DESC LIMIT ? OFFSET ?').bind(lim, (page - 1) * lim).all();
      return json({ ok: true, items: rows.results });
    }
    if (p[0] === 'corrections' && p[1] && m === 'POST') {
      const b = await readJson(request);
      const c = await DB.prepare('SELECT * FROM corrections WHERE id = ?').bind(int(p[1], 1)).first();
      if (!c) throw new HttpError(404, '요청을 찾을 수 없습니다.');
      await DB.prepare('UPDATE corrections SET status = ?, admin_memo = ? WHERE id = ?').bind(str(b.status, 20), str(b.admin_memo, 2000), c.id).run();
      if (b.status === 'done' && c.status !== 'done' && c.user_id) { const R = rewards(); await R.award(DB, c.user_id, 'correction'); await R.badge(DB, c.user_id, 'corrector'); }
      return json({ ok: true });
    }
    if (route === 'posts' && m === 'GET') {
      const w = ['1=1'], a = [];
      if (qp('hidden') === '1') w.push('p.hidden = 1');
      if (qp('q')) { w.push('(p.title LIKE ? OR p.body LIKE ? OR u.nickname LIKE ?)'); a.push(`%${qp('q')}%`, `%${qp('q')}%`, `%${qp('q')}%`); }
      const rows = await DB.prepare(`SELECT p.id, p.board, p.title, p.views, p.likes, p.comments, p.reports, p.pinned, p.hidden, p.created_at, u.nickname FROM posts p JOIN users u ON u.id = p.user_id WHERE ${w.join(' AND ')} ORDER BY p.id DESC LIMIT ? OFFSET ?`).bind(...a, lim, (page - 1) * lim).all();
      return json({ ok: true, items: rows.results });
    }
    if (p[0] === 'posts' && p[1] && m === 'POST') {
      const b = await readJson(request); const id = int(p[1], 1);
      if ('hidden' in b) await DB.prepare('UPDATE posts SET hidden = ? WHERE id = ?').bind(b.hidden ? 1 : 0, id).run();
      if ('pinned' in b) await DB.prepare('UPDATE posts SET pinned = ? WHERE id = ?').bind(b.pinned ? 1 : 0, id).run();
      return json({ ok: true });
    }
    if (route === 'reports' && m === 'GET') {
      const rows = await DB.prepare(`SELECT r.*, u.nickname FROM reports r LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT ? OFFSET ?`).bind(lim, (page - 1) * lim).all();
      return json({ ok: true, items: rows.results });
    }
    if (p[0] === 'reports' && p[1] && m === 'POST') {
      const b = await readJson(request);
      await DB.prepare('UPDATE reports SET status = ? WHERE id = ?').bind(str(b.status, 20) || 'done', int(p[1], 1)).run();
      return json({ ok: true });
    }
    if (route === 'users' && m === 'GET') {
      const w = ['1=1'], a = [];
      if (qp('q')) { w.push('(nickname LIKE ? OR email LIKE ? OR company LIKE ?)'); a.push(`%${qp('q')}%`, `%${qp('q')}%`, `%${qp('q')}%`); }
      const sort = qp('sort') === 'points' ? 'points DESC' : 'id DESC';
      const [rows, c] = await Promise.all([DB.prepare(`SELECT id, email, provider, nickname, member_type, company, role, status, points, level, streak, posts, comments, accepted, created_at, last_login FROM users WHERE ${w.join(' AND ')} ORDER BY ${sort} LIMIT ? OFFSET ?`).bind(...a, lim, (page - 1) * lim).all(), DB.prepare(`SELECT COUNT(*) AS n FROM users WHERE ${w.join(' AND ')}`).bind(...a).first()]);
      return json({ ok: true, items: rows.results.map((u) => ({ ...u, levelName: levelOf(u.points).name })), total: c.n, pages: Math.ceil(c.n / lim) || 1 });
    }
    if (p[0] === 'users' && p[1] && m === 'POST') {
      const b = await readJson(request); const id = int(p[1], 1);
      if (b.role && ['member', 'admin'].includes(b.role)) await DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind(b.role, id).run();
      if (b.status && ['active', 'muted', 'banned'].includes(b.status)) {
        await DB.prepare('UPDATE users SET status = ? WHERE id = ?').bind(b.status, id).run();
        if (b.status === 'banned') await DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run();
      }
      const adj = int(b.points, -100000, 100000);
      if (adj) await award(DB, id, 'admin', { pt: adj, memo: str(b.memo, 100) || '운영자 조정' });
      if (adj) await notify(DB, id, `운영자가 포인트 ${adj > 0 ? '+' : ''}${adj}P를 조정했어요. ${str(b.memo, 100)}`, '/mypage/', 'admin');
      return json({ ok: true });
    }
    if (route === 'settings' && m === 'GET') {
      const rows = await DB.prepare('SELECT k, v, updated_at FROM settings').all();
      return json({ ok: true, items: rows.results });
    }
    if (route === 'settings' && m === 'POST') {
      const b = await readJson(request);
      for (const k of ['prices', 'banner']) if (k in b) await DB.prepare('INSERT INTO settings (k, v, updated_at) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at').bind(k, JSON.stringify(b[k]), nowISO()).run();
      return json({ ok: true });
    }
    if (route === 'export' && m === 'GET') {
      const t = qp('type');
      const sql = { requests: 'SELECT * FROM requests ORDER BY id DESC', listings: 'SELECT * FROM listings ORDER BY id DESC', corrections: 'SELECT * FROM corrections ORDER BY id DESC',
        users: 'SELECT id, email, provider, nickname, member_type, company, region, industry, role, status, points, level, posts, comments, accepted, marketing, created_at, last_login FROM users ORDER BY id DESC',
        daily: 'SELECT day, COUNT(*) AS pv, COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions FROM pv GROUP BY day ORDER BY day DESC' }[t];
      if (!sql) throw new HttpError(400, '내보낼 항목을 골라 주세요.');
      const rows = await DB.prepare(sql + ' LIMIT 50000').all();
      return new Response(csv(rows.results), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="factorypaper-${t}-${kst().day}.csv"`, 'cache-control': 'no-store' } });
    }
    if (route === 'notice' && m === 'POST') {
      const b = await readJson(request, 60_000);
      if (admin.id === 0) throw new HttpError(400, '공지 작성은 관리자 권한 회원으로 로그인해서 해 주세요.');
      const r = await DB.prepare("INSERT INTO posts (board, user_id, title, body, pinned, created_at) VALUES ('notice', ?, ?, ?, 1, ?)").bind(admin.id, str(b.title, 100), str(b.body, 10000), nowISO()).run();
      return json({ ok: true, id: r.meta.last_row_id });
    }
    throw new HttpError(404, '없는 주소입니다.');
  } catch (e) { return fail(e); }
}
