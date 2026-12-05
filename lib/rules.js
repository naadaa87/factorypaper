// 공장백서 — 활동 점수·등급·뱃지 규칙 (서버 API와 안내 페이지가 함께 씁니다)
// 숫자를 바꾸면 /levels 안내 페이지와 실제 적립이 함께 바뀝니다.

// 활동별 적립 점수와 하루 한도(회)
export const POINTS = {
  signup:        { pt: 100, daily: 0,  label: '회원가입' },
  profile:       { pt: 30,  daily: 0,  label: '프로필 완성 (1회)' },
  attend:        { pt: 5,   daily: 1,  label: '출석 체크' },
  attend_week:   { pt: 30,  daily: 1,  label: '7일 연속 출석 보너스' },
  attend_month:  { pt: 150, daily: 1,  label: '30일 연속 출석 보너스' },
  post:          { pt: 20,  daily: 5,  label: '게시글 작성' },
  comment:       { pt: 5,   daily: 20, label: '댓글 작성' },
  like_received: { pt: 3,   daily: 30, label: '내 글이 추천받음' },
  accepted:      { pt: 50,  daily: 10, label: '내 답변이 채택됨' },
  accept_give:   { pt: 10,  daily: 5,  label: '답변 채택하기' },
  request:       { pt: 30,  daily: 2,  label: '공장 찾기 의뢰' },
  listing:       { pt: 50,  daily: 3,  label: '공실·매물 정보 등록' },
  correction:    { pt: 20,  daily: 5,  label: '공장 정보 정정 제보 (승인 시)' },
  calc:          { pt: 2,   daily: 3,  label: '업종 조건 계산기 사용' },
  quiz:          { pt: 10,  daily: 1,  label: '오늘의 공장 퀴즈 정답' },
  admin:         { pt: 0,   daily: 0,  label: '운영자 지급·조정' },
};

// 등급: 누적 점수 기준 (제조 현장의 직급을 빌려 왔습니다)
export const LEVELS = [
  { lv: 1, key: 'apprentice', name: '견습생',   min: 0,     color: '#94A3B8', perk: '게시판 읽기·쓰기, 공장 찾기 의뢰' },
  { lv: 2, key: 'worker',     name: '기능공',   min: 200,   color: '#64748B', perk: '댓글 하루 한도 +10' },
  { lv: 3, key: 'lead',       name: '반장',     min: 600,   color: '#0EA5E9', perk: '공장 Q&A 답변에 반장 표시' },
  { lv: 4, key: 'chief',      name: '주임',     min: 1500,  color: '#2563EB', perk: '공실 정보 등록 시 우선 검토' },
  { lv: 5, key: 'manager',    name: '공장장',   min: 3500,  color: '#1E3A8A', perk: '검증 리포트 상담 우선 배정' },
  { lv: 6, key: 'master',     name: '명장',     min: 8000,  color: '#F26B1D', perk: '명예의 전당 등재, 운영 자문단 초대' },
];

export function levelOf(points) {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) cur = l;
  const next = LEVELS.find((l) => l.min > points) || null;
  const progress = next ? Math.round(((points - cur.min) / (next.min - cur.min)) * 100) : 100;
  return { ...cur, next: next ? { lv: next.lv, name: next.name, min: next.min, need: next.min - points } : null, progress };
}

// 뱃지: 조건을 만족하면 자동으로 지급됩니다
export const BADGES = [
  { key: 'first_day',   icon: '🔑', name: '첫 출근',       desc: '공장백서에 가입했어요' },
  { key: 'profile',     icon: '🪪', name: '명찰 착용',     desc: '프로필을 모두 채웠어요' },
  { key: 'streak7',     icon: '📅', name: '주간 개근',     desc: '7일 연속 출석했어요' },
  { key: 'streak30',    icon: '🏅', name: '월간 개근',     desc: '30일 연속 출석했어요' },
  { key: 'first_post',  icon: '✏️', name: '첫 작업일지',   desc: '첫 게시글을 남겼어요' },
  { key: 'posts10',     icon: '📚', name: '기록왕',        desc: '게시글 10개를 남겼어요' },
  { key: 'comments50',  icon: '💬', name: '현장 소통왕',   desc: '댓글 50개를 남겼어요' },
  { key: 'solver',      icon: '🛠️', name: '해결사',        desc: '답변이 3번 채택됐어요' },
  { key: 'popular',     icon: '🔥', name: '인기 작업자',   desc: '추천 10개를 받은 글이 있어요' },
  { key: 'requester',   icon: '🏭', name: '공장 탐색가',   desc: '공장 찾기를 의뢰했어요' },
  { key: 'lister',      icon: '📍', name: '공실 제보자',   desc: '공실·매물 정보를 등록했어요' },
  { key: 'corrector',   icon: '🔍', name: '정보 지킴이',   desc: '공장 정보 정정 제보가 승인됐어요' },
  { key: 'calc',        icon: '🧮', name: '조건 분석가',   desc: '업종 조건 계산기를 써 봤어요' },
  { key: 'quiz7',       icon: '🧠', name: '공장 박사',     desc: '공장 퀴즈를 7번 맞혔어요' },
  { key: 'lead',        icon: '🦺', name: '반장 승진',     desc: '반장 등급에 올랐어요' },
  { key: 'manager',     icon: '🎖️', name: '공장장 승진',   desc: '공장장 등급에 올랐어요' },
  { key: 'master',      icon: '👑', name: '명장',          desc: '최고 등급 명장에 올랐어요' },
  { key: 'early',       icon: '🌅', name: '초기 멤버',     desc: '공장백서 첫 1,000명 안에 가입했어요' },
];

// 게시판
export const BOARDS = [
  { key: 'notice', name: '공지사항',        desc: '공장백서 운영 소식',                       adminOnly: true },
  { key: 'qna',    name: '공장 Q&A',        desc: '공장 구하기·계약·인허가·설비 질문과 답변', accept: true },
  { key: 'review', name: '입주·계약 후기',  desc: '공장을 구하고 입주하며 겪은 일' },
  { key: 'tip',    name: '현장 노하우',     desc: '전력·층고·하역·환경 등 실무 팁' },
  { key: 'policy', name: '지원사업·정책',   desc: '공장 설립·이전 관련 지원사업과 제도' },
  { key: 'free',   name: '자유게시판',      desc: '제조인들의 자유로운 이야기' },
];
export const BOARD_KEYS = new Set(BOARDS.map((b) => b.key));

// 회원 유형
export const MEMBER_TYPES = [
  { key: 'seeker',  name: '공장을 찾는 기업·창업자' },
  { key: 'owner',   name: '공장주·건물주' },
  { key: 'agent',   name: '공인중개사' },
  { key: 'expert',  name: '전문가 (행정사·설비·환경 등)' },
  { key: 'etc',     name: '기타' },
];
