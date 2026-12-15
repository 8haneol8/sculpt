// =============================================================
// 루틴 세트 (갈아끼우기)
// - 추천 루틴 세트(config/presets.js) + 내가 저장한 루틴
// - 바꿀 때 지금 루틴은 자동으로 '저장한 루틴'에 보관 → 언제든 되돌리기
// - 바꾸면 새 주차가 새 루틴 블록으로 시작 (진행 중인 운동·지난 기록은 그대로)
// =============================================================
import { MUSCLE_GROUPS } from '../config/routine.js';
import { ROUTINE_PRESETS, presetById } from '../config/presets.js';
import { getExercise } from '../logic/catalog.js';
import { normalizeRoutine, makeId } from '../logic/routine.js';
import { newWeek } from '../logic/week.js';
import { routineWeekly, daySets } from '../logic/recommend.js';
import { esc } from './common.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const sig = (r) => JSON.stringify((r.days || []).map((d) => [d.key, d.title, d.groups.map((g) => g.map((s) => [s.ex, s.sets, s.lo, s.hi]))]));

export function routineName(r) {
  return r.name || (r.presetId && presetById(r.presetId) ? presetById(r.presetId).name : '내 루틴');
}

function weeklyLine(r) {
  const w = routineWeekly(r);
  return Object.keys(MUSCLE_GROUPS).filter((g) => w[g]).map((g) => `${MUSCLE_GROUPS[g].label} ${w[g]}`).join(' · ');
}

function blocksLine(r) {
  return r.days.map((d) => {
    const n = Object.values(daySets(d)).reduce((a, b) => a + b, 0);
    return `${esc(d.key)} ${esc(d.title)} <small>${n}세트</small>`;
  }).join('<br>');
}

function presetRoutine(p) {
  return normalizeRoutine({ days: clone(p.days), name: p.name, presetId: p.id });
}

// 루틴 탭 맨 위 카드
export function card(ctx) {
  const r = ctx.routine();
  return `
    <section class="card lib-card">
      <div class="lib-head">
        <div><div class="row-label" style="margin:0">지금 루틴</div>
          <div class="lib-name">${esc(routineName(r))}</div>
          <div class="hint left tiny" style="margin:2px 0 0">${r.days.length}블록 · 한 바퀴 ${weeklyLine(r)}세트</div></div>
      </div>
      <div class="two-btn">
        <button class="btn primary" data-action="lib-open">루틴 세트 바꾸기</button>
        <button class="btn soft" data-action="lib-save">지금 루틴 저장</button>
      </div>
    </section>`;
}

