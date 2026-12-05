// /api/listings — 공장주·중개사 공실 정보 등록 (사이트에 게시하지 않고 제휴 중개법인이 확인)
import { db, json, fail, readJson, str, nowISO, HttpError } from '../../lib/db.js';
import { currentUser } from '../../lib/auth.js';
import { rewards } from '../../lib/points.js';

export async function onRequestPost({ request, env }) {
  try {
    const DB = await db(env);
    const b = await readJson(request, 30_000);
    if (b.website) return json({ ok: true });
    if (!str(b.address)) throw new HttpError(400, '공장 주소를 적어 주세요.');
    if (!str(b.name) || String(b.phone || '').replace(/\D/g, '').length < 9) throw new HttpError(400, '이름과 연락처를 확인해 주세요.');
    if (!b.agree) throw new HttpError(400, '개인정보 수집·이용과 제공에 동의해 주세요.');
    const u = await currentUser(DB, request);
    await DB.prepare('INSERT INTO listings (user_id, role, address, area, floor, power, height, hoist, deal, memo, company, name, phone, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(u ? u.id : null, str(b.role, 30), str(b.address, 200), str(b.area, 30), str(b.floor, 30), str(b.power, 30), str(b.height, 30), str(b.hoist, 30), str(b.deal, 20), str(b.memo, 2000), str(b.company, 80), str(b.name, 60), str(b.phone, 40), nowISO()).run();
    const out = { ok: true, message: '공실 정보를 받았습니다. 제휴 중개법인 담당자가 확인 후 연락드립니다.' };
    if (u) { const R = rewards(); await R.award(DB, u.id, 'listing'); await R.badge(DB, u.id, 'lister'); Object.assign(out, R.out()); }
    return json(out);
  } catch (e) { return fail(e); }
}
