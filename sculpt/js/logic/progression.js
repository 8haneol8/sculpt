// 증량 제안 (더블 프로그레션)
// - 지난번 모든 세트가 범위 상단 달성 → 증량
// - 2번 연속 첫 세트가 범위 하단 미달 → 10% 내리기
// - 그 외 → 같은 무게로 1회라도 더
import { getExercise } from './catalog.js';
import { getBodyweight } from './stats.js';

export function roundTo(x, step) {
  if (!(step > 0)) return x;
  return Math.round(x / step) * step;
}

export function incrementFor(ex, settings) {
  if (ex.equip === 'barbell') {
    const minPlate = Number(settings?.minPlate) || 2.5;
    // 원판은 양쪽에 끼우니까 최소 증량 = 최소 원판 × 2, 단 종목 기본 단위보다 작으면 그 단위
    return Math.min(ex.inc || 5, minPlate * 2) || minPlate * 2;
  }
  return ex.inc || 2.5;
}

function mainWeight(sets) {
  // 가장 많이 쓴 무게 (같으면 무거운 쪽)
  const count = new Map();
  for (const s of sets) count.set(s.w, (count.get(s.w) || 0) + 1);
  let best = null, bestN = -1;
  for (const [w, n] of count) {
    if (n > bestN || (n === bestN && w > best)) { best = w; bestN = n; }
  }
  return best ?? 0;
}

function fmt(w) {
  return Number.isInteger(w) ? String(w) : String(Math.round(w * 100) / 100);
}

// 맨몸 종목 무게 표시: +5kg / 어시스트 15kg / 맨몸
export function bwLabel(w) {
  const n = Number(w) || 0;
  if (n > 0) return `+${fmt(n)}kg`;
  if (n < 0) return `어시스트 ${fmt(-n)}kg`;
  return '맨몸';
}

// 세트별 목표 (더블 프로그레션을 세트마다): 지난번 같은 순번 세트 기준
// - 범위 상단 이상 했으면 → 그 무게 + 증량 단위, 하단 횟수부터
// - 아니면 → 같은 무게로 1회 더 (상단까지)
export function setTargets(lastSets, slot, ex, settings) {
  if (!lastSets || !lastSets.length || ex.power || ex.cardio || ex.group === 'mobility') return null;
  const inc = incrementFor(ex, settings);
  const step = ex.equip === 'barbell' ? inc : 0.5;
  const n = Math.max(Number(slot.sets) || 0, 1);
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = lastSets[Math.min(i, lastSets.length - 1)];
    const w = Number(s.w) || 0, r = Number(s.r) || 0;
    if (r >= slot.hi) out.push({ w: roundTo(w + inc, step), r: slot.lo, up: true, lw: w, lr: r });
    else out.push({ w, r: Math.min(r + 1, slot.hi), up: false, lw: w, lr: r });
  }
  return out;
}

function tw(w, bw) {
  if (!bw) return fmt(w);
  return w > 0 ? `+${fmt(w)}` : w < 0 ? `−${fmt(-w)}` : '맨몸';
}

export function suggest(history, slot, exId, settings) {
  const ex = getExercise(exId);
  const bw = ex.equip === 'bodyweight';
  // 파워·운동능력 종목: 무게를 올리는 게 목적이 아님 → 난이도(높이·거리·패턴)로 늘리기
  if (ex.cardio) return { type: 'power', weight: null, text: '무게 칸 = 강도(속도·레벨·경사) · 시간은 분 단위' };
  if (ex.group === 'mobility') return { type: 'power', weight: null, text: ex.timed ? '숨을 내쉬며 천천히 · 아프지 않은 범위에서' : '천천히 끝 범위까지 · 반동 없이' };
  if (ex.power) return { type: 'power', weight: null, text: ex.cue ? ex.cue : ex.timed ? '매번 최대 속도·정확도로 · 지치면 끝' : '매 반복 최대 속도로 · 느려지면 그 세트 끝 · 2~3주마다 난이도 올리기' };
  if (!history || history.length === 0) {
    return { type: 'new', weight: null, text: `첫 기록 · ${slot.lo}~${slot.hi}회에서 실패 1~3회 전 무게 찾기` };
  }
  const last = history[history.length - 1];
  const w = mainWeight(last.sets);
  const atW = last.sets.filter((s) => s.w >= w);
  const planned = slot.sets || atW.length;
  const allTop = atW.length >= planned && atW.every((s) => s.r >= slot.hi);
  const inc = incrementFor(ex, settings);

  const targets = setTargets(last.sets, slot, ex, settings);
  const sameW = targets.every((t) => t.w === targets[0].w);

  if (allTop) {
    const nw = roundTo(w + inc, ex.equip === 'barbell' ? inc : 0.5);
    if (!sameW) {
      return { type: 'up', weight: nw, targets, text: `증량 ↑ 세트별 목표 · ${targets.map((t) => `${t.up ? '↑' : ''}${tw(t.w, bw)}×${t.r}`).join(' · ')}` };
    }
    return { type: 'up', weight: nw, targets, text: bw
      ? `${w < 0 ? '어시스트 줄이기' : '증량'} ↑ ${bwLabel(nw)} · ${slot.lo}회부터 다시 채우기`
      : `증량 ↑ ${fmt(nw)}kg · ${slot.lo}회부터 다시 채우기` };
  }

  const prev = history.length >= 2 ? history[history.length - 2] : null;
  const firstBelow = (h) => h.sets[0] && h.sets[0].r < slot.lo;
  if (prev && firstBelow(last) && firstBelow(prev) && mainWeight(prev.sets) === w && (w > 0 || bw)) {
    let nw;
    if (bw) {
      const body = getBodyweight();
      nw = body > 0 ? roundTo((body + w) * 0.9 - body, 0.5) : roundTo(w - inc * 2, 0.5);
      return { type: 'down', weight: nw, text: `정체 · ${bwLabel(nw)}로 낮춰서 다시 쌓기` };
    }
    const step = ex.equip === 'barbell' ? incrementFor(ex, settings) : 0.5;
    nw = Math.max(0, roundTo(w * 0.9, step));
    return { type: 'down', weight: nw, text: `정체 · 10% 내려서 ${fmt(nw)}kg부터 다시 쌓기` };
  }

  // 세트마다 지난번 같은 순번 세트의 무게·횟수를 기준으로 목표를 보여줌
  if (sameW && !targets.some((t) => t.up)) {
    return { type: 'keep', weight: targets[0].w, targets,
      text: `유지 ${bw ? bwLabel(targets[0].w) : fmt(targets[0].w) + 'kg'} · 세트별 목표 ${targets.map((t) => t.r).join('·')}회 (지난번 +1)` };
  }
  return { type: 'keep', weight: targets[0].w, targets,
    text: `세트별 목표 · ${targets.map((t) => `${t.up ? '↑' : ''}${tw(t.w, bw)}×${t.r}`).join(' · ')}` };
}

