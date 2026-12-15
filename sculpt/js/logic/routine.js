// 루틴 데이터를 다루는 순수 로직 (화면과 무관)
import { DEFAULT_ROUTINE, DEFAULT_SETTINGS } from '../config/routine.js';
import { getExercise, defaultDetail, evenSets } from './catalog.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export function makeId(prefix, now = Date.now()) {
  const d = new Date(now);
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  return `${prefix}-${stamp}-${Math.random().toString(36).slice(2, 6)}`;
}

const int = (v, d, lo = 1, hi = 99) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};

function normalizeSlot(s, dayKey, used) {
  let id = typeof s.id === 'string' && s.id ? s.id : `${dayKey}-${Math.random().toString(36).slice(2, 7)}`;
  while (used.has(id)) id = `${dayKey}-${Math.random().toString(36).slice(2, 7)}`;
  used.add(id);
  const lo = int(s.lo, 8, 1, 50);
  const hi = Math.max(lo, int(s.hi, 12, 1, 60));
  return {
    id,
    ex: String(s.ex || 'bench'),
    sets: int(s.sets, 3, 1, 12),
    lo,
    hi,
    alts: Array.isArray(s.alts) ? [...new Set(s.alts.filter((a) => typeof a === 'string' && a && a !== s.ex))] : [],
    memo: typeof s.memo === 'string' ? s.memo : '',
    badge: ['change', 'focus', 'add'].includes(s.badge) ? s.badge : '',
  };
}

// 저장된 루틴이 이상해도 앱이 깨지지 않게 정리
export function normalizeRoutine(r) {
  const src = r && Array.isArray(r.days) && r.days.length ? r : DEFAULT_ROUTINE;
  const used = new Set();
  const keys = new Set();
  const days = [];
  for (const d of src.days) {
    if (!d || typeof d.key !== 'string' || keys.has(d.key)) continue;
    keys.add(d.key);
    const groups = (Array.isArray(d.groups) ? d.groups : [])
      .map((g) => (Array.isArray(g) ? g : []).filter(Boolean).map((s) => normalizeSlot(s, d.key, used)))
      .filter((g) => g.length);
    days.push({ key: d.key, title: String(d.title || `${d.key}일`), sub: String(d.sub || ''), groups });
  }
  if (!days.length) return normalizeRoutine(DEFAULT_ROUTINE);
  const out = { version: 2, days, customExercises: { ...(src.customExercises || {}) } };
  if (src.name) out.name = String(src.name);
  if (src.presetId) out.presetId = String(src.presetId);
  return out;
}

export function defaultRoutine() {
  return normalizeRoutine(clone(DEFAULT_ROUTINE));
}

export function dayKeys(routine) {
  return routine.days.map((d) => d.key);
}

export function getDay(routine, key) {
  return routine.days.find((d) => d.key === key) || null;
}

export function nextDayKey(routine, key) {
  const keys = dayKeys(routine);
  const i = keys.indexOf(key);
  return keys[(i + 1) % keys.length] || keys[0];
}

export function dayIndex(routine, key) {
  return Math.max(0, dayKeys(routine).indexOf(key));
}

export function dayPlan(routine, key) {
  const d = getDay(routine, key);
  return d ? clone(d.groups) : [];
}

// 진행 중·지난 세션의 계획 (세션에 저장된 스냅샷이 우선 → 루틴을 바꿔도 지난 기록이 안 깨짐)
export function planOf(session, routine) {
  if (session && Array.isArray(session.plan) && session.plan.length) return session.plan;
  // 예전 형식 세션: 현재 루틴에서 같은 id의 칸을 찾아 맞춤
  const groups = dayPlan(routine, session.dayKey);
  const ids = new Set(groups.flat().map((s) => s.id));
  const extra = Object.keys(session.entries || {}).filter((id) => !ids.has(id))
    .map((id) => [{ id, ex: session.entries[id].ex, sets: session.entries[id].sets.length, lo: 1, hi: 20, alts: [], memo: '' }]);
  return [...groups.filter((g) => g.some((s) => session.entries && session.entries[s.id])), ...extra];
}

export function restSecondsFor(slot, exId, inSuperset, settings) {
  const rest = { ...DEFAULT_SETTINGS.rest, ...((settings && settings.rest) || {}) };
  const ex = getExercise(exId);
  if (inSuperset) return rest.superset;
  if (ex.fixed) return rest.main;
  if (ex.iso) return rest.iso;
  return rest.normal;
}

// 예상 운동 시간 (분): 세트마다 수행 40초 + 휴식, 준비 운동 5분
export function estimateMinutes(groups, settings) {
  let sec = 0;
  for (const g of groups) {
    const ss = g.length > 1;
    for (const s of g) sec += s.sets * (40 + restSecondsFor(s, s.ex, ss, settings));
  }
  return Math.round(sec / 60 + 5);
}

export function buildSession({ routine, dayKey, gymId, weekItem = '', now = Date.now(), id }) {
  const plan = dayPlan(routine, dayKey);
  const day = getDay(routine, dayKey);
  const entries = {};
  for (const slot of plan.flat()) {
    entries[slot.id] = {
      ex: slot.ex,
      detail: defaultDetail(slot.ex),
      sets: Array.from({ length: evenSets(slot.ex, slot.sets) }, () => ({ w: null, r: null, done: false })),
    };
  }
  return {
    id: id || makeId('s', now),
    schemaVersion: 2,
    dayKey,
    dayTitle: day ? day.title : dayKey,
    gymId: gymId || '',
    weekItem,
    status: 'active',
    startedAt: now,
    endedAt: null,
    plan,
    entries,
  };
}

// 휴식 타이머의 "다음:" 표시용
export function nextUp(session, groups, slotId) {
  const flat = groups.flat();
  const gi = groups.findIndex((g) => g.some((s) => s.id === slotId));
  if (gi < 0) return null;
  const group = groups[gi];
  const remaining = (s) => (session.entries[s.id]?.sets || []).filter((x) => !x.done).length;
  if (group.length > 1) {
    const idx = group.findIndex((s) => s.id === slotId);
    for (let k = 1; k <= group.length; k++) {
      const cand = group[(idx + k) % group.length];
      if (remaining(cand) > 0) return cand;
    }
  } else if (remaining(group[0]) > 0) {
    return group[0];
  }
  const lastIdx = flat.findIndex((s) => s.id === group[group.length - 1].id);
  for (const s of flat.slice(lastIdx + 1)) if (remaining(s) > 0) return s;
  return null;
}
