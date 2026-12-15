// 기록 계산: 1회 최대 무게 추정, 종목별 기록, 최고 기록, 주간 세트 수
import { GYM_SPECIFIC_EQUIP, MUSCLE_GROUPS } from '../config/routine.js';
import { getExercise } from './catalog.js';

// 1RM 추정 (Epley). 반복이 너무 많으면 부정확해서 15회로 제한
export function e1rm(w, r) {
  if (!(w > 0) || !(r > 0)) return 0;
  if (r === 1) return w;
  return w * (1 + Math.min(r, 15) / 30);
}

// 맨몸 종목(턱걸이·딥스 등)은 무게 칸이 '추가 중량' (어시스트면 음수)
// 체중을 설정해두면 체중 + 추가 중량을 실제 부하로 계산
let bodyweight = 0;
export function setBodyweight(kg) { bodyweight = Number(kg) > 0 ? Number(kg) : 0; }
export function getBodyweight() { return bodyweight; }

export function loadOf(exId, w) {
  const n = Number(w) || 0;
  return getExercise(exId).equip === 'bodyweight' && bodyweight > 0 ? bodyweight + n : n;
}

export function estOf(exId, w, r) {
  const ex = getExercise(exId);
  if (ex.timed || ex.cardio) return 0; // 시간·유산소 기록은 1RM 계산 안 함
  return e1rm(loadOf(exId, w), Number(r));
}

export function doneSets(entry) {
  return (entry?.sets || []).filter((s) => s.done && Number(s.r) > 0);
}

export function isGymSpecific(exId) {
  return GYM_SPECIFIC_EQUIP.includes(getExercise(exId).equip);
}

// 한 번의 기록(한 종목)을 요약: 점진적 과부하 비교에 쓰는 값들
export function summarize(exId, sets) {
  const list = (sets || []).map((x) => ({ w: Number(x.w) || 0, r: Number(x.r) || 0 })).filter((x) => x.r > 0);
  if (!list.length) return null;
  const top = Math.max(...list.map((x) => x.w));
  const ests = list.map((x) => estOf(exId, x.w, x.r));
  return {
    topWeight: top,
    repsAtTop: list.filter((x) => Math.abs(x.w - top) < 1e-9).reduce((a, x) => a + x.r, 0),
    totalReps: list.reduce((a, x) => a + x.r, 0),
    avgE1rm: ests.reduce((a, v) => a + v, 0) / list.length,
    bestE1rm: Math.max(...ests),
    volume: (getExercise(exId).timed || getExercise(exId).cardio) ? 0 : list.reduce((a, x) => a + Math.max(0, loadOf(exId, x.w)) * x.r, 0),
    n: list.length,
  };
}

// 점진적 과부하: 지난번과 비교해 어떻게 늘었는지 (PR이 아니어도 '성장'은 잡아냄)
// 1) 최고 무게가 올랐다 → weight
// 2) 최고 무게가 같고, 그 무게로 한 총 횟수가 늘었다 → reps (예: 마지막 세트 +1~2회)
// 3) 최고 무게·횟수는 같고 가벼운 세트까지 합친 총 횟수가 늘었다 → reps
// 4) 그 외 세트 평균 추정 1RM이 올랐다 → avg
// 최고 무게를 낮춘 날은 비교하지 않음 (디로딩·컨디션 조절)
export function overloadOf(exId, cur, prev) {
  if (!cur || !prev) return null;
  const ex = getExercise(exId);
  if (ex.power || ex.id === 'dyn_warmup') return null;
  const unit = ex.timed ? '초' : '회';
  if (ex.cardio || ex.group === 'mobility') return null;
  const r1 = (v) => Math.round(v * 10) / 10;
  const bw = ex.equip === 'bodyweight';
  if (cur.topWeight > prev.topWeight + 1e-9) {
    const d = r1(cur.topWeight - prev.topWeight);
    const text = bw && prev.topWeight < 0 ? `어시스트 ${d}kg 줄임` : `무게 +${d}kg`;
    return { kind: 'weight', d, text };
  }
  if (cur.topWeight < prev.topWeight - 1e-9) return null;
  const dr = cur.repsAtTop - prev.repsAtTop;
  const wName = bw && Math.abs(cur.topWeight) < 1e-9 ? '맨몸' : `${r1(cur.topWeight)}kg`;
  if (dr > 0) return { kind: 'reps', d: dr, text: `${wName} 총 ${prev.repsAtTop}→${cur.repsAtTop}${unit}` };
  if (dr < 0) return null;
  const dt = cur.totalReps - prev.totalReps;
  if (dt > 0) return { kind: 'reps', d: dt, text: `총 ${prev.totalReps}→${cur.totalReps}${unit}` };
  const da = r1(cur.avgE1rm - prev.avgE1rm);
  if (da >= 0.5) return { kind: 'avg', d: da, text: `세트 평균 1RM +${da}kg` };
  return null;
}

