// /api/corrections — 공장 정보 정정·삭제 요청
import { db, json, fail, readJson, str, nowISO, HttpError } from '../../lib/db.js';
import { currentUser } from '../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  try {
    const DB = await db(env);
    const b = await readJson(request, 20_000);
    if (b.website) return json({ ok: true });
    if (!str(b.factory_name) || !str(b.body) || !str(b.name) || !str(b.contact)) throw new HttpError(400, '필수 항목을 모두 적어 주세요.');
    if (!b.agree) throw new HttpError(400, '개인정보 수집·이용에 동의해 주세요.');
    const u = await currentUser(DB, request);
    const fid = (String(b.factory_name).match(/factory\/([a-z0-9\-]+\/[a-z0-9\-]+\/\d+)/) || [])[1] || str(b.factory_id, 80);
    await DB.prepare('INSERT INTO corrections (user_id, factory_id, factory_name, kind, body, name, contact, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(u ? u.id : null, fid, str(b.factory_name, 160), str(b.kind, 20), str(b.body, 2000), str(b.name, 60), str(b.contact, 100), nowISO()).run();
    return json({ ok: true, message: '요청을 받았습니다. 확인 후 영업일 기준 5일 안에 처리하고 알려 드립니다.' });
  } catch (e) { return fail(e); }
}
