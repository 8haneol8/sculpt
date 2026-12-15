// 루틴 편집 화면
import { MUSCLE_GROUPS, EQUIP_LABEL, REGIONS, BADGE_LABEL } from '../config/routine.js';
import { getExercise, allExerciseIds, detailOptions } from '../logic/catalog.js';
import { estimateMinutes, defaultRoutine } from '../logic/routine.js';
import * as E from '../logic/routineEdit.js';
import { esc, dayStyle, dayBadge } from './common.js';
import * as Library from './library.js';
import { tuneOnAdd } from './ai.js';

function currentDay(ctx) {
  const r = ctx.routine();
  const keys = r.days.map((d) => d.key);
  if (!keys.includes(ctx.ui.editDay)) ctx.ui.editDay = keys[0];
  return r.days.find((d) => d.key === ctx.ui.editDay);
}

function stepper(label, field, value, slotId) {
  return `<div class="rt-step"><span>${label}</span>
    <button data-action="rt-num" data-field="${field}" data-d="-1" data-slot="${slotId}">−</button>
    <b>${value}</b>
    <button data-action="rt-num" data-field="${field}" data-d="1" data-slot="${slotId}">+</button></div>`;
}

function slotEditor(slot, gi, groups, inSS) {
  const ex = getExercise(slot.ex);
  const alts = (slot.alts || []).map((a) => `<span class="alt-chip">${esc(getExercise(a).name)}<button data-action="rt-alt-remove" data-slot="${slot.id}" data-ex="${esc(a)}" aria-label="빼기">×</button></span>`).join('');
  return `
    <div class="rt-slot" id="rt-${slot.id}">
      <div class="rt-top">
        <button class="rt-name" data-action="rt-pick" data-mode="replace" data-slot="${slot.id}">
          ${ex.fixed ? '<i class="star">★</i>' : ''}${esc(ex.name)} <span class="tag">${esc(ex.target)}</span><span class="detail-chip static">${esc(detailOptions(slot.ex).join('·'))}</span><span class="chev">바꾸기 ›</span>
        </button>
      </div>
      <div class="rt-steps">
        ${stepper('세트', 'sets', slot.sets, slot.id)}
        ${stepper('최소', 'lo', slot.lo, slot.id)}
        ${stepper('최대', 'hi', slot.hi, slot.id)}
      </div>
      <input class="rt-memo" data-rt-memo="${slot.id}" maxlength="80" value="${esc(slot.memo || '')}" placeholder="메모 (예: 팔꿈치는 엉덩이 쪽으로)">
      <div class="rt-alts">
        <span class="rt-sub">대체 종목</span>${alts}
        <button class="alt-add" data-action="rt-pick" data-mode="alt" data-slot="${slot.id}">+ 추가</button>
      </div>
      <div class="rt-actions">
        <button data-action="rt-move" data-d="-1" data-slot="${slot.id}" ${gi === 0 ? 'disabled' : ''}>↑</button>
        <button data-action="rt-move" data-d="1" data-slot="${slot.id}" ${gi === groups.length - 1 ? 'disabled' : ''}>↓</button>
        <button data-action="ex-info" data-open="settings" data-ex="${esc(slot.ex)}">종목 설정</button>
        ${!inSS && gi < groups.length - 1 ? `<button data-action="rt-link" data-slot="${slot.id}">다음 종목과 묶기</button>` : ''}
        ${slot.badge ? `<button data-action="rt-badge-clear" data-slot="${slot.id}">'${BADGE_LABEL[slot.badge]}' 표시 지우기</button>` : ''}
        <button class="del" data-action="rt-del" data-slot="${slot.id}">삭제</button>
      </div>
    </div>`;
}

