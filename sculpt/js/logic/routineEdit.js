// 루틴 편집 동작 (모두 새 루틴 객체를 돌려주는 순수 함수)
import { normalizeRoutine, makeId } from './routine.js';
import { exDefaults } from './catalog.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

function withDay(routine, key, fn) {
  const r = clone(routine);
  const d = r.days.find((x) => x.key === key);
  if (d) fn(d, r);
  return normalizeRoutine(r);
}

function locate(day, slotId) {
  for (let gi = 0; gi < day.groups.length; gi++) {
    const si = day.groups[gi].findIndex((s) => s.id === slotId);
    if (si >= 0) return { gi, si };
  }
  return null;
}

export function nextFreeKey(routine) {
  const used = new Set(routine.days.map((d) => d.key));
  for (let c = 65; c < 91; c++) {
    const k = String.fromCharCode(c);
    if (!used.has(k)) return k;
  }
  return 'X' + Math.random().toString(36).slice(2, 4);
}

export function addDay(routine) {
  const r = clone(routine);
  const key = nextFreeKey(r);
  r.days.push({ key, title: `${key}일`, sub: '', groups: [] });
  return { routine: normalizeRoutine(r), key };
}

export function removeDay(routine, key) {
  const r = clone(routine);
  if (r.days.length <= 1) return routine;
  r.days = r.days.filter((d) => d.key !== key);
  return normalizeRoutine(r);
}

export function moveDay(routine, key, dir) {
  const r = clone(routine);
  const i = r.days.findIndex((d) => d.key === key);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= r.days.length) return routine;
  [r.days[i], r.days[j]] = [r.days[j], r.days[i]];
  return normalizeRoutine(r);
}

export function updateDay(routine, key, fields) {
  return withDay(routine, key, (d) => {
    if (typeof fields.title === 'string') d.title = fields.title.trim() || d.title;
    if (typeof fields.sub === 'string') d.sub = fields.sub.trim();
  });
}

export function addSlot(routine, key, exId, opts = {}) {
  const def = exDefaults(exId);
  const sets = opts.sets ?? def.sets, lo = opts.lo ?? def.lo, hi = opts.hi ?? def.hi;
  return withDay(routine, key, (d) => {
    d.groups.push([{ id: `${key}-${makeId('x').slice(-4)}${Math.random().toString(36).slice(2, 4)}`, ex: exId, sets, lo, hi, alts: [], memo: '' }]);
  });
}

export function removeSlot(routine, key, slotId) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    d.groups[p.gi].splice(p.si, 1);
    d.groups = d.groups.filter((g) => g.length);
  });
}

export function updateSlot(routine, key, slotId, fields) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    const s = d.groups[p.gi][p.si];
    Object.assign(s, fields);
    if (fields.ex) s.alts = (s.alts || []).filter((a) => a !== fields.ex);
    if (s.hi < s.lo) s.hi = s.lo;
  });
}

// 종목 칸(슈퍼세트면 묶음 전체)을 위/아래로
export function moveGroup(routine, key, slotId, dir) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    const j = p.gi + dir;
    if (j < 0 || j >= d.groups.length) return;
    [d.groups[p.gi], d.groups[j]] = [d.groups[j], d.groups[p.gi]];
  });
}

// 슈퍼세트 안에서 순서 바꾸기
export function swapInGroup(routine, key, slotId) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    const g = d.groups[p.gi];
    if (g.length < 2) return;
    const j = (p.si + 1) % g.length;
    [g[p.si], g[j]] = [g[j], g[p.si]];
  });
}

// 다음 칸과 슈퍼세트로 묶기
export function linkWithNext(routine, key, slotId) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p || p.gi >= d.groups.length - 1) return;
    d.groups[p.gi] = [...d.groups[p.gi], ...d.groups[p.gi + 1]];
    d.groups.splice(p.gi + 1, 1);
  });
}

// 슈퍼세트 풀기 (각각 따로)
export function unlink(routine, key, slotId) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    const g = d.groups[p.gi];
    d.groups.splice(p.gi, 1, ...g.map((s) => [s]));
  });
}

export function addAlt(routine, key, slotId, exId) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    const s = d.groups[p.gi][p.si];
    if (exId !== s.ex && !(s.alts || []).includes(exId)) s.alts = [...(s.alts || []), exId];
  });
}

export function removeAlt(routine, key, slotId, exId) {
  return withDay(routine, key, (d) => {
    const p = locate(d, slotId);
    if (!p) return;
    const s = d.groups[p.gi][p.si];
    s.alts = (s.alts || []).filter((a) => a !== exId);
  });
}

export function addCustomExercise(routine, ex) {
  const r = clone(routine);
  const id = 'c_' + Math.random().toString(36).slice(2, 9);
  r.customExercises = { ...(r.customExercises || {}), [id]: ex };
  return { routine: normalizeRoutine(r), id };
}

export function removeCustomExercise(routine, id) {
  const r = clone(routine);
  const inUse = r.days.some((d) => d.groups.flat().some((s) => s.ex === id));
  if (inUse) return { routine, removed: false };
  for (const d of r.days) for (const g of d.groups) for (const s of g) s.alts = (s.alts || []).filter((a) => a !== id);
  delete r.customExercises[id];
  return { routine: normalizeRoutine(r), removed: true };
}