// 세트 입력 자동채움 값 (사용자가 입력하지 않은 칸)
// 회색 자동값 = 지난번 같은 순번 세트 기록 (자동 증량 없음)
// 무게: 이 세트 값 → 세트 중 조절값 → 지난번 같은 세트 → 이번 세션 직전 세트 → 지난번 마지막 세트
// 횟수: 이 세트 값 → 세트 중 조절값 → 지난번 같은 세트 → 직전 완료 세트 → 목표 상단
export function autoFill(slot, sets, i, last, sug, prevAuto = null) {
  const set = sets[i] || {};
  const prev = i > 0 ? sets[i - 1] : null;
  const ls = last && last.sets ? last.sets : [];
  const lastSame = ls[i] || null;
  const has = (v) => v !== null && v !== undefined && v !== '';
  // 이번 운동에서 앞서 끝낸 세트의 무게 (늘렸든 줄였든 다음 세트가 그대로 따라감)
  let doneBefore = null;
  for (let j = i - 1; j >= 0; j--) if (sets[j] && sets[j].done && has(sets[j].w)) { doneBefore = sets[j]; break; }
  let w = set.w;
  if (!has(w)) {
    if (has(set.aw)) w = set.aw;
    else if (doneBefore) w = doneBefore.w;
    else if (lastSame && has(lastSame.w)) w = lastSame.w;
    else if (prev && has(prev.w)) w = prev.w;
    else if (prevAuto && has(prevAuto.w)) w = prevAuto.w;
    else if (ls.length && has(ls[ls.length - 1].w)) w = ls[ls.length - 1].w;
    else w = null;
  }
  let r = set.r;
  if (!has(r)) {
    if (has(set.ar)) r = set.ar;
    else if (lastSame && Number(lastSame.r) > 0) r = lastSame.r;
    else if (prev && prev.done && Number(prev.r) > 0) r = Number(prev.r);
    else if (ls.length) r = ls[ls.length - 1].r;
    else r = slot.hi;
  }
  return { w, r, autoW: !has(set.w), autoR: !has(set.r) };
}

// 세트 직후 다음 세트 무게 조절 (목표 횟수 범위 기준)
// 미달: 한 단계 내리기 / 초과: 한 단계 올리기 / 3회 이상 벗어나면 두 단계
export function inSetAdjust(slot, exId, w, r, settings) {
  { const e0 = getExercise(exId); if (e0.power || e0.cardio || e0.group === 'mobility') return null; }
  const lo = Number(slot?.lo) || 0, hi = Number(slot?.hi) || 0;
  if (!(lo > 0) || !(hi > 0) || !(r > 0)) return null;
  let dir = 0, gap = 0;
  if (r < lo) { dir = -1; gap = lo - r; }
  else if (r > hi) { dir = 1; gap = r - hi; }
  if (!dir) return null;
  const ex = getExercise(exId);
  const bw = ex.equip === 'bodyweight';
  const inc = incrementFor(ex, settings);
  const steps = gap >= 3 ? 2 : 1;
  const n = Number(w) || 0;
  // 무게가 없는 기록(맨몸 0, 무게 0)은 자동으로 바꾸지 않고 안내만
  if (n === 0) return { dir, weight: null, lo, hi };
  let nw = roundTo(n + dir * inc * steps, ex.equip === 'barbell' ? inc : 0.5);
  if (!bw) nw = Math.max(0, nw);
  if (nw === n) return { dir, weight: null, lo, hi };
  return { dir, weight: nw, lo, hi };
}
