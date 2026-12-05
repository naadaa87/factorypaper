// /api/quiz — 오늘의 공장 퀴즈 (하루 한 문제, 정답 시 10P)
import { db, json, fail, readJson, int, kst, nowISO, HttpError } from '../../lib/db.js';
import { currentUser, requireUser } from '../../lib/auth.js';
import { rewards } from '../../lib/points.js';
import { QUIZ } from '../../lib/quiz.js';

const today = () => { const { day } = kst(); const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400e3); return { day, i: n % QUIZ.length }; };

export async function onRequest({ request, env }) {
  try {
    const DB = await db(env);
    const { day, i } = today();
    const q = QUIZ[i];
    if (request.method === 'GET') {
      const u = await currentUser(DB, request);
      let done = null;
      if (u) {
        const r = await DB.prepare("SELECT memo FROM point_log WHERE user_id = ? AND day = ? AND action = 'quiz'").bind(u.id, day).first();
        const t = await DB.prepare("SELECT label FROM ev WHERE vid = ? AND day = ? AND type = 'quiz'").bind(`u${u.id}`, day).first();
        if (r || t) done = { correct: !!r, answer: q.a, explain: q.e };
      }
      return json({ ok: true, day, q: q.q, o: q.o, done, login: !!u, solved: u ? u.quiz : 0 });
    }
    const u = await requireUser(DB, request);
    const b = await readJson(request);
    const t = await DB.prepare("SELECT 1 FROM ev WHERE vid = ? AND day = ? AND type = 'quiz'").bind(`u${u.id}`, day).first();
    if (t) throw new HttpError(400, '오늘 퀴즈는 이미 풀었어요. 내일 새 문제가 나옵니다.');
    const pick = int(b.pick, 0, 9);
    const correct = pick === q.a;
    await DB.prepare("INSERT INTO ev (day, hour, vid, sid, path, type, label, lang, created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(day, kst().hour, `u${u.id}`, '', '/quiz/', 'quiz', correct ? 'correct' : 'wrong', 'ko', nowISO()).run();
    const R = rewards();
    if (correct) {
      await DB.prepare('UPDATE users SET quiz = quiz + 1 WHERE id = ?').bind(u.id).run();
      await R.award(DB, u.id, 'quiz', { memo: day });
      await R.check(DB, u.id);
    }
    return json({ ok: true, correct, answer: q.a, explain: q.e, ...R.out() });
  } catch (e) { return fail(e); }
}
