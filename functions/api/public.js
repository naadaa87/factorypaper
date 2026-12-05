// /api/public — 화면에 보여 줄 운영 설정 (요금 안내, 공지 배너)
import { db, json, fail, getSetting } from '../../lib/db.js';

export async function onRequestGet({ env }) {
  try {
    const DB = await db(env);
    const [prices, banner] = await Promise.all([getSetting(DB, 'prices', null), getSetting(DB, 'banner', null)]);
    return json({ ok: true, prices, banner }, 200, { 'cache-control': 'public, max-age=120' });
  } catch (e) { return fail(e); }
}