function listHTML(ctx) {
  const cur = ctx.routine();
  const curSig = sig(cur);
  const saved = (ctx.state.library.items || []).slice().sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  const presetItems = ROUTINE_PRESETS.map((p) => {
    const r = presetRoutine(p);
    const on = sig(r) === curSig;
    return `<div class="lib-item ${on ? 'on' : ''}">
      <div class="lib-item-head"><b>${esc(p.name)}</b>${on ? '<em>사용 중</em>' : ''}</div>
      <div class="lib-fit">${esc(p.fit)}</div>
      <p class="lib-why">${esc(p.principle)}</p>
      ${p.rules ? `<ol class="lib-rules">${p.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>` : ''}
      <div class="lib-blocks">${blocksLine(r)}</div>
      <div class="lib-weekly">한 바퀴: ${weeklyLine(r)}세트</div>
      ${on ? '' : `<button class="btn soft small" data-action="lib-use" data-src="preset" data-id="${esc(p.id)}">이걸로 바꾸기</button>`}
    </div>`;
  }).join('');
  const savedItems = saved.length ? saved.map((it) => {
    const r = normalizeRoutine(it.routine);
    const on = sig(r) === curSig;
    const d = new Date(it.savedAt || 0);
    return `<div class="lib-item ${on ? 'on' : ''}">
      <div class="lib-item-head"><b>${esc(it.name)}</b>${on ? '<em>사용 중</em>' : `<small>${d.getMonth() + 1}/${d.getDate()} 저장</small>`}</div>
      <div class="lib-blocks">${blocksLine(r)}</div>
      <div class="lib-weekly">한 바퀴: ${weeklyLine(r)}세트</div>
      <div class="two-btn">
        ${on ? '<span></span>' : `<button class="btn soft small" data-action="lib-use" data-src="saved" data-id="${esc(it.id)}">이걸로 바꾸기</button>`}
        <button class="btn text small" data-action="lib-del" data-id="${esc(it.id)}">삭제</button>
      </div>
    </div>`;
  }).join('') : '<p class="hint left">아직 없어요. 루틴을 바꾸면 지금 루틴이 여기에 자동으로 보관돼요.</p>';
  return `
    <div class="modal-title">루틴 세트</div>
    <p class="modal-sub">바꾸면 새 주차가 새 루틴으로 시작돼요. 지금 루틴은 '내가 저장한 루틴'에 자동 보관되고, 지난 기록과 증량 제안은 종목별로 이어져요.</p>
    <div class="row-label">내가 저장한 루틴</div>
    ${savedItems}
    <div class="row-label" style="margin-top:16px">추천 루틴 세트</div>
    ${presetItems}
    <p class="hint left tiny">공통: 블록마다 메인 리프트 1개로 시작 · 블록당 15~19세트(약 1시간) · 4주 쌓고 1주 디로딩</p>
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

function stash(ctx, routine) {
  const lib = clone(ctx.state.library || { items: [] });
  lib.items = lib.items || [];
  const s = sig(routine);
  if (lib.items.some((it) => sig(normalizeRoutine(it.routine)) === s)) return false;
  if (ROUTINE_PRESETS.some((p) => sig(presetRoutine(p)) === s)) return false;
  lib.items.push({ id: makeId('r'), name: routineName(routine), savedAt: Date.now(), routine: clone(routine) });
  ctx.store.saveLibrary(lib);
  return true;
}

export const actions = {
  'lib-open'(el, ctx) {
    ctx.openModal(listHTML(ctx));
  },
  'lib-use'(el, ctx) {
    const { src, id } = el.dataset;
    const name = src === 'preset' ? (presetById(id) || {}).name : ((ctx.state.library.items || []).find((x) => x.id === id) || {}).name;
    ctx.openModal(`
      <div class="modal-title">'${esc(name || '')}'(으)로 바꿀까요?</div>
      <p class="modal-sub">지금 루틴('${esc(routineName(ctx.routine()))}')은 '내가 저장한 루틴'에 보관돼요. ${ctx.week().no + 1}주차가 새 루틴 블록으로 시작돼요.</p>
      <button class="btn primary" data-action="lib-use-confirm" data-src="${esc(src)}" data-id="${esc(id)}">바꾸기</button>
      <button class="btn text" data-action="lib-open">돌아가기</button>`);
  },
  'lib-use-confirm'(el, ctx) {
    const { src, id } = el.dataset;
    const cur = ctx.routine();
    let next;
    if (src === 'preset') {
      const p = presetById(id);
      if (!p) return;
      next = presetRoutine(p);
    } else {
      const it = (ctx.state.library.items || []).find((x) => x.id === id);
      if (!it) return;
      next = normalizeRoutine({ ...clone(it.routine), name: it.name });
    }
    next.customExercises = { ...(cur.customExercises || {}), ...(next.customExercises || {}) };
    stash(ctx, cur);
    ctx.store.saveRoutine(next);
    // 루틴 세트를 바꾸면 새 쌓는 기간(4주 + 디로딩)이 시작됨
    ctx.store.saveSettings({ week: newWeek(next, ctx.week().no + 1), mesoStart: Date.now() });
    ctx.ui.editDay = null;
    ctx.ui.startItem = null;
    ctx.closeModal();
    ctx.toast(`'${routineName(next)}'(으)로 바꿨어요`);
    ctx.rerender();
  },
  'lib-save'(el, ctx) {
    ctx.openModal(`
      <div class="modal-title">지금 루틴 저장</div>
      <p class="modal-sub">이름을 붙여 보관해두면 나중에 루틴 세트에서 다시 꺼내 쓸 수 있어요.</p>
      <input class="text-input" data-lib-name maxlength="24" value="${esc(routineName(ctx.routine()))}">
      <button class="btn primary" data-action="lib-save-confirm">저장</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'lib-save-confirm'(el, ctx) {
    const input = document.querySelector('[data-lib-name]');
    const name = (input && input.value.trim()) || '내 루틴';
    const cur = { ...clone(ctx.routine()), name };
    const lib = clone(ctx.state.library || { items: [] });
    lib.items = lib.items || [];
    lib.items.push({ id: makeId('r'), name, savedAt: Date.now(), routine: cur });
    ctx.store.saveLibrary(lib);
    ctx.store.saveRoutine(normalizeRoutine(cur));
    ctx.closeModal();
    ctx.toast(`'${name}'(으)로 저장했어요`);
  },
  'lib-del'(el, ctx) {
    const lib = clone(ctx.state.library || { items: [] });
    lib.items = (lib.items || []).filter((x) => x.id !== el.dataset.id);
    ctx.store.saveLibrary(lib);
    ctx.openModal(listHTML(ctx));
  },
};

// 운동 이름 미리보기용
export function exName(id) { return getExercise(id).name; }
