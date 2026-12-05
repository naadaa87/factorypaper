// /api/requests — 공장 찾기 의뢰(find), 검증 신청(verify), 외국어 문의(foreign) 접수와 진행 조회
import { db, json, fail, readJson, str, int, nowISO, kst, HttpError } from '../../../lib/db.js';
import { currentUser } from '../../../lib/auth.js';
import { rewards, notify } from '../../../lib/points.js';

export const STATUS = { received: '접수', checking: '조건 확인 중', searching: '후보 탐색 중', proposed: '후보 제안', visiting: '답사·검증 진행', reported: '리포트 전달', contracted: '계약 완료', waiting: '대기 의뢰', closed: '종료' };
const KINDS = new Set(['find', 'verify', 'foreign']);
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function code() {
  const a = new Uint8Array(4); crypto.getRandomValues(a);
  return `FP-${kst().day.slice(2).replace(/-/g, '')}-${Array.from(a, (b) => ALPH[b % ALPH.length]).join('')}`;
}
const digits = (s) => String(s || '').replace(/\D/g, '');

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  const p = params.path || [];
  try {
    const DB = await db(env);
    if (p.length === 0 && request.method === 'POST') {
      const b = await readJson(request, 40_000);
      if (b.website) return json({ ok: true, code: 'FP-000000-TEST' }); // 봇 함정 필드
      const kind = KINDS.has(b.kind) ? b.kind : 'find';
      const name = str(b.name, 60), phone = str(b.phone, 40), email = str(b.email, 100);
      if (!name) throw new HttpError(400, kind === 'foreign' ? 'Please enter your name.' : '이름을 적어 주세요.');
      if (kind === 'foreign') { if (!/@/.test(email)) throw new HttpError(400, 'Please enter a valid email.'); }
      else if (digits(phone).length < 9) throw new HttpError(400, '연락받을 전화번호를 확인해 주세요.');
      if (!b.agree) throw new HttpError(400, kind === 'foreign' ? 'Please agree to the privacy notice.' : '개인정보 수집·이용에 동의해 주세요.');
      if (kind === 'verify' && !str(b.address)) throw new HttpError(400, '확인할 공장 주소를 적어 주세요.');
      const dupe = await DB.prepare('SELECT COUNT(*) AS n FROM requests WHERE (phone = ? OR (email != \'\' AND email = ?)) AND created_at > ?').bind(phone, email, new Date(Date.now() - 86400e3).toISOString()).first();
      if ((dupe?.n || 0) >= 5) throw new HttpError(429, '오늘 접수가 많아 더 받을 수 없어요. 전화나 이메일로 연락 주세요.');
      const u = await currentUser(DB, request);
      const facilities = [].concat(b.facilities || []);
      const memoParts = [str(b.memo, 3000)];
      if (b.region_memo) memoParts.unshift(`[지역 메모] ${str(b.region_memo, 120)}`);
      if (b.ksic) memoParts.unshift(`[업종 코드] ${str(b.ksic, 20)}`);
      if (b.concerns) memoParts.unshift(`[걱정되는 점] ${str(b.concerns, 300)}`);
      if (b.country) memoParts.unshift(`[Country] ${str(b.country, 40)}`);
      if (b.needs) memoParts.unshift(`[Needs] ${str(b.needs, 200)}`);
      let c = code();
      for (let i = 0; i < 3 && (await DB.prepare('SELECT 1 FROM requests WHERE code = ?').bind(c).first()); i++) c = code();
      const ref = str(b.src || request.headers.get('referer'), 200);
      await DB.prepare(`INSERT INTO requests (code, kind, status, user_id, lang, deal, purpose, industry, product, regions, area_min, area_max, budget, move_in, power, height, hoist, vehicle, water, wastewater, odor_noise, gas, address, report_type, company, name, phone, email, contact_time, memo, agree_third, src, created_at)
        VALUES (?,?,'received',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
        c, kind, u ? u.id : null, str(b.lang, 5) || 'ko', str(b.deal, 20), str(b.purpose, 40), str(b.industry, 60), str(b.product, 160), str(b.regions, 300),
        int(b.area_min, 0, 1e7), int(b.area_max, 0, 1e7), str(b.budget, 100), str(b.move_in, 40), str(b.power, 40), str(b.height, 40), str(b.hoist, 40), str(b.vehicle, 40),
        facilities.some((f) => /급수|배수/.test(f)) ? 'Y' : '', facilities.some((f) => /폐수/.test(f)) ? 'Y' : '', str(b.odor_noise, 40), facilities.some((f) => /가스/.test(f)) ? 'Y' : '',
        str(b.address, 200), str(b.report_type, 60), str(b.company, 80), name, phone, email, str(b.contact_time, 20), [facilities.length ? `[필요 시설] ${facilities.join(', ')}` : '', ...memoParts].filter(Boolean).join('\n'),
        b.agree_third ? 1 : 0, ref, nowISO()).run();
      const out = { ok: true, code: c };
      if (u) {
        const R = rewards();
        await R.award(DB, u.id, 'request', { memo: c });
        await R.badge(DB, u.id, 'requester');
        await notify(DB, u.id, `의뢰가 접수됐어요. 접수번호 ${c}`, '/mypage/#requests', 'request');
        Object.assign(out, R.out());
      }
      return json(out);
    }
    if (p[0] === 'track' && request.method === 'POST') {
      const b = await readJson(request);
      const c = str(b.code, 20).toUpperCase();
      const r = await DB.prepare('SELECT code, kind, status, industry, regions, address, report_type, customer_message, created_at, updated_at, phone FROM requests WHERE code = ?').bind(c).first();
      if (!r || digits(r.phone).slice(-4) !== digits(b.last4)) throw new HttpError(404, '접수번호나 연락처 뒤 4자리가 맞지 않습니다.');
      delete r.phone;
      return json({ ok: true, request: { ...r, statusName: STATUS[r.status] || r.status }, steps: STATUS });
    }
    throw new HttpError(404, '없는 주소입니다.');
  } catch (e) { return fail(e); }
}
