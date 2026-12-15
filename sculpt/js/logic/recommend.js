// =============================================================
// 오늘 추천 · 훈련 통계
// - routineWeekly: 루틴 한 바퀴(순환 1번)의 부위별 세트
// - recommendBlock: 이번 주차 남은 블록 중 오늘 하기 좋은 블록
//   (최근 7일 부족한 부위는 +, 최근 48시간 안에 한 부위는 −)
// - trainingStats: 기록 시작일·운동한 날·순환 수·디로딩 시점
// =============================================================
import { MUSCLE_GROUPS } from '../config/routine.js';
import { getExercise } from './catalog.js';
import { doneSets, finishedSessions } from './stats.js';

const DAY = 86400000;
const GROUPS = Object.keys(MUSCLE_GROUPS).filter((k) => MUSCLE_GROUPS[k].target !== null);

export function daySets(day) {
  const out = {};
  for (const g of day.groups || []) {
    for (const s of g) {
      const grp = getExercise(s.ex).group;
      out[grp] = (out[grp] || 0) + (Number(s.sets) || 0);
    }
  }
  return out;
}

export function routineWeekly(routine) {
  const out = {};
  for (const d of routine.days || []) {
    for (const [g, n] of Object.entries(daySets(d))) out[g] = (out[g] || 0) + n;
  }
  return out;
}

// 부위별: 최근 N일 완료 세트, 마지막으로 한 시각
export function recentLoad(sessions, now = Date.now(), days = 7) {
  const vol = {};
  const last = {};
  for (const s of Object.values(sessions || {})) {
    if (!s || s.status !== 'done') continue;
    const t = s.startedAt || 0;
    for (const e of Object.values(s.entries || {})) {
      const n = doneSets(e).length;
      if (!n) continue;
      const g = getExercise(e.ex).group;
      if (t >= now - days * DAY) vol[g] = (vol[g] || 0) + n;
      last[g] = Math.max(last[g] || 0, t);
    }
  }
  return { vol, last };
}

export function recommendBlock({ routine, week, sessions, now = Date.now() }) {
  const target = routineWeekly(routine);
  const { vol, last } = recentLoad(sessions, now);
  const seen = new Set();
  const cands = week.items.filter((it) => !it.done && !seen.has(it.key) && seen.add(it.key));
  if (!cands.length) return null;
  const nextU = cands[0].u;
  const need = {};
  for (const g of GROUPS) {
    const t = target[g] || 0;
    need[g] = t > 0 ? Math.max(0, Math.min(1, (t - (vol[g] || 0)) / t)) : 0;
  }
  // 피로: 48시간 안에 한 세트 수 × 경과 시간 (24h 안 1, 48h 안 0.5) — 6세트 이상이면 최대
  const fatigue = {};
  for (const s of Object.values(sessions || {})) {
    if (!s || s.status !== 'done') continue;
    const h = (now - (s.startedAt || 0)) / 3600000;
    if (h < 0 || h >= 48) continue;
    const f = h < 24 ? 1 : 0.5;
    const per = {};
    for (const e of Object.values(s.entries || {})) {
      const g = getExercise(e.ex).group;
      per[g] = (per[g] || 0) + doneSets(e).length;
    }
    for (const [g, n] of Object.entries(per)) fatigue[g] = Math.max(fatigue[g] || 0, f * Math.min(1, n / 6));
  }
  const scored = cands.map((it) => {
    const day = (routine.days || []).find((d) => d.key === it.key);
    if (!day) return null;
    const sets = daySets(day);
    let score = it.u === nextU ? 0.5 : 0;
    for (const [g, n] of Object.entries(sets)) score += n * ((need[g] || 0) - (fatigue[g] || 0));
    return { item: it, day, sets, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
  if (!scored.length) return null;
  const best = scored[0];

  const reasons = [];
  const label = (gs) => gs.map((g) => MUSCLE_GROUPS[g].label).join('·');
  const main = Object.entries(best.sets).filter(([g]) => GROUPS.includes(g)).sort((a, b) => b[1] - a[1]);
  const short = main.filter(([g]) => need[g] >= 0.35).slice(0, 2)
    .map(([g]) => `${MUSCLE_GROUPS[g].label} ${vol[g] || 0}/${target[g]}`);
  if (short.length) reasons.push(`최근 7일 부족: ${short.join(', ')}세트`);
  const avoided = GROUPS.filter((g) => (fatigue[g] || 0) >= 0.5 && !best.sets[g]);
  if (avoided.length) reasons.push(`피한 부위: ${label(avoided)} (최근 이틀 안에 함)`);
  const overlap = main.filter(([g, n]) => (fatigue[g] || 0) >= 0.5 && n >= 3).map(([g]) => g);
  if (overlap.length) reasons.push(`겹치는 부위: ${label(overlap)} → 무게를 조금 낮춰서`);
  const rest = best.score < 0;
  if (rest) reasons.push('남은 블록이 모두 최근에 한 부위와 겹쳐요. 오늘은 쉬거나 AI 추천으로 겹치지 않게 짜보세요.');
  if (!reasons.length) reasons.push(best.item.u === nextU ? '순서대로 다음 블록이에요' : '남은 블록 중 회복 상태가 가장 좋아요');
  return { item: best.item, day: best.day, reasons, isNext: best.item.u === nextU, rest };
}

// 디로딩 기본 주기: 4주 쌓고 5주차에 디로딩
export const MESO_WEEKS = 4;

export function trainingStats({ sessions, routine, settings, now = Date.now() }) {
  const done = finishedSessions(sessions).filter((s) => Object.values(s.entries || {}).some((e) => doneSets(e).length));
  const blocks = (routine.days || []).length || 1;
  if (!done.length) return { sessions: 0 };
  const first = done[0].startedAt;
  const dayKey = (t) => new Date(t).toDateString();
  const days = new Set(done.map((s) => dayKey(s.startedAt)));
  const spanDays = Math.max(1, Math.floor((startOfDay(now) - startOfDay(first)) / DAY) + 1);
  const routineDone = done.filter((s) => s.weekItem && s.dayKey !== 'FREE').length;
  const freeDone = done.filter((s) => s.dayKey === 'FREE').length;
  const totalSets = done.reduce((a, s) => a + Object.values(s.entries || {}).reduce((b, e) => b + doneSets(e).length, 0), 0);
  const durs = done.filter((s) => s.endedAt && s.endedAt > s.startedAt).map((s) => (s.endedAt - s.startedAt) / 60000);
  const avgMin = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null;
  const perWeek = days.size / Math.max(1, spanDays / 7);

  const deload = settings.deload || null;
  const mesoStart = (deload && deload.endedAt) || settings.mesoStart || first;
  const mesoWeek = Math.floor((startOfDay(now) - startOfDay(mesoStart)) / (7 * DAY)) + 1;
  const deloadAt = startOfDay(mesoStart) + MESO_WEEKS * 7 * DAY;
  return {
    sessions: done.length,
    first,
    spanDays,
    workoutDays: days.size,
    perWeek: Math.round(perWeek * 10) / 10,
    rotations: Math.floor(routineDone / blocks),
    rotationBlocks: routineDone % blocks,
    blocks,
    freeDone,
    totalSets,
    avgMin,
    mesoStart,
    mesoWeek,
    deloadAt,
    deloadActive: !!(deload && deload.active),
  };
}

export function startOfDay(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