export function render(ctx) {
  const r = ctx.routine();
  const day = currentDay(ctx);
  const s = ctx.state.settings;
  const tabs = r.days.map((d) => `
    <button class="day-pill ${d.key === day.key ? 'on' : ''}" style="${dayStyle(d.key)}" data-action="rt-day" data-day="${esc(d.key)}">
      <b>${esc(d.key)}</b><span>${esc(d.title)}</span></button>`).join('');

  const groups = day.groups;
  const body = groups.map((g, gi) => {
    if (g.length === 1) return slotEditor(g[0], gi, groups, false);
    return `<div class="rt-ss">
      <div class="rt-ss-head"><span>⇄ 슈퍼세트 (번갈아)</span>
        <button data-action="rt-swap" data-slot="${g[0].id}">순서 바꾸기</button>
        <button data-action="rt-unlink" data-slot="${g[0].id}">묶음 풀기</button></div>
      ${g.map((slot) => slotEditor(slot, gi, groups, true)).join('')}
    </div>`;
  }).join('');

  const custom = Object.entries(r.customExercises || {});
  return `
    ${Library.card(ctx)}
    <section class="card hero" style="${dayStyle(day.key)}">
      <div class="hero-top">${dayBadge(day.key, 'lg')}<div style="flex:1">
        <input class="rt-title" data-rt-day="title" value="${esc(day.title)}" maxlength="20" aria-label="날짜 이름">
        <input class="rt-subtitle" data-rt-day="sub" value="${esc(day.sub)}" maxlength="30" placeholder="설명 (예: 벤치 + 등)" aria-label="설명">
      </div></div>
      <div class="hero-meta" style="margin-top:6px">⏱ 약 ${estimateMinutes(groups, s)}분 · ${groups.flat().length}종목 · 순서 ${r.days.findIndex((d) => d.key === day.key) + 1}/${r.days.length}</div>
      <div class="day-pills" style="grid-template-columns:repeat(${Math.min(r.days.length + 1, 5)},1fr)">${tabs}
        <button class="day-pill add" data-action="rt-day-add"><b>+</b><span>날짜</span></button></div>
      <div class="rt-day-actions">
        <button data-action="rt-day-move" data-d="-1">◀ 앞으로</button>
        <button data-action="rt-day-move" data-d="1">뒤로 ▶</button>
        ${r.days.length > 1 ? `<button class="del" data-action="rt-day-del">이 날짜 삭제</button>` : ''}
      </div>
    </section>
    <p class="hint left tiny">바꾼 내용은 바로 저장되고 다음 운동부터 적용돼요. 진행 중인 운동과 지난 기록은 그대로예요.</p>
    ${body || '<section class="card"><div class="empty">아직 종목이 없어요.</div></section>'}
    <button class="btn soft" data-action="rt-pick" data-mode="add">+ 종목 추가</button>
    <div class="two-btn">
      <button class="btn soft" data-action="rt-import">루틴 불러오기</button>
      <button class="btn soft" data-action="rt-export">루틴 내보내기</button>
    </div>
    <p class="hint left tiny">AI(ChatGPT 등)로 루틴을 만들어 불러오거나, 내 루틴을 친구에게 보낼 수 있어요.</p>
    ${custom.length ? `<section class="card"><div class="card-title">나만의 종목</div>
      ${custom.map(([id, e]) => `<div class="gym-row"><span>${esc(e.name)}<small>${esc(e.target || '')} · ${esc(EQUIP_LABEL[e.equip] || '')}</small></span>
        <button class="mini ghost" data-action="rt-custom-del" data-ex="${esc(id)}">삭제</button></div>`).join('')}
    </section>` : ''}
    <button class="btn text" data-action="rt-reset">기본 루틴으로 되돌리기</button>`;
}

