// =============================================================
// 지난 기록 수정 (기록 탭)
// 날짜·시각·헬스장·이름, 세트별 무게·횟수, 세트/종목 추가·삭제
// 수정본은 ctx.ui.recEdit에 두고 '저장'을 눌러야 반영
// =============================================================
import { getExercise, defaultDetail, repUnit } from '../logic/catalog.js';
import { doneSets } from '../logic/stats.js';
import { esc, fmtKg } from './common.js';
import { pickerHTML } from './routineEditor.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const pad = (n) => String(n).padStart(2, '0');
const dateVal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const timeVal = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

function order(s) {
  const fromPlan = (s.plan || []).flat().map((x) => x.id);
  return [...new Set([...fromPlan, ...Object.keys(s.entries || {})])].filter((id) => s.entries[id]);
}

function html(ctx) {
  const s = ctx.ui.recEdit;
  const gyms = ctx.gymList();
  const blocks = order(s).map((id) => {
    const e = s.entries[id];
    const ex = getExercise(e.ex);
    const bw = ex.equip === 'bodyweight';
    const rows = e.sets.map((x, i) => `
      <div class="re-row">
        <span class="set-no">${i + 1}</span>
        <label class="inp ${bw ? 'bw' : ''}">${bw ? `<button class="sign" data-action="re-sign" data-slot="${esc(id)}" data-i="${i}" aria-label="플러스·마이너스 전환">±</button>` : ''}<input inputmode="decimal" data-re="w" data-slot="${esc(id)}" data-i="${i}" value="${x.w ?? ''}" placeholder="${bw ? '0' : 'kg'}"></label>
        <span class="re-x">×</span>
        <label class="inp"><input inputmode="numeric" data-re="r" data-slot="${esc(id)}" data-i="${i}" value="${x.r ?? ''}" placeholder="${repUnit(ex)}"></label>
        <button class="re-del" data-action="re-set-del" data-slot="${esc(id)}" data-i="${i}" aria-label="${i + 1}세트 삭제">×</button>
      </div>`).join('');
    return `<div class="re-block">
      <div class="hd-head"><span class="hd-name">${esc(ex.name)}</span>${bw ? '<span class="hint tiny" style="margin:0 0 0 6px">추가 kg · 어시스트는 −</span>' : ''}</div>
      ${rows || '<p class="hint left tiny">세트가 없어요. 저장하면 이 종목은 빠져요.</p>'}
      <input class="text-input re-note" data-re="note" data-slot="${esc(id)}" maxlength="60" value="${esc(e.note || '')}" placeholder="기록 메모 (예: 한쪽씩)">
      <div class="set-actions">
        <button class="mini" data-action="re-set-add" data-slot="${esc(id)}">+ 세트</button>
        <button class="mini ghost" data-action="re-ex-del" data-slot="${esc(id)}">종목 삭제</button>
      </div>
    </div>`;
  }).join('');
  return `
    <div class="modal-title">기록 수정</div>
    <div class="re-grid">
      <label><span>날짜</span><input class="text-input" type="date" data-re="date" value="${dateVal(s.startedAt)}"></label>
      <label><span>시작</span><input class="text-input" type="time" data-re="start" value="${timeVal(s.startedAt)}"></label>
      <label><span>끝</span><input class="text-input" type="time" data-re="end" value="${s.endedAt ? timeVal(s.endedAt) : ''}"></label>
    </div>
    <div class="row-label">운동 이름</div>
    <input class="text-input" data-re="title" maxlength="20" value="${esc(s.dayTitle || '')}">
    <div class="row-label">헬스장</div>
    <div class="chips small">${gyms.map((g) => `<button class="chip ${g.id === s.gymId ? 'on' : ''}" data-action="re-gym" data-gym="${esc(g.id)}">${esc(g.name)}</button>`).join('')}</div>
    <div class="row-label" style="margin-top:14px">세트</div>
    ${blocks || '<p class="hint left">종목이 없어요.</p>'}
    <button class="btn soft" data-action="re-ex-add">+ 종목 추가</button>
    <button class="btn primary" data-action="re-save">저장</button>
    <button class="btn text" data-action="close-modal">취소</button>`;
}

function reopen(ctx) {
  const y = document.querySelector('#modal .sheet') ? document.querySelector('#modal .sheet').scrollTop : 0;
  ctx.openModal(html(ctx));
  const sheet = document.querySelector('#modal .sheet');
  if (sheet) sheet.scrollTop = y;
}