// 세션 안에서 지난번보다 성장한 종목 목록
export function sessionOverloads(sessions, session) {
  const out = [];
  for (const [slotId, entry] of Object.entries(session.entries || {})) {
    const cur = summarize(entry.ex, doneSets(entry));
    if (!cur) continue;
    const hist = exerciseHistory(sessions, entry.ex, { gymId: session.gymId, excludeId: session.id })
      .filter((h) => (h.date || 0) < (session.startedAt || Infinity));
    const ov = overloadOf(entry.ex, cur, hist[hist.length - 1]);
    if (ov) out.push({ slotId, ex: entry.ex, ...ov });
  }
  return out;
}

// 완료된 세션만, 오래된 순
export function finishedSessions(sessions) {
  return Object.values(sessions || {})
    .filter((s) => s && s.status === 'done')
    .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
}

// 한 종목의 세션별 기록 (머신·케이블은 같은 헬스장 기록만)
export function exerciseHistory(sessions, exId, { gymId = null, excludeId = null, includeActive = false } = {}) {
  const gymFilter = isGymSpecific(exId) && gymId ? gymId : null;
  const list = Object.values(sessions || {})
    .filter((s) => s && (s.status === 'done' || (includeActive && s.status === 'active')))
    .filter((s) => s.id !== excludeId)
    .filter((s) => !gymFilter || s.gymId === gymFilter)
    .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
  const out = [];
  for (const s of list) {
    for (const [slotId, entry] of Object.entries(s.entries || {})) {
      if (entry.ex !== exId) continue;
      const sets = doneSets(entry).map((x) => ({ w: Number(x.w) || 0, r: Number(x.r) || 0 }));
      if (!sets.length) continue;
      out.push({
        sessionId: s.id,
        slotId,
        date: s.startedAt,
        gymId: s.gymId,
        sets,
        detail: entry.detail || '',
        note: entry.note || '',
        ...summarize(exId, sets),
      });
    }
  }
  return out;
}

export function bestOf(history) {
  let weight = -Infinity, est = 0;
  for (const h of history) {
    weight = Math.max(weight, h.topWeight);
    est = Math.max(est, h.bestE1rm);
  }
  return { weight, e1rm: est, n: history.length };
}

export function addToBest(best, exId, set) {
  if (!set || !set.done) return best;
  return { weight: Math.max(best.weight, Number(set.w) || 0), e1rm: Math.max(best.e1rm, estOf(exId, set.w, set.r)), n: (best.n || 0) + 1 };
}

// 이번 세트가 최고 기록인지 (이전 기록이 있을 때만)
export function setIsPR(set, prevBest, exId) {
  if (!set || !set.done) return false;
  const w = Number(set.w) || 0, r = Number(set.r) || 0;
  if (!(r > 0)) return false;
  if (!prevBest || !prevBest.n) return false; // 첫 기록은 PR 아님
  return w > prevBest.weight + 1e-9 || estOf(exId, w, r) > prevBest.e1rm + 0.01;
}

