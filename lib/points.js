// 공장백서 — 점수 적립, 등급 갱신, 뱃지 지급, 알림
// API 응답에 { awarded, levelUp, badges } 를 실어 보내면 화면에서 알림(토스트)을 띄웁니다.
import { POINTS, BADGES, levelOf } from './rules.js';
import { kst, nowISO } from './db.js';

const BADGE_MAP = Object.fromEntries(BADGES.map((b) => [b.key, b]));

export async function notify(DB, userId, body, link = null, kind = 'info') {
  if (!userId) return;
  await DB.prepare('INSERT INTO notices (user_id, kind, body, link, created_at) VALUES (?,?,?,?,?)')
    .bind(userId, kind, body, link, nowISO()).run();
}

// 뱃지 지급 — 새로 받았으면 뱃지 정보를, 이미 있으면 null 을 돌려준다
export async function giveBadge(DB, userId, key) {
  const b = BADGE_MAP[key];
  if (!b || !userId) return null;
  const r = await DB.prepare('INSERT OR IGNORE INTO badges (user_id, badge, created_at) VALUES (?,?,?)').bind(userId, key, nowISO()).run();
  if (r.meta && r.meta.changes) {
    await notify(DB, userId, `${b.icon} '${b.name}' 배지를 받았어요. ${b.desc}`, '/mypage/#badges', 'badge');
    return { key, name: b.name, emoji: b.icon };
  }
  return null;
}

// 점수 적립 — 하루 한도를 넘으면 0점. 반환: { pt, label, levelUp, badges }
export async function award(DB, userId, action, { pt = null, memo = null } = {}) {
  const rule = POINTS[action];
  const res = { pt: 0, label: rule ? rule.label : '', levelUp: null, badges: [] };
  if (!rule || !userId) return res;
  const add = pt != null ? pt : rule.pt;
  if (!add) return res;
  const { day } = kst();
  if (rule.daily) {
    const r = await DB.prepare('SELECT COUNT(*) AS n FROM point_log WHERE user_id = ? AND day = ? AND action = ?').bind(userId, day, action).first();
    if ((r?.n || 0) >= rule.daily) return res;
  }
  const before = await DB.prepare('SELECT points, level FROM users WHERE id = ?').bind(userId).first();
  if (!before) return res;
  const after = Math.max(0, before.points + add);
  const lv = levelOf(after);
  await DB.batch([
    DB.prepare('INSERT INTO point_log (user_id, action, pt, memo, day, created_at) VALUES (?,?,?,?,?,?)').bind(userId, action, add, memo, day, nowISO()),
    DB.prepare('UPDATE users SET points = ?, level = ? WHERE id = ?').bind(after, lv.lv, userId),
  ]);
  res.pt = add;
  if (lv.lv > before.level) {
    res.levelUp = lv.name;
    await notify(DB, userId, `축하합니다! '${lv.name}' 등급으로 올랐어요. (Lv.${lv.lv})`, '/mypage/', 'level');
    for (const [min, key] of [[3, 'lead'], [5, 'manager'], [6, 'master']]) {
      if (lv.lv >= min) { const b = await giveBadge(DB, userId, key); if (b) res.badges.push(b); }
    }
  }
  return res;
}

// 활동 수치를 보고 뱃지를 확인 — 새로 받은 뱃지 목록을 돌려준다
export async function checkBadges(DB, userId) {
  const u = await DB.prepare('SELECT posts, comments, accepted, streak, quiz FROM users WHERE id = ?').bind(userId).first();
  if (!u) return [];
  const want = [];
  if (u.posts >= 1) want.push('first_post');
  if (u.posts >= 10) want.push('posts10');
  if (u.comments >= 50) want.push('comments50');
  if (u.accepted >= 3) want.push('solver');
  if (u.streak >= 7) want.push('streak7');
  if (u.streak >= 30) want.push('streak30');
  if (u.quiz >= 7) want.push('quiz7');
  const got = [];
  for (const k of want) { const b = await giveBadge(DB, userId, k); if (b) got.push(b); }
  return got;
}

// 한 요청 안에서 생긴 적립·승급·뱃지를 모아 응답에 싣는다
export function rewards() {
  const bag = { awarded: [], badges: [], levelUp: null };
  return {
    async award(DB, userId, action, opt) {
      const r = await award(DB, userId, action, opt);
      if (r.pt) bag.awarded.push({ pt: r.pt, label: r.label });
      if (r.levelUp) bag.levelUp = r.levelUp;
      bag.badges.push(...r.badges);
      return r.pt;
    },
    async badge(DB, userId, key) { const b = await giveBadge(DB, userId, key); if (b) bag.badges.push(b); return b; },
    async check(DB, userId) { bag.badges.push(...(await checkBadges(DB, userId))); },
    out() { return bag; },
  };
}

// 가입 직후 처리
export async function onSignup(DB, userId, R) {
  await R.award(DB, userId, 'signup');
  await R.badge(DB, userId, 'first_day');
  const r = await DB.prepare('SELECT COUNT(*) AS n FROM users').first();
  if ((r?.n || 0) <= 1000) await R.badge(DB, userId, 'early');
}
