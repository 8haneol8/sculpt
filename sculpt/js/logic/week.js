// 주차 계획: 이번 주에 할 블록(날짜) 목록과 완료 여부
// - 기본은 루틴 순서 그대로 (A → B → C → D)
// - 순서 바꾸기, 같은 블록 한 번 더 넣기, 빼기 가능
// - 다 하지 않아도 언제든 새 주차로 넘어갈 수 있음
const uid = () => Math.random().toString(36).slice(2, 9);

export function newWeek(routine, no = 1, now = Date.now()) {
  return { no, startedAt: now, items: routine.days.map((d) => ({ u: uid(), key: d.key, done: '' })) };
}

export function normalizeWeek(week, routine) {
  const keys = new Set(routine.days.map((d) => d.key));
  if (!week || !Array.isArray(week.items)) return newWeek(routine, 1);
  const seen = new Set();
  const items = week.items
    .filter((i) => i && keys.has(i.key))
    .map((i) => {
      let u = typeof i.u === 'string' && i.u ? i.u : uid();
      while (seen.has(u)) u = uid();
      seen.add(u);
      return { u, key: i.key, done: i.done ? String(i.done) : '' };
    });
  if (!items.length) return newWeek(routine, (Number(week.no) || 0) + 1);
  return { no: Number(week.no) || 1, startedAt: week.startedAt || Date.now(), items };
}

export function nextItem(week) {
  return week.items.find((i) => !i.done) || null;
}

export function doneCount(week) {
  return week.items.filter((i) => i.done).length;
}

export function isComplete(week) {
  return week.items.length > 0 && week.items.every((i) => i.done);
}

const copy = (w) => ({ ...w, items: w.items.map((i) => ({ ...i })) });

export function moveItem(week, u, dir) {
  const w = copy(week);
  const i = w.items.findIndex((x) => x.u === u);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= w.items.length) return week;
  [w.items[i], w.items[j]] = [w.items[j], w.items[i]];
  return w;
}

export function removeItem(week, u) {
  const w = copy(week);
  w.items = w.items.filter((x) => x.u !== u || x.done);
  return w;
}

export function addItem(week, key) {
  const w = copy(week);
  w.items.push({ u: uid(), key, done: '' });
  return w;
}

export function markDone(week, u, sessionId) {
  const w = copy(week);
  const it = w.items.find((x) => x.u === u);
  if (it) it.done = sessionId;
  return w;
}

// 진행 중 세션이 지워지면 완료 표시도 되돌림
export function unmarkSession(week, sessionId) {
  const w = copy(week);
  for (const it of w.items) if (it.done === sessionId) it.done = '';
  return w;
}