// 한 번의 운동(한 종목) 안에서 PR 세트 고르기
// - 1RM PR: 그날 추정 1RM이 가장 높은 세트가 이전 최고 1RM을 넘을 때
// - 무게 PR: 그날 가장 무거운 세트가 이전 최고 무게를 넘을 때
// 같은 세트면 'both' 하나만. 첫 기록(이전 기록 없음)은 PR 아님.
// sets: [{w, r, done?}] — done이 false인 세트는 제외. 돌려주는 i는 sets 안의 위치
export function entryPRs(sets, prevBest, exId) {
  if (!prevBest || !prevBest.n) return [];
  let eI = -1, eV = -Infinity, wI = -1, wV = -Infinity, wE = -Infinity;
  (sets || []).forEach((s, i) => {
    if (!s || s.done === false) return;
    const w = Number(s.w) || 0, r = Number(s.r) || 0;
    if (!(r > 0)) return;
    const est = estOf(exId, w, r);
    if (est > eV + 1e-9) { eV = est; eI = i; }
    if (w > wV + 1e-9 || (Math.abs(w - wV) < 1e-9 && est > wE + 1e-9)) { wV = w; wI = i; wE = est; }
  });
  const out = [];
  const eOk = eI >= 0 && eV > prevBest.e1rm + 0.01;
  const wOk = wI >= 0 && wV > prevBest.weight + 1e-9;
  if (eOk && wOk && eI === wI) out.push({ i: eI, kind: 'both' });
  else {
    if (wOk) out.push({ i: wI, kind: 'weight' });
    if (eOk) out.push({ i: eI, kind: 'e1rm' });
  }
  return out.sort((a, b) => a.i - b.i);
}

export const PR_LABEL = { both: 'PR', weight: '무게 PR', e1rm: '1RM PR' };

// 세션 안에서 최고 기록 세트 목록 (i는 완료 세트 목록 안의 위치)
export function sessionPRs(sessions, session) {
  const prs = [];
  for (const [slotId, entry] of Object.entries(session.entries || {})) {
    const hist = exerciseHistory(sessions, entry.ex, { gymId: session.gymId, excludeId: session.id })
      .filter((h) => (h.date || 0) < (session.startedAt || Infinity));
    const sets = doneSets(entry);
    for (const p of entryPRs(sets, bestOf(hist), entry.ex)) {
      prs.push({ slotId, ex: entry.ex, w: Number(sets[p.i].w), r: Number(sets[p.i].r), i: p.i, kind: p.kind });
    }
  }
  return prs;
}

export function sessionSummary(session) {
  let sets = 0, volume = 0;
  for (const entry of Object.values(session.entries || {})) {
    for (const s of doneSets(entry)) {
      sets += 1;
      { const e0 = getExercise(entry.ex); if (!e0.timed && !e0.cardio) volume += Math.max(0, loadOf(entry.ex, s.w)) * (Number(s.r) || 0); }
    }
  }
  const minutes = session.endedAt != null && session.startedAt != null ? Math.round((session.endedAt - session.startedAt) / 60000) : null;
  return { sets, volume: Math.round(volume), minutes };
}

// 최근 days일 동안 부위별 완료 세트 수
export function weeklyVolume(sessions, { now = Date.now(), days = 7 } = {}) {
  const since = now - days * 86400000;
  const out = Object.fromEntries(Object.keys(MUSCLE_GROUPS).map((k) => [k, 0]));
  for (const s of Object.values(sessions || {})) {
    if (!s || (s.startedAt || 0) < since) continue;
    for (const entry of Object.values(s.entries || {})) {
      const g = getExercise(entry.ex).group;
      if (g && g in out) out[g] += doneSets(entry).length;
    }
  }
  return out;
}

// 기록이 있는 종목 목록 (★ 먼저, 그다음 최근 순)
export function loggedExercises(sessions) {
  const last = {};
  for (const s of Object.values(sessions || {})) {
    if (!s || s.status !== 'done') continue;
    for (const entry of Object.values(s.entries || {})) {
      if (doneSets(entry).length) last[entry.ex] = Math.max(last[entry.ex] || 0, s.startedAt || 0);
    }
  }
  return Object.keys(last).sort((a, b) => {
    const fa = getExercise(a).fixed ? 1 : 0, fb = getExercise(b).fixed ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return last[b] - last[a];
  });
}
