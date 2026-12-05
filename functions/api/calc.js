// /api/calc — 업종 조건 계산기 사용 기록 (로그인 회원 포인트)
import { db, json, fail, readJson, str, kst, nowISO } from '../../lib/db.js';
import { currentUser } from '../../lib/auth.js';
import { rewards } from '../../lib/points.js';

export async function onRequestPost({ request, env }) {
  try {
    const DB = await db(env);
    const b = await readJson(request);
    const { day, hour } = kst();
    await DB.prepare("INSERT INTO ev (day, hour, vid, sid, path, type, label, lang, created_at) VALUES (?,?,?,?,?,'calc',?,?,?)")
      .bind(day, hour, str(b.vid, 40) || 'anon', str(b.sid, 40), '/tools/calculator/', str(b.ind, 60), 'ko', nowISO()).run();
    const u = await currentUser(DB, request);
    if (!u) return json({ ok: true });
    const R = rewards();
    await R.award(DB, u.id, 'calc');
    await R.badge(DB, u.id, 'calc');
    return json({ ok: true, ...R.out() });
  } catch (e) { return fail(e); }
}
