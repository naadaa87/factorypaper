// /api/t — 방문 기록 (페이지뷰·체류시간·이벤트). IP·이름·연락처는 저장하지 않습니다.
import { db, json, kst, nowISO, str, int, isBot } from '../../lib/db.js';

const SEARCH = /(^|\.)(google\.|naver\.com|daum\.net|bing\.com|yahoo\.|zum\.com|duckduckgo\.com|baidu\.com|yandex\.|ecosia\.)/;
const AI = /(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|copilot\.microsoft\.com|gemini\.google\.com|you\.com|wrtn\.ai|liner\.com)/;
const SOCIAL = /(facebook\.com|instagram\.com|t\.co$|x\.com|twitter\.com|kakao|youtube\.com|linkedin\.com|band\.us|threads\.net|blog\.naver\.com|cafe\.naver\.com|tistory\.com|brunch\.co\.kr)/;

function refInfo(ref, host) {
  if (!ref) return ['direct', '', ''];
  let u;
  try { u = new URL(ref); } catch { return ['other', '', '']; }
  const h = u.hostname.replace(/^www\./, '');
  if (h === host) return ['internal', h, ''];
  const kw = u.searchParams.get('q') || u.searchParams.get('query') || u.searchParams.get('wd') || '';
  if (AI.test(h)) return ['ai', h, kw];
  if (SOCIAL.test(h)) return ['social', h, kw];
  if (SEARCH.test(h)) return ['search', h, kw];
  return ['referral', h, kw];
}
function device(ua, w) {
  if (/iPad|Tablet/i.test(ua) || (w >= 600 && w < 1024 && /Android/i.test(ua))) return 'tablet';
  if (/Mobi|iPhone|Android/i.test(ua) || (w && w < 600)) return 'mobile';
  return 'desktop';
}

export async function onRequestPost({ request, env }) {
  try {
    if (isBot(request)) return json({ ok: true, skip: 'bot' });
    const DB = await db(env);
    const b = await request.json().catch(() => ({}));
    const { day, hour } = kst();
    const vid = str(b.vid, 40), sid = str(b.sid, 40);
    if (!/^[a-f0-9]{8,40}$/.test(vid) || !/^[a-f0-9]{8,40}$/.test(sid)) return json({ ok: false }, 400);
    if (b.t === 'pv') {
      const host = new URL(request.url).hostname;
      const [rt, rh, kw0] = refInfo(str(b.ref, 400), host);
      const kw = str(b.kw, 80) || str(kw0, 80);
      const ref_type = str(b.utm, 40) && rt !== 'internal' ? (rt === 'direct' ? 'campaign' : rt) : rt;
      await DB.prepare(`INSERT OR IGNORE INTO pv (id, day, hour, vid, sid, path, kind, lang, ref_type, ref_host, kw, device, is_new, entry, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(str(b.id, 40), day, hour, vid, sid, str(b.path, 200) || '/', str(b.kind, 30) || 'page', str(b.lang, 5), ref_type, str(b.utm, 40) ? `utm:${str(b.utm, 40)}` : rh, kw,
          device(request.headers.get('user-agent') || '', int(b.w, 0, 10000)), b.isNew ? 1 : 0, b.entry ? 1 : 0, nowISO()).run();
    } else if (b.t === 'dwell') {
      await DB.prepare('UPDATE pv SET dwell_ms = ? WHERE id = ? AND vid = ?').bind(int(b.ms, 0, 1800000), str(b.id, 40), vid).run();
    } else if (b.t === 'ev') {
      await DB.prepare('INSERT INTO ev (day, hour, vid, sid, path, type, label, lang, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
        .bind(day, hour, vid, sid, str(b.path, 200), str(b.type, 30), str(b.label, 120), str(b.lang, 5), nowISO()).run();
    }
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false }, 200);
  }
}