export const actions = {
  're-open'(el, ctx) {
    const src = ctx.state.sessions[el.dataset.id];
    if (!src) return;
    const s = clone(src);
    // 완료한 세트만 보여주고 수정 (끝내지 못한 빈 세트는 정리)
    for (const e of Object.values(s.entries || {})) e.sets = doneSets(e).map((x) => ({ ...x, done: true }));
    ctx.ui.recEdit = s;
    ctx.ui.recEditPicking = false;
    ctx.openModal(html(ctx));
  },
  're-sign'(el, ctx) {
    const e = ctx.ui.recEdit.entries[el.dataset.slot];
    const set = e && e.sets[Number(el.dataset.i)];
    if (!set) return;
    const input = document.querySelector(`#modal input[data-re="w"][data-slot="${CSS.escape(el.dataset.slot)}"][data-i="${el.dataset.i}"]`);
    const raw = String(input ? input.value : set.w ?? '').replace(',', '.').trim();
    const n = Number(raw);
    let v;
    if (!raw || raw === '-' || Number.isNaN(n) || n === 0) v = raw === '-' ? '' : '-';
    else v = String(-n);
    set.w = v;
    if (input) { input.value = v; if (v === '-') input.focus(); }
  },
  're-gym'(el, ctx) { ctx.ui.recEdit.gymId = el.dataset.gym; reopen(ctx); },
  're-set-add'(el, ctx) {
    const e = ctx.ui.recEdit.entries[el.dataset.slot];
    const last = e.sets[e.sets.length - 1];
    e.sets.push({ w: last ? last.w : null, r: last ? last.r : null, done: true, t: last && last.t ? last.t + 120000 : ctx.ui.recEdit.startedAt });
    reopen(ctx);
  },
  're-set-del'(el, ctx) {
    const e = ctx.ui.recEdit.entries[el.dataset.slot];
    e.sets.splice(Number(el.dataset.i), 1);
    reopen(ctx);
  },
  're-ex-del'(el, ctx) {
    const s = ctx.ui.recEdit;
    delete s.entries[el.dataset.slot];
    s.plan = (s.plan || []).map((g) => g.filter((x) => x.id !== el.dataset.slot)).filter((g) => g.length);
    reopen(ctx);
  },
  're-ex-add'(el, ctx) {
    ctx.ui.recEditPicking = true;
    ctx.openModal(pickerHTML(ctx, 're-add', ''));
  },
  're-save'(el, ctx) {
    const s = clone(ctx.ui.recEdit);
    for (const [id, e] of Object.entries(s.entries)) {
      e.sets = e.sets.map((x) => ({ ...x, w: x.w === '' || x.w === null || Number.isNaN(Number(x.w)) ? 0 : Number(x.w), r: Number(x.r) || 0, done: true }))
        .filter((x) => x.r > 0);
      if (!e.sets.length) {
        delete s.entries[id];
        s.plan = (s.plan || []).map((g) => g.filter((x) => x.id !== id)).filter((g) => g.length);
      }
    }
    if (s.endedAt && s.endedAt < s.startedAt) s.endedAt += 86400000;
    ctx.store.saveSession(s);
    ctx.ui.recEdit = null;
    ctx.closeModal();
    ctx.toast('기록을 고쳤어요');
  },
};

// 종목 고르기에서 돌아올 때 (routineEditor의 picker가 're-add' 모드로 호출)
export function addPicked(ctx, exId) {
  const s = ctx.ui.recEdit;
  if (!s) return;
  const id = `R-${Math.random().toString(36).slice(2, 8)}`;
  s.entries[id] = { ex: exId, detail: defaultDetail(exId), sets: [{ w: null, r: null, done: true, t: s.endedAt || s.startedAt }] };
  s.plan = [...(s.plan || []), [{ id, ex: exId, sets: 1, lo: 8, hi: 12, alts: [], memo: '', badge: '' }]];
  ctx.ui.recEditPicking = false;
  ctx.openModal(html(ctx));
}

export function onInput(el, ctx) {
  const s = ctx.ui.recEdit;
  if (!s || !el.dataset.re) return;
  const k = el.dataset.re;
  if (k === 'w' || k === 'r') {
    const e = s.entries[el.dataset.slot];
    const set = e && e.sets[Number(el.dataset.i)];
    if (set) set[k] = el.value.replace(',', '.').trim();
  } else if (k === 'note') {
    const e = s.entries[el.dataset.slot];
    if (e) e.note = el.value.slice(0, 60);
  } else if (k === 'title') {
    s.dayTitle = el.value.trim().slice(0, 20);
  }
}

export function onChange(el, ctx) {
  const s = ctx.ui.recEdit;
  if (!s || !el.dataset.re) return;
  const k = el.dataset.re;
  if (k === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) {
    const [y, m, d] = el.value.split('-').map(Number);
    const t = new Date(s.startedAt);
    t.setFullYear(y, m - 1, d);
    shift(s, t.getTime() - s.startedAt);
  } else if (k === 'start' && /^\d{2}:\d{2}$/.test(el.value)) {
    const [h, mi] = el.value.split(':').map(Number);
    const t = new Date(s.startedAt);
    t.setHours(h, mi, 0, 0);
    shift(s, t.getTime() - s.startedAt, true);
  } else if (k === 'end' && /^\d{2}:\d{2}$/.test(el.value)) {
    const [h, mi] = el.value.split(':').map(Number);
    const t = new Date(s.startedAt);
    t.setHours(h, mi, 0, 0);
    if (t.getTime() < s.startedAt) t.setDate(t.getDate() + 1);
    s.endedAt = t.getTime();
  }
}

// 날짜를 옮기면 끝 시각·세트 시각도 같이 옮김 (시작 시각만 바꾸면 세트 시각은 그대로)
function shift(s, delta, startOnly = false) {
  if (!delta) return;
  s.startedAt += delta;
  if (startOnly) return;
  if (s.endedAt) s.endedAt += delta;
  for (const e of Object.values(s.entries || {})) for (const x of e.sets) if (x.t) x.t += delta;
}

export { fmtKg };
