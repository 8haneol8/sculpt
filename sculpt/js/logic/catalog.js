// 종목 목록: 기본 종목 + 나만의 종목(루틴에 저장)
import { EXERCISES, REGIONS, MUSCLE_GROUPS } from '../config/routine.js';

let custom = {};
let overrides = {}; // 사용자가 종목별로 바꾼 설정 (app/exercises)

export function setCustomExercises(map) {
  custom = map && typeof map === 'object' ? map : {};
}

export function setOverrides(map) {
  overrides = map && typeof map === 'object' ? map : {};
}

export function getOverride(id) {
  return overrides[id] || {};
}

// 종목 설정에서 바꿀 수 있는 항목 (사진·설명은 따로 보관)
export const OVERRIDE_KEYS = ['sets', 'lo', 'hi', 'rest', 'uni', 'timed', 'details', 'detail', 'inc', 'comment', 'aiGuide', 'photo', 'video', 'aiTuned'];

export function getExercise(id) {
  const e = custom[id] || EXERCISES[id];
  if (!e) return { id, name: id, target: '', equip: 'machine', group: 'etc', region: 'none', inc: 2.5, missing: true };
  const o = overrides[id] || {};
  const ex = { id, inc: 2.5, region: 'none', ...e, custom: !!custom[id] };
  for (const k of ['uni', 'timed', 'details', 'detail', 'inc', 'comment', 'aiGuide', 'photo']) {
    if (o[k] !== undefined && o[k] !== null && o[k] !== '') ex[k] = o[k];
  }
  if (o.rest === 'main') { ex.fixed = true; ex.iso = false; } else if (o.rest === 'iso') { ex.fixed = false; ex.iso = true; } else if (o.rest === 'normal') { ex.fixed = false; ex.iso = false; }
  if (ex.group === 'abs') ex.group = 'core'; // 예전 이름
  if (!MUSCLE_GROUPS[ex.group]) ex.group = 'etc';
  return ex;
}

export function allExerciseIds() {
  // 나만의 종목과 이름이 같은 기본 종목은 숨김 (기존 기록이 나만의 종목에 이어지도록)
  const customNames = new Set(Object.values(custom).map((c) => String(c.name || '').replace(/\s/g, '')));
  const base = Object.keys(EXERCISES).filter((k) => !customNames.has(String(EXERCISES[k].name).replace(/\s/g, '')));
  return [...base, ...Object.keys(custom).filter((k) => !EXERCISES[k])];
}

// 종목을 새로 넣을 때 기본 세트·횟수
// 1) 사용자가 정한 값(또는 AI가 맞춘 값) → 2) 종목에 적힌 기본값 → 3) 종목 성격으로 추정
export function exDefaults(id) {
  const o = overrides[id] || {};
  const ex = getExercise(id);
  if (o.sets && o.lo && o.hi) return { sets: o.sets, lo: o.lo, hi: o.hi, from: o.aiTuned ? 'ai' : 'user' };
  if (Array.isArray(ex.def)) return { sets: ex.def[0], lo: ex.def[1], hi: ex.def[2], from: 'catalog' };
  let d;
  if (ex.cardio) d = { sets: 1, lo: 20, hi: 30 };
  else if (ex.timed) d = { sets: 3, lo: 20, hi: 45 };
  else if (ex.fixed) d = { sets: 3, lo: 4, hi: 6 };
  else if (ex.group === 'core') d = { sets: 3, lo: 10, hi: 20 };
  else if (ex.iso && ex.region === 'glute') d = { sets: 3, lo: 15, hi: 25 };
  else if (ex.iso && (ex.group === 'shoulder' || ex.group === 'arms')) d = { sets: 3, lo: 12, hi: 20 };
  else if (ex.iso) d = { sets: 3, lo: 10, hi: 15 };
  else if (ex.equip === 'barbell') d = { sets: 3, lo: 6, hi: 10 };
  else d = { sets: 3, lo: 8, hi: 12 };
  if (ex.uni) d.sets = evenSets(ex.id, d.sets);
  return { ...d, from: 'guess' };
}

// 기록 단위: 유산소 = 분, 시간 종목 = 초, 나머지 = 회
export function repUnit(exOrId) {
  const ex = typeof exOrId === 'string' ? getExercise(exOrId) : exOrId;
  return ex.cardio ? '분' : ex.timed ? '초' : '회';
}
// 무게 칸 이름: 유산소 = 강도(속도·레벨), 맨몸 = 추가 kg
export function wLabel(exOrId) {
  const ex = typeof exOrId === 'string' ? getExercise(exOrId) : exOrId;
  return ex.cardio ? '강도' : ex.equip === 'bodyweight' ? '추가 kg' : ex.equip === 'band' || ex.equip === 'other' ? 'kg·단계' : 'kg';
}
// 증량 제안·자동 조절을 하지 않는 종목 (파워·유산소·가동성)
export function noProgression(exOrId) {
  const ex = typeof exOrId === 'string' ? getExercise(exOrId) : exOrId;
  return !!(ex.power || ex.cardio || ex.group === 'mobility');
}

// 한쪽씩 번갈아 하는 종목은 세트 수를 짝수로 (양쪽을 같은 횟수로)
export function evenSets(id, n) {
  const ex = getExercise(id);
  const k = Math.max(1, Number(n) || 1);
  return ex.uni && k % 2 ? k + 1 : k;
}

// 세부 타겟 선택지 (기본값이 맨 앞)
// - 종목에 details가 있으면 그것만 (예: 오버헤드프레스 = 전면 → 측면)
// - 없으면 '전체' + 부위 선택지 (예: 가슴 = 전체 → 상부 → 중부 → 하부)
export function detailOptions(exId) {
  const ex = getExercise(exId);
  if (Array.isArray(ex.details) && !ex.details.length) return ['전체'];
  const base = Array.isArray(ex.details) && ex.details.length
    ? [...ex.details]
    : ['전체', ...((REGIONS[ex.region] || REGIONS.none).options)];
  const def = ex.detail && base.includes(ex.detail) ? ex.detail : base[0];
  const i = base.indexOf(def);
  return [...base.slice(i), ...base.slice(0, i)];
}

export function defaultDetail(exId) {
  return detailOptions(exId)[0];
}

export function nextDetail(exId, current) {
  const opts = detailOptions(exId);
  const i = opts.indexOf(current);
  return opts[(i + 1) % opts.length];
}