// ---------------- 종목 고르기 창 ----------------
export function pickerHTML(ctx, mode, slotId) {
  const ids = allExerciseIds();
  const groupChips = Object.entries(MUSCLE_GROUPS).map(([k, g]) => `<button class="chip" data-action="picker-group" data-group="${k}">${esc(g.label)}</button>`).join('');
  const items = ids.map((id) => {
    const e = getExercise(id);
    return `<button class="opt" data-action="rt-picked" data-mode="${mode}" data-slot="${esc(slotId || '')}" data-ex="${esc(id)}" data-name="${esc(e.name + ' ' + e.target)}" data-group="${esc(e.group)}">
      <span>${e.fixed ? '<i class="star">★</i>' : ''}${esc(e.name)}${e.custom ? ' <em>나만의</em>' : ''}${e.detail && e.detail !== '전체' ? ` <em class="d">${esc(e.detail)}</em>` : ''}</span>
      <small>${esc(e.target)} · ${esc(EQUIP_LABEL[e.equip] || '')}</small></button>`;
  }).join('');
  const title = { add: '종목 추가', replace: '종목 바꾸기', alt: '대체 종목 추가', 's-add': '오늘 운동에 추가', 's-swap': '다른 종목으로 바꾸기', 're-add': '기록에 종목 추가' }[mode];
  const sessionMode = String(mode).startsWith('s-');
  return `
    <div class="modal-title">${title}</div>
    ${sessionMode && !(ctx.draft() && ['FREE', 'PWR'].includes(ctx.draft().dayKey)) ? `<label class="toggle"><span>${mode === 's-add' ? '루틴에도 추가' : '루틴의 대체 종목에도 추가'}</span><input type="checkbox" id="pk-routine" ${ctx.ui.pkRoutine ? 'checked' : ''}><i></i></label>` : ''}
    <input class="text-input" data-picker-q placeholder="이름이나 부위로 검색 (예: 광배, 레터럴)">
    <div class="chips small picker-groups"><button class="chip on" data-action="picker-group" data-group="">전체</button>${groupChips}</div>
    <div class="opt-list picker-list">${items}</div>
    ${mode === 're-add' ? '' : `<button class="btn soft" data-action="rt-custom-new" data-mode="${mode}" data-slot="${esc(slotId || '')}">+ 목록에 없는 종목 만들기</button>`}
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

function filterPicker() {
  const q = (document.querySelector('[data-picker-q]')?.value || '').trim().toLowerCase();
  const g = document.querySelector('.picker-groups .chip.on')?.dataset.group || '';
  document.querySelectorAll('.picker-list .opt').forEach((o) => {
    const okQ = !q || o.dataset.name.toLowerCase().includes(q);
    const okG = !g || o.dataset.group === g;
    o.style.display = okQ && okG ? '' : 'none';
  });
}

function customFormHTML(mode, slotId) {
  const sel = (name, opts) => `<select class="select" id="cx-${name}">${opts}</select>`;
  return `
    <div class="modal-title">나만의 종목 만들기</div>
    <input class="text-input" id="cx-name" maxlength="30" placeholder="종목 이름 (예: 케이블 Y레이즈)">
    <input class="text-input" id="cx-target" maxlength="20" placeholder="목표 부위 (예: 하부 승모)">
    <div class="row-label">부위 그룹 (주간 세트 집계용)</div>
    ${sel('group', Object.entries(MUSCLE_GROUPS).map(([k, g]) => `<option value="${k}">${esc(g.label)}</option>`).join(''))}
    <div class="row-label">도구</div>
    ${sel('equip', Object.entries(EQUIP_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join(''))}
    <div class="row-label">세부 타겟 종류 (터치로 바꾸는 메모 칩)</div>
    ${sel('region', Object.entries(REGIONS).map(([k, r]) => `<option value="${k}">${esc(r.label)}${r.options.length ? ` (${esc(r.options.join('·'))})` : ''}</option>`).join(''))}
    <label class="toggle"><span>고립 운동 (휴식 짧게)</span><input type="checkbox" id="cx-iso"><i></i></label>
    <button class="btn primary" data-action="rt-custom-save" data-mode="${mode}" data-slot="${esc(slotId || '')}">만들기</button>
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

function applyPick(ctx, mode, slotId, exId) {
  if (String(mode).startsWith('s-')) {
    const box = document.getElementById('pk-routine');
    if (box) ctx.ui.pkRoutine = box.checked;
    ctx.sessionPick(mode, slotId, exId, !!ctx.ui.pkRoutine);
    return;
  }
  const key = ctx.ui.editDay;
  if (mode === 'add' || mode === 'replace') {
    const day = (ctx.routine().days || []).find((d) => d.key === key);
    setTimeout(() => tuneOnAdd(ctx, exId, day ? `루틴 '${day.title}' 블록에 넣음` : ''), 0);
  }
  ctx.updateRoutine((r) => {
    if (mode === 'add') return E.addSlot(r, key, exId);
    if (mode === 'replace') return E.updateSlot(r, key, slotId, { ex: exId });
    if (mode === 'alt') return E.addAlt(r, key, slotId, exId);
    return r;
  });
}

export const actions = {
  'rt-day'(el, ctx) { ctx.ui.editDay = el.dataset.day; ctx.rerender(); },
  'rt-day-add'(el, ctx) {
    const { routine, key } = E.addDay(ctx.routine());
    ctx.ui.editDay = key;
    ctx.updateRoutine(() => routine);
  },
  'rt-day-move'(el, ctx) { ctx.updateRoutine((r) => E.moveDay(r, ctx.ui.editDay, Number(el.dataset.d))); },
  'rt-day-del'(el, ctx) {
    const d = currentDay(ctx);
    ctx.openModal(`
      <div class="modal-title">${esc(d.key)} ${esc(d.title)} 삭제</div>
      <p class="modal-sub">이 날짜와 종목 구성이 루틴에서 빠져요. 지난 운동 기록은 그대로 남아요.</p>
      <button class="btn danger" data-action="rt-day-del-confirm">삭제</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'rt-day-del-confirm'(el, ctx) {
    const key = ctx.ui.editDay;
    ctx.updateRoutine((r) => E.removeDay(r, key));
    if (ctx.state.settings.nextDay === key) {
      const first = ctx.routine().days[0];
      if (first) ctx.store.saveSettings({ nextDay: first.key });
    }
    ctx.ui.editDay = null;
    ctx.closeModal();
  },
  'rt-num'(el, ctx) {
    const { slot, field } = el.dataset;
    const day = currentDay(ctx);
    const s = day.groups.flat().find((x) => x.id === slot);
    if (!s) return;
    const v = Math.max(1, s[field] + Number(el.dataset.d));
    const patch = { [field]: v };
    if (field === 'lo' && v > s.hi) patch.hi = v;
    if (field === 'hi' && v < s.lo) return;
    ctx.updateRoutine((r) => E.updateSlot(r, day.key, slot, patch));
  },
  'rt-move'(el, ctx) { ctx.updateRoutine((r) => E.moveGroup(r, ctx.ui.editDay, el.dataset.slot, Number(el.dataset.d))); },
  'rt-link'(el, ctx) { ctx.updateRoutine((r) => E.linkWithNext(r, ctx.ui.editDay, el.dataset.slot)); },
  'rt-unlink'(el, ctx) { ctx.updateRoutine((r) => E.unlink(r, ctx.ui.editDay, el.dataset.slot)); },
  'rt-swap'(el, ctx) { ctx.updateRoutine((r) => E.swapInGroup(r, ctx.ui.editDay, el.dataset.slot)); },
  'rt-badge-clear'(el, ctx) { ctx.updateRoutine((r) => E.updateSlot(r, ctx.ui.editDay, el.dataset.slot, { badge: '' })); },
  'rt-del'(el, ctx) {
    const s = currentDay(ctx).groups.flat().find((x) => x.id === el.dataset.slot);
    ctx.openModal(`
      <div class="modal-title">${esc(getExercise(s.ex).name)} 삭제</div>
      <p class="modal-sub">루틴에서 이 종목 칸을 뺄까요? 지난 기록은 그대로 남아요.</p>
      <button class="btn danger" data-action="rt-del-confirm" data-slot="${esc(s.id)}">삭제</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'rt-del-confirm'(el, ctx) {
    ctx.updateRoutine((r) => E.removeSlot(r, ctx.ui.editDay, el.dataset.slot));
    ctx.closeModal();
  },
  'rt-alt-remove'(el, ctx) { ctx.updateRoutine((r) => E.removeAlt(r, ctx.ui.editDay, el.dataset.slot, el.dataset.ex)); },

  'rt-pick'(el, ctx) {
    ctx.openModal(pickerHTML(ctx, el.dataset.mode, el.dataset.slot));
  },
  'picker-group'(el) {
    document.querySelectorAll('.picker-groups .chip').forEach((c) => c.classList.toggle('on', c === el));
    filterPicker();
  },
  'rt-picked'(el, ctx) {
    if (el.dataset.mode === 're-add') { if (ctx.recordPick) ctx.recordPick(el.dataset.ex); return; }
    applyPick(ctx, el.dataset.mode, el.dataset.slot, el.dataset.ex);
    ctx.closeModal();
    if (!String(el.dataset.mode).startsWith('s-')) ctx.toast(el.dataset.mode === 'alt' ? '대체 종목을 추가했어요' : '루틴을 저장했어요');
  },
  'rt-custom-new'(el, ctx) {
    const box = document.getElementById('pk-routine');
    if (box) ctx.ui.pkRoutine = box.checked;
    ctx.openModal(customFormHTML(el.dataset.mode, el.dataset.slot));
    setTimeout(() => document.getElementById('cx-name')?.focus(), 50);
  },
  'rt-custom-save'(el, ctx) {
    const v = (id) => document.getElementById(id);
    const name = (v('cx-name').value || '').trim();
    if (!name) { ctx.toast('종목 이름을 입력해주세요'); return; }
    const ex = {
      name,
      target: (v('cx-target').value || '').trim() || MUSCLE_GROUPS[v('cx-group').value].label,
      group: v('cx-group').value,
      equip: v('cx-equip').value,
      region: v('cx-region').value,
      iso: v('cx-iso').checked,
      inc: v('cx-equip').value === 'barbell' ? 5 : 2.5,
    };
    const { routine, id } = E.addCustomExercise(ctx.routine(), ex);
    ctx.updateRoutine(() => routine);
    applyPick(ctx, el.dataset.mode, el.dataset.slot, id);
    ctx.closeModal();
    ctx.toast('새 종목을 만들었어요');
  },
  'rt-custom-del'(el, ctx) {
    const res = E.removeCustomExercise(ctx.routine(), el.dataset.ex);
    if (!res.removed) { ctx.toast('루틴에서 쓰는 중이라 지울 수 없어요. 먼저 루틴에서 빼주세요'); return; }
    ctx.updateRoutine(() => res.routine);
  },
  'rt-reset'(el, ctx) {
    ctx.openModal(`
      <div class="modal-title">기본 루틴으로 되돌릴까요?</div>
      <p class="modal-sub">편집한 루틴이 처음 루틴으로 바뀌어요. 나만의 종목과 지난 기록은 남아요.</p>
      <button class="btn danger" data-action="rt-reset-confirm">되돌리기</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'rt-reset-confirm'(el, ctx) {
    const custom = ctx.routine().customExercises || {};
    ctx.updateRoutine(() => ({ ...defaultRoutine(), customExercises: custom }));
    ctx.ui.editDay = null;
    ctx.closeModal();
  },
};

export function onInput(el) {
  if (el.matches('[data-picker-q]')) filterPicker();
}

export function onChange(el, ctx) {
  if (el.dataset.rtMemo) {
    ctx.updateRoutine((r) => E.updateSlot(r, ctx.ui.editDay, el.dataset.rtMemo, { memo: el.value.trim() }));
  } else if (el.dataset.rtDay) {
    ctx.updateRoutine((r) => E.updateDay(r, ctx.ui.editDay, { [el.dataset.rtDay]: el.value }));
  }
}
