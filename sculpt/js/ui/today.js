// 오늘 운동 화면: 시작 전 미리보기 / 진행 중 세트 기록
import { EQUIP_LABEL, BADGE_LABEL } from '../config/routine.js';
import { getExercise, nextDetail, detailOptions, defaultDetail, evenSets, exDefaults, repUnit, wLabel } from '../logic/catalog.js';
import { nextItem, doneCount, isComplete, markDone, moveItem, removeItem, addItem, newWeek, unmarkSession } from '../logic/week.js';
import { buildSession, nextDayKey, restSecondsFor, nextUp, makeId, planOf, getDay, estimateMinutes } from '../logic/routine.js';
import { exerciseHistory, bestOf, entryPRs, PR_LABEL, isGymSpecific, sessionSummary, sessionPRs, summarize, overloadOf, sessionOverloads, doneSets } from '../logic/stats.js';
import { suggest, autoFill, inSetAdjust, incrementFor, roundTo } from '../logic/progression.js';
import { platesPerSide, warmups } from '../logic/plates.js';
import { esc, fmtKg, fmtDate, fmtTime, dayBadge, dayStyle, setsLabel, FREE_KEY } from './common.js';
import { unlockAudio, keepAwake, runRestShortcut } from './timer.js';
import * as Power from './power.js';
import { openExerciseLog } from './exlog.js';
import { pickerHTML } from './routineEditor.js';
import * as E from '../logic/routineEdit.js';
import { recommendBlock } from '../logic/recommend.js';
import { aiState, tuneOnAdd } from './ai.js';

// 이번 기록 메모 빠른 선택 (같은 종목도 방식이 다를 수 있어서)
const REC_CHIPS = ['한쪽씩', '양쪽 동시', '그립 넓게', '그립 좁게', '다른 머신', '컨디션 나쁨'];

// ---------------- 시작 전 ----------------
function recoCard(ctx, week, sel) {
  const routine = ctx.routine();
  const rec = recommendBlock({ routine, week, sessions: ctx.state.sessions });
  if (!rec && !aiState.available) return '';
  const deload = ctx.state.settings.deload && ctx.state.settings.deload.active;
  return `
    <section class="card reco">
      <div class="row-label" style="margin-top:0">오늘 추천</div>
      ${deload ? '<div class="warn-line" style="margin:0 0 10px">디로딩 주예요 · 세트는 자동으로 절반, 무게는 그대로 두거나 10% 가볍게</div>' : ''}
      ${rec ? `<div class="reco-main">${dayBadge(rec.item.key)}<b>${esc(rec.day.title)}</b><span>${esc(rec.day.sub || '')}</span></div>
        <ul class="reco-why">${rec.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        ${rec.item.u !== sel.u ? `<button class="btn soft small" data-action="pick-item" data-u="${esc(rec.item.u)}">이 블록 고르기</button>` : '<div class="hint left tiny" style="margin:4px 0 0">지금 고른 블록이에요</div>'}` : ''}
      ${aiState.available ? '<button class="btn soft small ai-btn" data-action="ai-open">✦ AI 맞춤 추천 받기</button>' : ''}
    </section>`;
}

function weekCard(ctx, week, selU) {
  const routine = ctx.routine();
  const nxt = nextItem(week);
  const title = (k) => (getDay(routine, k) || {}).title || k;
  if (ctx.ui.weekEdit) {
    const rows = week.items.map((it, idx) => `
      <div class="wk-row ${it.done ? 'done' : ''}" style="${dayStyle(it.key)}">
        ${dayBadge(it.key)}
        <span class="wk-title">${esc(title(it.key))}${it.done ? ' <em>완료</em>' : nxt && nxt.u === it.u ? ' <em class="nx">다음</em>' : ''}</span>
        <button data-action="wk-move" data-u="${it.u}" data-d="-1" ${idx === 0 ? 'disabled' : ''} aria-label="앞으로">↑</button>
        <button data-action="wk-move" data-u="${it.u}" data-d="1" ${idx === week.items.length - 1 ? 'disabled' : ''} aria-label="뒤로">↓</button>
        ${it.done ? '<span class="wk-x"></span>' : `<button class="wk-del" data-action="wk-remove" data-u="${it.u}" aria-label="빼기">×</button>`}
      </div>`).join('');
    const addChips = routine.days.map((d) => `<button class="chip" style="${dayStyle(d.key)}" data-action="wk-add" data-key="${esc(d.key)}">+ ${esc(d.key)} ${esc(d.title)}</button>`).join('');
    return `
      <section class="card week editing">
        <div class="wk-head"><b>${week.no}주차 순서 편집</b><button class="mini" data-action="wk-edit-done">완료</button></div>
        ${rows}
        <div class="row-label" style="margin-top:12px">블록 추가 (같은 날을 한 번 더 넣을 수도 있어요)</div>
        <div class="chips small">${addChips}</div>
        <button class="btn soft" data-action="wk-refresh">새 주차 시작</button>
      </section>`;
  }
  const pills = week.items.map((it) => `
    <button class="wk-pill ${it.u === selU ? 'on' : ''} ${it.done ? 'done' : ''}" style="${dayStyle(it.key)}"
      data-action="pick-item" data-u="${it.u}" data-longpress="wk-edit">
      <b>${it.done ? '✓' : esc(it.key)}</b><span>${esc(title(it.key))}</span>${!it.done && nxt && nxt.u === it.u ? '<em>다음</em>' : ''}
    </button>`).join('');
  return `
    <section class="card week">
      <div class="wk-head"><b>${week.no}주차</b><span>${doneCount(week)}/${week.items.length} 완료</span>
        <button class="mini" data-action="wk-edit">순서 편집</button></div>
      <div class="wk-strip">${pills}</div>
      <p class="hint left tiny">길게 누르면 순서를 바꾸거나 블록을 추가할 수 있어요. 다 하지 않아도 새 주차로 넘어갈 수 있어요.</p>
      <button class="btn text small" data-action="wk-refresh">새 주차 시작</button>
    </section>`;
}

function renderStart(ctx) {
  const { state, ui } = ctx;
  const routine = ctx.routine();
  const s = state.settings;
  const week = ctx.week();
  const sel = week.items.find((i) => i.u === ui.startItem) || nextItem(week) || week.items[0];
  const day = sel.key;
  const info = getDay(routine, day);
  const groups = info.groups;
  const gyms = ctx.gymList();
  const gymId = ctx.currentGymId();

  const gymChips = gyms.map((g) => `
    <button class="chip ${g.id === gymId ? 'on' : ''}" data-action="pick-gym" data-gym="${esc(g.id)}">${esc(g.name)}</button>`).join('');

  const preview = groups.length ? groups.map((g) => `
    <div class="pv-group ${g.length > 1 ? 'ss' : ''}">
      ${g.length > 1 ? '<span class="ss-mark">⇄</span>' : ''}
      ${g.map((slot) => {
        const ex = getExercise(slot.ex);
        return `<div class="pv-row">
          <span class="pv-name">${ex.fixed ? '<i class="star">★</i>' : ''}${esc(ex.name)}${slot.badge ? `<span class="badge ${slot.badge}">${BADGE_LABEL[slot.badge]}</span>` : ''}</span>
          <span class="pv-sets">${slot.sets}×${slot.lo}~${slot.hi}</span>
        </div>`;
      }).join('')}
    </div>`).join('') : '<div class="empty">이 날에는 아직 종목이 없어요.<br>루틴 탭에서 종목을 추가해주세요.</div>';

  return `
    ${weekCard(ctx, week, sel.u)}
    ${recoCard(ctx, week, sel)}

    <section class="card hero" style="${dayStyle(day)}">
      <div class="hero-top">
        ${dayBadge(day, 'lg')}
        <div>
          <div class="hero-title">${esc(info.title)} <small>${esc(info.sub)}</small></div>
          <div class="hero-meta">⏱ 약 ${estimateMinutes(groups, s)}분 · ${groups.flat().length}종목${sel.done ? ' · 이번 주차에 이미 완료' : ''}</div>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="row-label">헬스장</div>
      <div class="chips">${gymChips}<button class="chip add" data-action="gym-add">+ 추가</button></div>
    </section>

    <section class="card">
      <div class="card-title">오늘 할 운동</div>
      ${preview}
    </section>

    <button class="btn primary big" data-action="start" ${groups.length ? '' : 'disabled'}>${esc(day)} ${esc(info.title)} 시작</button>
    <button class="btn soft" data-action="start-free">✦ 오늘은 자유 운동</button>
    <p class="hint tiny">루틴 없이 하고 싶은 종목을 그때그때 추가해요. 주차 순서에는 영향을 주지 않아요.</p>
    ${Power.card(ctx)}
    <p class="hint">시작하면 화면이 꺼지지 않게 유지하고, 세트를 기록할 때마다 휴식 타이머가 돌아가요.</p>
  `;
}

// ---------------- 진행 중 ----------------
function slotCard(ctx, session, slot) {
  const { state, ui } = ctx;
  const entry = session.entries[slot.id] || { ex: slot.ex, sets: [] };
  const exId = entry.ex;
  const ex = getExercise(exId);
  const hist = exerciseHistory(state.sessions, exId, { gymId: session.gymId, excludeId: session.id })
    .filter((h) => (h.date || 0) < session.startedAt);
  const last = hist[hist.length - 1];
  // 회색 숫자(미리 채움)는 헬스장과 상관없이 가장 최근 기록 기준
  const histAll = isGymSpecific(exId)
    ? exerciseHistory(state.sessions, exId, { excludeId: session.id }).filter((h) => (h.date || 0) < session.startedAt)
    : hist;
  const lastAny = histAll[histAll.length - 1];
  const sug = suggest(hist, slot, exId, state.settings);
  const best = bestOf(hist);
  const swapped = exId !== slot.ex;
  const bw = ex.equip === 'bodyweight';
  const gym = ctx.gymById(session.gymId);
  const note = gym && gym.notes ? gym.notes[exId] || '' : '';
  const gymSpecific = isGymSpecific(exId);
  const doneCount = entry.sets.filter((s) => s.done).length;
  const allDone = entry.sets.length > 0 && doneCount === entry.sets.length;
  const dOpts = detailOptions(exId);
  const detail = dOpts.includes(entry.detail) ? entry.detail : dOpts[0];

  const prMap = new Map(entryPRs(entry.sets, best, exId).map((p) => [p.i, p.kind]));
  let prevAuto = null;
  const rows = entry.sets.map((s, i) => {
    const pr = prMap.get(i);
    const af = autoFill(slot, entry.sets, i, lastAny, sug, prevAuto);
    prevAuto = af;
    const wVal = af.w === null ? '' : fmtKg(af.w);
    const no = ex.uni ? `${Math.floor(i / 2) + 1}<small>${i % 2 ? 'R' : 'L'}</small>` : `${i + 1}`;
    return `
      <div class="set-row ${s.done ? 'done' : ''}">
        <span class="set-no">${no}</span>
        <div class="reps wt">
          <button class="step" data-action="w-step" data-d="-1" data-slot="${slot.id}" data-i="${i}" aria-label="무게 내리기">−</button>
          <label class="inp w ${bw ? 'bw' : ''}">${bw ? `<button class="sign" data-action="w-sign" data-slot="${slot.id}" data-i="${i}" aria-label="플러스·마이너스 전환">±</button>` : ''}<input inputmode="decimal" enterkeyhint="next" data-field="w" data-slot="${slot.id}" data-i="${i}" value="${esc(wVal)}" class="${af.autoW && !s.done ? 'auto' : ''} ${Number(af.w) < 0 ? 'neg' : ''}" placeholder="${bw ? '0' : '−'}" aria-label="${i + 1}세트 무게(kg)"></label>
          <button class="step" data-action="w-step" data-d="1" data-slot="${slot.id}" data-i="${i}" aria-label="무게 올리기">+</button>
        </div>
        <div class="reps">
          <button class="step" data-action="rep-step" data-d="-1" data-slot="${slot.id}" data-i="${i}" aria-label="1회 빼기">−</button>
          <label class="inp r"><input inputmode="numeric" enterkeyhint="done" data-field="r" data-slot="${slot.id}" data-i="${i}" value="${esc(af.r ?? '')}" class="${af.autoR && !s.done ? 'auto' : ''}" aria-label="${i + 1}세트 ${ex.cardio ? '시간(분)' : ex.timed ? '시간(초)' : '횟수'}"></label>
          <button class="step" data-action="rep-step" data-d="1" data-slot="${slot.id}" data-i="${i}" aria-label="1회 더하기">+</button>
        </div>
        <button class="check ${s.done ? 'on' : ''}" data-action="done" data-slot="${slot.id}" data-i="${i}" aria-label="세트 완료">${s.done ? '✓' : ''}</button>
        ${pr ? `<span class="pr">${PR_LABEL[pr]}</span>` : ''}
      </div>`;
  }).join('');

  const memo = slot.memo && !swapped
    ? `<div class="note-line ${slot.badge || 'memo'}">${slot.badge ? `<span class="badge ${slot.badge}">${BADGE_LABEL[slot.badge]}</span>` : ''}${esc(slot.memo)}</div>`
    : '';
  const tip = ex.tip ? `<div class="cue">포인트 · ${esc(ex.tip)}</div>` : '';
  const recNote = entry.note ? `<div class="note-line rec">이번 메모 · ${esc(entry.note)}</div>` : '';
  const recOpen = ui.recNoteOpen && ui.recNoteOpen[slot.id];
  const recBox = recOpen ? `
    <div class="machine-note">
      <div class="mn-label">이번 기록 메모 · 다음 운동 때 '지난번' 옆에 보여요</div>
      <div class="chips small">${REC_CHIPS.map((c) => `<button class="chip ${entry.note && entry.note.split(' · ').includes(c) ? 'on' : ''}" data-action="rec-chip" data-slot="${slot.id}" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <input class="text-input" data-recnote="${slot.id}" maxlength="60" value="${esc(entry.note || '')}" placeholder="예: 한쪽씩, 의자 4칸, 그립 넓게">
    </div>` : '';
  const sugClass = { up: 'up', keep: 'keep', down: 'down', new: 'new', power: 'new' }[sug.type];

  const tools = [];
  tools.push(`<button class="tool" data-action="swap" data-slot="${slot.id}">종목 변경</button>`);
  tools.push(`<button class="tool" data-action="s-edit" data-slot="${slot.id}">편집</button>`);
  if (histAll.length) tools.push(`<button class="tool" data-action="exlog-open" data-ex="${esc(exId)}" data-gym="all">지난 기록 ${histAll.length}</button>`);
  if (ex.equip === 'barbell') tools.push(`<button class="tool" data-action="plates" data-slot="${slot.id}">원판·워밍업</button>`);
  if (gymSpecific) tools.push(`<button class="tool ${note ? 'has' : ''}" data-action="note-toggle" data-slot="${slot.id}">머신 메모${note ? ' •' : ''}</button>`);
  tools.push(`<button class="tool ${entry.note ? 'has' : ''}" data-action="rec-toggle" data-slot="${slot.id}">기록 메모${entry.note ? ' •' : ''}</button>`);
  tools.push(`<button class="tool" data-action="ex-info" data-open="settings" data-ex="${esc(exId)}">종목 설정</button>`);

  const noteOpen = ui.noteOpen && ui.noteOpen[slot.id];
  const noteBox = gymSpecific && noteOpen ? `
    <div class="machine-note">
      <div class="mn-label">${esc(gym ? gym.name : '기본 헬스장')} · ${esc(ex.name)}</div>
      <textarea data-note="${esc(exId)}" rows="2" placeholder="예: 의자 4칸, 도르래 2:1, 핀 7번">${esc(note)}</textarea>
    </div>` : '';

  return `
    <div class="ex-card ${allDone ? 'complete' : ''}" id="slot-${slot.id}">
      <div class="ex-head">
        <div class="ex-name"><button class="ex-link" data-action="ex-info" data-ex="${esc(exId)}">${ex.fixed ? '<i class="star">★</i>' : ''}${esc(ex.name)} <i class="ex-has">ⓘ</i></button><span class="tag">${esc(ex.target)}</span>${dOpts.length > 1 ? `<button class="detail-chip" data-action="detail-cycle" data-slot="${slot.id}" aria-label="세부 타겟 바꾸기">${esc(detail)}</button>` : `<span class="detail-chip static">${esc(detail)}</span>`}</div>
        <div class="ex-plan">${ex.uni ? `${evenSets(exId, slot.sets)}세트` : `${slot.sets}×`}${ex.uni ? '' : ''}${slot.lo}~${slot.hi}${ex.timed || ex.cardio ? repUnit(ex) : ''}${ex.uni ? '<small>좌우</small>' : ''}</div>
      </div>
      ${swapped ? `<div class="note-line swap"><span class="badge swap">대체</span>원래 ${esc(getExercise(slot.ex).name)}</div>` : ''}
      ${memo}
      ${tip}
      <div class="meta">${lastAny ? `지난번 ${esc(fmtDate(lastAny.date))}${lastAny.detail ? ` [${esc(lastAny.detail)}]` : ''}${gymSpecific ? ` · ${esc(ctx.gymName(lastAny.gymId))}` : ''} · ${esc(setsLabel(lastAny.sets, bw))}${ex.timed || ex.cardio ? ` (${repUnit(ex)})` : ''}` : `${esc(EQUIP_LABEL[ex.equip] || '')}`}${bw ? ' · 추가 중량 기준, 어시스트는 ±로 마이너스' : ''}</div>
      ${gymSpecific && lastAny && last !== lastAny ? `<div class="meta">${last ? `이 헬스장 지난번 ${esc(fmtDate(last.date))} · ${esc(setsLabel(last.sets, bw))}` : '이 헬스장에선 첫 기록이에요 · 머신 무게 감이 다를 수 있어요'}</div>` : ''}
      ${lastAny && lastAny.note ? `<div class="note-line last">지난번 메모 · ${esc(lastAny.note)}</div>` : ''}
      <div class="sug ${sugClass}">${esc(sug.text)}</div>
      ${(() => { const ov = doneCount ? overloadOf(exId, summarize(exId, doneSets(entry)), last) : null; return ov ? `<div class="ov-line">▲ 지난번보다 성장 · ${esc(ov.text)}</div>` : ''; })()}
      ${recNote}
      ${tools.length ? `<div class="tools">${tools.join('')}</div>` : ''}
      ${noteBox}
      ${recBox}
      <div class="sets ${ex.uni ? 'uni' : ''}">${entry.sets.length ? `<div class="set-head" aria-hidden="true"><span></span><span>${wLabel(ex)}</span><span>${repUnit(ex)}</span><span></span></div>` : ''}${rows}</div>
      <div class="set-actions">
        <button class="mini" data-action="add-set" data-slot="${slot.id}">+ 세트${ex.uni ? ' (좌우)' : ''}</button>
        ${entry.sets.length > (ex.uni ? 2 : 1) ? `<button class="mini ghost" data-action="remove-set" data-slot="${slot.id}">− 세트${ex.uni ? ' (좌우)' : ''}</button>` : ''}
      </div>
    </div>`;
}

function renderSession(ctx, session) {
  const groups = planOf(session, ctx.routine());
  const sum = sessionSummary(session);
  const total = Object.values(session.entries).reduce((a, e) => a + e.sets.length, 0);
  const body = groups.map((g) => {
    if (g.length === 1) return slotCard(ctx, session, g[0]);
    return `<div class="ss-group"><div class="ss-label">⇄ 번갈아 1세트씩</div>${g.map((s) => slotCard(ctx, session, s)).join('')}</div>`;
  }).join('');
  const pct = total ? Math.round((sum.sets / total) * 100) : 0;
  const title = session.dayTitle || (getDay(ctx.routine(), session.dayKey) || {}).title || session.dayKey;
  return `
    <section class="card session-head" style="${dayStyle(session.dayKey)}">
      <div class="hero-top">
        ${dayBadge(session.dayKey, 'lg')}
        <div style="flex:1;min-width:0">
          <div class="hero-title">${esc(title)}</div>
          <div class="hero-meta">${esc(ctx.gymName(session.gymId))} · ${fmtTime(session.startedAt)} 시작 · ${sum.sets}/${total}세트${session.deload ? ' · 디로딩' : ''}</div>
        </div>
        <button class="mini" data-action="s-settings" aria-label="오늘 운동 설정">설정</button>
      </div>
      <div class="progress"><i style="width:${pct}%"></i></div>
      ${ctx.ui.awakeFailed ? '<div class="warn-line">이 화면에서는 화면 꺼짐 방지가 안 돼요. 아이폰 설정 → 디스플레이 → 자동 잠금 시간을 늘려두세요.</div>' : ''}
    </section>
    ${body ? '<p class="hint left tiny">회색 숫자는 지난번 같은 세트의 기록이에요. 그대로 했으면 바로 ✓, 다르면 −/+로 고치세요. 목표는 카드의 제안을 참고하세요.</p>' : ''}
    ${body || `<section class="card free-empty"><div class="free-icon">✦</div><div class="card-title">오늘은 하고 싶은 대로!</div><p class="hint">아래 버튼으로 할 종목을 하나씩 추가하세요.<br>지난 기록과 증량 제안은 그대로 보여요.</p></section>`}
    <button class="btn ${body ? 'soft' : 'primary'}" data-action="s-add">+ 오늘 운동에 종목 추가</button>
    <button class="btn ${body ? 'primary big' : 'soft'}" data-action="finish">운동 완료</button>
    <button class="btn text" data-action="cancel-session">이번 기록 취소</button>
  `;
}

export function render(ctx) {
  const active = ctx.draft();
  return active ? renderSession(ctx, active) : renderStart(ctx);
}

// ---------------- 동작 ----------------
function draftEntry(ctx, slotId) {
  const d = ctx.draft();
  return d && d.entries[slotId];
}

function slotById(ctx, session, slotId) {
  return planOf(session, ctx.routine()).flat().find((s) => s.id === slotId);
}

function rowInputs(slotId, i) {
  const card = document.getElementById('slot-' + slotId);
  return {
    w: card && card.querySelector(`input[data-field="w"][data-i="${i}"]`),
    r: card && card.querySelector(`input[data-field="r"][data-i="${i}"]`),
  };
}

// 운동 중 종목 바꾸기: 세트·횟수 범위도 새 종목에 맞춤
// 우선순위: 루틴에 그 종목이 있으면 그 칸의 범위 → 종목 설정(내가 정한 값·AI) → 종목 기본값
// 원래 종목으로 되돌리면 원래 범위로 복구
function rangeFor(ctx, exId) {
  const r = ctx.routine();
  for (const day of (r && r.days) || []) {
    for (const s of day.groups.flat()) if (s.ex === exId) return { sets: s.sets, lo: s.lo, hi: s.hi };
  }
  const d = exDefaults(exId);
  return { sets: d.sets, lo: d.lo, hi: d.hi };
}
function applySwap(ctx, slotId, exId) {
  const d = ctx.draft();
  const entry = d && d.entries[slotId];
  if (!entry || entry.ex === exId) return false;
  const slot = planOf(d, ctx.routine()).flat().find((x) => x.id === slotId);
  entry.ex = exId;
  entry.detail = defaultDetail(exId);
  if (slot) {
    if (!slot.orig) slot.orig = { ex: slot.ex, sets: slot.sets, lo: slot.lo, hi: slot.hi };
    const rg = exId === slot.orig.ex ? slot.orig : rangeFor(ctx, exId);
    slot.lo = rg.lo; slot.hi = rg.hi;
    slot.sets = d.deload ? Math.max(1, Math.ceil(rg.sets / 2)) : rg.sets;
    if (exId === slot.orig.ex) delete slot.orig;
    const want = evenSets(exId, slot.sets);
    const doneN = entry.sets.filter((x) => x.done).length;
    while (entry.sets.length < want) entry.sets.push({ w: null, r: null, done: false });
    while (entry.sets.length > Math.max(want, doneN) && !entry.sets[entry.sets.length - 1].done) entry.sets.pop();
    // 바꾸기 전에 자동으로 들어간 무게·횟수(회색)는 지움
    for (const x of entry.sets) if (!x.done) { delete x.aw; delete x.ar; delete x.adjFrom; }
  }
  ctx.saveDraftNow();
  return true;
}

// 디로딩 주: 종목은 그대로, 세트만 절반(올림)
function applyDeload(session) {
  session.deload = true;
  for (const g of session.plan) {
    for (const slot of g) {
      slot.sets = Math.max(1, Math.ceil(slot.sets / 2));
      const e = session.entries[slot.id];
      if (e) e.sets = e.sets.slice(0, slot.sets);
    }
  }
}

// 오늘 운동 설정 (운동 중): 헬스장 · 이름 · 시작 시각 · 주차 블록 연결
function sessionSettingsHTML(ctx) {
  const d = ctx.draft();
  const gyms = ctx.gymList();
  const week = ctx.week();
  const routine = ctx.routine();
  const t = new Date(d.startedAt);
  const hhmm = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  const items = week.items.filter((it) => !it.done || it.u === d.weekItem);
  const title = (k) => (getDay(routine, k) || {}).title || k;
  return `
    <div class="modal-title">오늘 운동 설정</div>
    <p class="modal-sub">운동 중에 바꿔도 지금까지 입력한 세트는 그대로예요.</p>
    <div class="row-label">헬스장</div>
    <div class="chips small">${gyms.map((g) => `<button class="chip ${g.id === d.gymId ? 'on' : ''}" data-action="s-gym" data-gym="${esc(g.id)}">${esc(g.name)}</button>`).join('')}<button class="chip add" data-action="gym-add" data-from="session">+ 새 헬스장</button></div>
    <p class="hint left tiny">머신·케이블 종목의 지난 기록과 증량 제안이 이 헬스장 기준으로 바뀌어요.</p>
    <div class="row-label">운동 이름</div>
    <input class="text-input" data-s-title maxlength="20" value="${esc(d.dayTitle || '')}">
    <div class="row-label">시작 시각</div>
    <input class="text-input" type="time" data-s-start value="${hhmm}">
    <div class="row-label">주차에서 이 운동을 어느 블록으로 칠까요?</div>
    <div class="chips small">
      ${items.map((it) => `<button class="chip ${it.u === d.weekItem ? 'on' : ''}" data-action="s-week" data-u="${esc(it.u)}">${esc(it.key)} ${esc(title(it.key))}</button>`).join('')}
      <button class="chip ${!d.weekItem ? 'on' : ''}" data-action="s-week" data-u="">주차에 안 넣음</button>
    </div>
    <p class="hint left tiny">운동 완료를 누르면 고른 블록이 이번 주차에서 완료로 표시돼요.</p>
    <button class="btn soft" data-action="close-modal">닫기</button>`;
}

// 방금 끝낸 세트가 목표 횟수를 벗어나면 다음 세트(자동값인 칸만) 무게를 조절하고 안내 문구를 돌려줌
function applyInSetAdjust(entry, i, slot, settings, baseW) {
  const set = entry.sets[i];
  const adj = inSetAdjust(slot, entry.ex, set.w, set.r, settings);
  if (!adj) return '';
  const bw = getExercise(entry.ex).equip === 'bodyweight';
  const range = adj.lo === adj.hi ? `${adj.lo}회` : `${adj.lo}~${adj.hi}회`;
  const head = adj.dir < 0 ? `목표 ${range}보다 적어요` : `목표 ${range}보다 많아요`;
  const nextIdx = entry.sets.findIndex((s, k) => k > i && !s.done);
  const target = nextIdx >= 0 ? entry.sets[nextIdx] : null;
  const label = (w) => (bw ? (w > 0 ? `+${fmtKg(w)}kg` : w < 0 ? `어시스트 ${fmtKg(-w)}kg` : '맨몸') : `${fmtKg(w)}kg`);
  for (const s2 of entry.sets) if (s2.adjFrom === i) { delete s2.aw; delete s2.ar; delete s2.adjFrom; }
  if (!target) return adj.dir < 0 ? `${head} · 다음 운동 때 무게를 낮춰보세요` : `${head} · 다음 운동 때 증량해보세요`;
  if (adj.weight === null) return adj.dir < 0 ? `${head} · 다음 세트는 무게를 낮춰보세요` : `${head} · 다음 세트는 증량해보세요`;
  if (target.w !== null && target.w !== undefined) {
    return `${head} · 다음 세트 ${label(adj.weight)} 추천 (직접 입력한 값은 그대로 둘게요)`;
  }
  // 남은 자동값 세트를 같은 폭으로 옮김 (세트마다 무게가 달라도 차이를 유지)
  const delta = adj.weight - (Number(set.w) || 0);
  let moved = 0;
  entry.sets.forEach((s2, k) => {
    if (k <= i || s2.done || (s2.w !== null && s2.w !== undefined)) return;
    const base = baseW(k);
    if (base === null) return;
    let nw = Math.round((base + delta) * 100) / 100;
    if (!bw) nw = Math.max(0, nw);
    s2.aw = nw; s2.ar = adj.lo; s2.adjFrom = i; moved++;
  });
  if (!moved) return adj.dir < 0 ? `${head} · 다음 세트는 무게를 낮춰보세요` : `${head} · 다음 세트는 증량해보세요`;
  const amount = `${fmtKg(Math.abs(delta))}kg`;
  if (moved > 1) return adj.dir < 0 ? `${head} → 남은 세트 ${amount}씩 낮췄어요` : `${head} → 남은 세트 ${amount}씩 올렸어요`;
  const nextW = entry.sets[nextIdx].aw;
  return adj.dir < 0 ? `${head} → 다음 세트 ${label(nextW)}로 낮췄어요` : `${head} → 다음 세트 ${label(nextW)}로 올렸어요`;
}

export const actions = {
  'pick-item'(el, ctx) { ctx.ui.startItem = el.dataset.u; ctx.rerender(); },

  // ----- 주차 -----
  'wk-edit'(el, ctx) { ctx.ui.weekEdit = true; ctx.rerender(); },
  'wk-edit-done'(el, ctx) { ctx.ui.weekEdit = false; ctx.rerender(); },
  'wk-move'(el, ctx) { ctx.saveWeek(moveItem(ctx.week(), el.dataset.u, Number(el.dataset.d))); },
  'wk-remove'(el, ctx) {
    const w = removeItem(ctx.week(), el.dataset.u);
    if (!w.items.length) { ctx.toast('주차에 블록이 하나는 있어야 해요'); return; }
    ctx.saveWeek(w);
  },
  'wk-add'(el, ctx) { ctx.saveWeek(addItem(ctx.week(), el.dataset.key)); ctx.toast(`${el.dataset.key} 블록을 추가했어요`); },
  'wk-refresh'(el, ctx) {
    const w = ctx.week();
    const left = w.items.filter((i) => !i.done).map((i) => i.key);
    ctx.openModal(`
      <div class="modal-title">새 주차를 시작할까요?</div>
      <p class="modal-sub">${left.length ? `이번 주차에서 안 한 ${esc(left.join(', '))}는 건너뛰고` : '이번 주차를 마치고'} ${w.no + 1}주차를 루틴 순서대로 새로 시작해요. 지난 기록은 그대로예요.</p>
      <button class="btn primary" data-action="wk-refresh-confirm">${w.no + 1}주차 시작</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'wk-refresh-confirm'(el, ctx) {
    ctx.saveWeek(newWeek(ctx.routine(), ctx.week().no + 1));
    ctx.ui.startItem = null;
    ctx.ui.weekEdit = false;
    ctx.closeModal();
    ctx.toast('새 주차를 시작했어요');
  },
  'pick-gym'(el, ctx) { ctx.store.saveSettings({ gymId: el.dataset.gym }); },

  // ----- 운동 중 설정 -----
  's-settings'(el, ctx) { if (ctx.draft()) ctx.openModal(sessionSettingsHTML(ctx)); },
  's-gym'(el, ctx) {
    const d = ctx.draft();
    if (!d) return;
    d.gymId = el.dataset.gym;
    ctx.saveDraftNow();
    ctx.store.saveSettings({ gymId: d.gymId });
    ctx.openModal(sessionSettingsHTML(ctx));
    ctx.rerender();
  },
  's-week'(el, ctx) {
    const d = ctx.draft();
    if (!d) return;
    d.weekItem = el.dataset.u || '';
    ctx.saveDraftNow();
    ctx.openModal(sessionSettingsHTML(ctx));
    ctx.rerender();
  },

  // ----- 운동 중 종목 구성 편집 -----
  's-add'(el, ctx) { ctx.openModal(pickerHTML(ctx, 's-add', '')); },
  's-pick'(el, ctx) { ctx.openModal(pickerHTML(ctx, el.dataset.mode, el.dataset.slot)); },
  's-edit'(el, ctx) { openSlotEditor(ctx, el.dataset.slot); },
  's-apply'(el, ctx) { ctx.ui.sApply = !ctx.ui.sApply; openSlotEditor(ctx, el.dataset.slot); },
  's-num'(el, ctx) {
    const { slot: slotId, field } = el.dataset;
    const d = ctx.draft();
    const slot = planOf(d, ctx.routine()).flat().find((x) => x.id === slotId);
    if (!slot) return;
    const v = Math.max(1, slot[field] + Number(el.dataset.d));
    if (field === 'hi' && v < slot.lo) return;
    const patch = { [field]: v };
    if (field === 'lo' && v > slot.hi) patch.hi = v;
    editSessionPlan(ctx, (r, k) => E.updateSlot(r, k, slotId, patch), ctx.ui.sApply);
    if (field === 'sets') {
      const entry = ctx.draft().entries[slotId];
      while (entry.sets.length < v) entry.sets.push({ w: null, r: null, done: false });
      while (entry.sets.length > v && !entry.sets[entry.sets.length - 1].done) entry.sets.pop();
      ctx.saveDraftNow();
      ctx.rerender();
    }
    openSlotEditor(ctx, slotId);
  },
  's-move'(el, ctx) {
    editSessionPlan(ctx, (r, k) => E.moveGroup(r, k, el.dataset.slot, Number(el.dataset.d)), ctx.ui.sApply);
    openSlotEditor(ctx, el.dataset.slot);
  },
  's-link'(el, ctx) {
    editSessionPlan(ctx, (r, k) => E.linkWithNext(r, k, el.dataset.slot), ctx.ui.sApply);
    openSlotEditor(ctx, el.dataset.slot);
  },
  's-unlink'(el, ctx) {
    editSessionPlan(ctx, (r, k) => E.unlink(r, k, el.dataset.slot), ctx.ui.sApply);
    openSlotEditor(ctx, el.dataset.slot);
  },
  's-remove'(el, ctx) {
    const d = ctx.draft();
    const entry = d.entries[el.dataset.slot];
    const done = entry ? entry.sets.filter((x) => x.done).length : 0;
    ctx.openModal(`
      <div class="modal-title">${esc(getExercise(entry ? entry.ex : '').name)} 빼기</div>
      <p class="modal-sub">${done ? `완료한 세트 ${done}개도 오늘 기록에서 지워져요.` : '오늘 운동에서 이 종목을 뺄까요?'}${ctx.ui.sApply ? ' 루틴에서도 빠져요.' : ''}</p>
      <button class="btn danger" data-action="s-remove-confirm" data-slot="${esc(el.dataset.slot)}">빼기</button>
      <button class="btn text" data-action="s-edit" data-slot="${esc(el.dataset.slot)}">돌아가기</button>`);
  },
  's-remove-confirm'(el, ctx) {
    editSessionPlan(ctx, (r, k) => E.removeSlot(r, k, el.dataset.slot), ctx.ui.sApply);
    ctx.closeModal();
    ctx.toast('오늘 운동에서 뺐어요');
  },

  async 'start-free'(el, ctx) {
    unlockAudio();
    const session = {
      id: makeId('s'),
      schemaVersion: 2,
      dayKey: FREE_KEY,
      dayTitle: '자유 운동',
      gymId: ctx.currentGymId(),
      weekItem: '',
      status: 'active',
      startedAt: Date.now(),
      endedAt: null,
      plan: [],
      entries: {},
    };
    ctx.store.saveSession(session);
    ctx.ui.weekEdit = false;
    ctx.setDraft(session);
    const ok = await keepAwake(true);
    ctx.ui.awakeFailed = !ok;
    ctx.rerender();
    window.scrollTo({ top: 0 });
  },

  async start(el, ctx) {
    unlockAudio();
    const routine = ctx.routine();
    const s = ctx.state.settings;
    const week = ctx.week();
    const sel = week.items.find((i) => i.u === ctx.ui.startItem) || nextItem(week) || week.items[0];
    const session = buildSession({ routine, dayKey: sel.key, gymId: ctx.currentGymId(), weekItem: sel.u });
    if (s.deload && s.deload.active) applyDeload(session);
    ctx.store.saveSession(session);
    ctx.ui.startItem = null;
    ctx.ui.weekEdit = false;
    ctx.setDraft(session);
    const ok = await keepAwake(true);
    ctx.ui.awakeFailed = !ok;
    ctx.rerender();
    window.scrollTo({ top: 0 });
  },

  'rep-step'(el, ctx) {
    const { slot: slotId } = el.dataset;
    const i = Number(el.dataset.i);
    const entry = draftEntry(ctx, slotId);
    if (!entry || !entry.sets[i]) return;
    const { r } = rowInputs(slotId, i);
    const cur = Number(r && r.value) || 0;
    const step = getExercise(entry.ex).timed ? 5 : 1; // 시간 종목은 5초씩
    const next = Math.max(0, cur + Number(el.dataset.d) * step);
    entry.sets[i].r = next;
    if (r) { r.value = String(next); r.classList.remove('auto'); }
    ctx.saveDraftSoon();
  },

  'w-step'(el, ctx) {
    const { slot: slotId } = el.dataset;
    const i = Number(el.dataset.i);
    const entry = draftEntry(ctx, slotId);
    if (!entry || !entry.sets[i]) return;
    const ex = getExercise(entry.ex);
    const bw = ex.equip === 'bodyweight';
    const inc = incrementFor(ex, ctx.state.settings);
    const { w } = rowInputs(slotId, i);
    const raw = w ? String(w.value).replace(',', '.').trim() : '';
    const cur = raw === '' || raw === '-' || Number.isNaN(Number(raw)) ? 0 : Number(raw);
    let next = roundTo(cur + Number(el.dataset.d) * inc, ex.equip === 'barbell' ? inc : 0.5);
    if (!bw) next = Math.max(0, next);
    next = Math.round(next * 100) / 100;
    entry.sets[i].w = next;
    if (w) { w.value = fmtKg(next); w.classList.remove('auto'); w.classList.toggle('neg', next < 0); }
    ctx.saveDraftSoon();
  },

  // 맨몸 종목: 추가 중량 ↔ 어시스트(−) 전환
  'w-sign'(el, ctx) {
    const { slot: slotId } = el.dataset;
    const i = Number(el.dataset.i);
    const entry = draftEntry(ctx, slotId);
    if (!entry || !entry.sets[i]) return;
    const { w } = rowInputs(slotId, i);
    if (!w) return;
    const raw = String(w.value).replace(',', '.').trim();
    const n = Number(raw);
    if (!raw || raw === '-' || n === 0 || Number.isNaN(n)) {
      w.value = raw === '-' ? '' : '-';
      entry.sets[i].w = null;
      w.classList.remove('auto');
      w.classList.toggle('neg', w.value === '-');
      w.focus();
      return;
    }
    entry.sets[i].w = -n;
    w.value = fmtKg(-n);
    w.classList.remove('auto');
    w.classList.toggle('neg', -n < 0);
    ctx.saveDraftSoon();
  },

  'detail-cycle'(el, ctx) {
    const entry = draftEntry(ctx, el.dataset.slot);
    if (!entry) return;
    const opts = detailOptions(entry.ex);
    const cur = opts.includes(entry.detail) ? entry.detail : opts[0];
    entry.detail = nextDetail(entry.ex, cur);
    el.textContent = entry.detail;
    ctx.saveDraftSoon();
  },

  done(el, ctx) {
    unlockAudio();
    const session = ctx.draft();
    const { slot: slotId } = el.dataset;
    const i = Number(el.dataset.i);
    const entry = draftEntry(ctx, slotId);
    if (!entry || !entry.sets[i]) return;
    const set = entry.sets[i];
    if (set.done) {
      set.done = false;
      for (const s2 of entry.sets) if (s2.adjFrom === i) { delete s2.aw; delete s2.ar; delete s2.adjFrom; }
      ctx.saveDraftNow();
      ctx.rerender();
      return;
    }
    const inp = rowInputs(slotId, i);
    const wRaw = inp.w ? String(inp.w.value).replace(',', '.').trim() : String(set.w ?? '');
    const w = wRaw === '' || wRaw === '-' ? NaN : Number(wRaw);
    const r = inp.r ? Number(inp.r.value) : Number(set.r);
    const ex = getExercise(entry.ex);
    if (inp.w && (wRaw === '' || wRaw === '-' || Number.isNaN(w)) && (ex.equip !== 'bodyweight' || wRaw === '-')) {
      ctx.toast('무게를 입력해주세요');
      inp.w.focus();
      return;
    }
    if (!(r > 0)) {
      ctx.toast('횟수를 입력해주세요');
      inp.r && inp.r.focus();
      return;
    }
    set.w = Number.isFinite(w) ? w : 0;
    set.r = r;
    set.done = true;
    set.t = Date.now();

    const groups = planOf(session, ctx.routine());
    const group = groups.find((g) => g.some((s) => s.id === slotId)) || [];
    const slot = group.find((s) => s.id === slotId);
    const adjMsg = ctx.state.settings.autoAdjust === false ? '' : applyInSetAdjust(entry, i, slot, ctx.state.settings, (k) => {
      const v = rowInputs(slotId, k).w;
      const raw = v ? String(v.value).replace(',', '.').trim() : '';
      return raw === '' || raw === '-' || Number.isNaN(Number(raw)) ? null : Number(raw);
    })
    ctx.saveDraftNow();
    const nxt = nextUp(session, groups, slotId);
    const secs = restSecondsFor(slot, entry.ex, group.length > 1, ctx.state.settings);
    const nextName = nxt ? getExercise(session.entries[nxt.id].ex).name : '';
    if (nxt) {
      ctx.startRest(secs, { label: ex.name, next: nextName });
      const st = ctx.state.settings;
      if (st.iosTimer) runRestShortcut(st, secs);
    }
    if (adjMsg) ctx.toast(adjMsg, 3200);
    else if (!nxt) ctx.toast('모든 세트 완료! 아래에서 운동 완료를 눌러주세요');
    ctx.rerender();
  },

  'rec-toggle'(el, ctx) {
    ctx.ui.recNoteOpen = { ...(ctx.ui.recNoteOpen || {}), [el.dataset.slot]: !(ctx.ui.recNoteOpen || {})[el.dataset.slot] };
    ctx.rerender();
  },
  'rec-chip'(el, ctx) {
    const entry = draftEntry(ctx, el.dataset.slot);
    if (!entry) return;
    const parts = (entry.note || '').split(' · ').map((x) => x.trim()).filter(Boolean);
    const v = el.dataset.v;
    const exclusive = { '한쪽씩': '양쪽 동시', '양쪽 동시': '한쪽씩' };
    let next = parts.includes(v) ? parts.filter((x) => x !== v) : [...parts.filter((x) => x !== exclusive[v]), v];
    entry.note = next.join(' · ').slice(0, 60);
    ctx.saveDraftNow();
    ctx.rerender();
  },
  'add-set'(el, ctx) {
    const entry = draftEntry(ctx, el.dataset.slot);
    if (!entry) return;
    const n = getExercise(entry.ex).uni ? 2 : 1;
    for (let k = 0; k < n; k++) entry.sets.push({ w: null, r: null, done: false });
    ctx.saveDraftNow();
    ctx.rerender();
  },
  'remove-set'(el, ctx) {
    const entry = draftEntry(ctx, el.dataset.slot);
    const n = entry && getExercise(entry.ex).uni ? 2 : 1;
    if (!entry || entry.sets.length <= n) return;
    if (entry.sets.slice(-n).some((x) => x.done)) { ctx.toast('완료한 세트는 체크를 먼저 해제해주세요'); return; }
    for (let k = 0; k < n; k++) entry.sets.pop();
    ctx.saveDraftNow();
    ctx.rerender();
  },

  swap(el, ctx) {
    const session = ctx.draft();
    const slot = slotById(ctx, session, el.dataset.slot);
    if (!slot) return;
    const cur = session.entries[slot.id].ex;
    const options = [slot.ex, ...(slot.alts || [])];
    if (!options.includes(cur)) options.push(cur);
    ctx.openModal(`
      <div class="modal-title">종목 변경</div>
      <p class="modal-sub">기록은 바꾼 종목 이름으로 따로 쌓여요.</p>
      <div class="opt-list">
        ${options.map((id, k) => {
          const ex = getExercise(id);
          return `<button class="opt ${id === cur ? 'on' : ''}" data-action="swap-to" data-slot="${slot.id}" data-ex="${esc(id)}">
            <span>${esc(ex.name)}${k === 0 ? ' <em>루틴 기본</em>' : ''}${ex.detail && ex.detail !== '전체' ? ` <em class="d">${esc(ex.detail)}</em>` : ''}</span><small>${esc(ex.target)} · ${esc(EQUIP_LABEL[ex.equip] || '')}</small></button>`;
        }).join('')}
      </div>
      <button class="btn soft" data-action="s-pick" data-mode="s-swap" data-slot="${slot.id}">+ 목록에서 다른 종목 고르기</button>
      <button class="btn text" data-action="close-modal">닫기</button>`);
  },
  'swap-to'(el, ctx) {
    const entry = draftEntry(ctx, el.dataset.slot);
    if (!entry) return;
    const changed = applySwap(ctx, el.dataset.slot, el.dataset.ex);
    ctx.closeModal();
    ctx.rerender();
    if (changed) { const s = slotById(ctx, ctx.draft(), el.dataset.slot); s && ctx.toast(`${getExercise(el.dataset.ex).name} · ${s.sets}×${s.lo}~${s.hi}로 맞췄어요`); }
  },

  plates(el, ctx) {
    const session = ctx.draft();
    const slot = slotById(ctx, session, el.dataset.slot);
    const entry = session.entries[el.dataset.slot];
    const s = ctx.state.settings;
    const firstOpen = entry.sets.findIndex((x) => !x.done);
    const inp = rowInputs(el.dataset.slot, firstOpen >= 0 ? firstOpen : 0);
    let work = inp.w && inp.w.value ? Number(inp.w.value) : NaN;
    if (!(work > 0)) {
      const hist = exerciseHistory(ctx.state.sessions, entry.ex, { gymId: session.gymId, excludeId: session.id });
      work = suggest(hist, slot, entry.ex, s).weight || s.barWeight * 2;
    }
    ctx.ui.plateWeight = work;
    ctx.openModal(plateModal(work, s));
  },
  'plate-adjust'(el, ctx) {
    const s = ctx.state.settings;
    const step = Number(s.minPlate) * 2;
    ctx.ui.plateWeight = Math.max(s.barWeight, (ctx.ui.plateWeight || s.barWeight) + Number(el.dataset.d) * step);
    ctx.openModal(plateModal(ctx.ui.plateWeight, s));
  },

  'note-toggle'(el, ctx) {
    ctx.ui.noteOpen = ctx.ui.noteOpen || {};
    ctx.ui.noteOpen[el.dataset.slot] = !ctx.ui.noteOpen[el.dataset.slot];
    ctx.rerender();
  },

  finish(el, ctx) {
    const session = ctx.draft();
    const sum = sessionSummary({ ...session, endedAt: Date.now() });
    const prs = sessionPRs(ctx.state.sessions, session);
    const ovs = sessionOverloads(ctx.state.sessions, session);
    const routine = ctx.routine();
    const after = session.weekItem ? markDone(ctx.week(), session.weekItem, session.id) : ctx.week();
    const nx = nextItem(after);
    const next = nx ? nx.key : (routine.days[0] || {}).key;
    const nextDay = getDay(routine, next);
    const weekDone = isComplete(after);
    const open = Object.values(session.entries).reduce((a, e) => a + e.sets.filter((x) => !x.done).length, 0);
    ctx.openModal(`
      <div class="modal-title">오늘 운동 마무리</div>
      <div class="sum-grid">
        <div><b>${sum.sets}</b><span>완료 세트</span></div>
        <div><b>${sum.minutes ?? 0}분</b><span>운동 시간</span></div>
        <div><b>${sum.volume.toLocaleString()}</b><span>총 볼륨(kg)</span></div>
      </div>
      ${prs.length ? `<div class="pr-list"><div class="row-label">최고 기록</div>${prs.map((p) => `<div class="pr-item"><span class="pr">${PR_LABEL[p.kind]}</span>${esc(getExercise(p.ex).name)} ${fmtKg(p.w)}kg × ${p.r}회</div>`).join('')}</div>` : ''}
      ${ovs.length ? `<div class="pr-list ov-list"><div class="row-label">지난번보다 성장 · ${ovs.length}종목</div>${ovs.map((o) => `<div class="pr-item"><span class="ov">▲</span>${esc(getExercise(o.ex).name)} · ${esc(o.text)}</div>`).join('')}</div>` : ''}
      ${open ? `<p class="modal-sub">완료하지 않은 세트 ${open}개는 기록에서 빠져요.</p>` : ''}
      <p class="modal-sub">${weekDone ? `이번 주차 완료! 저장하면 <b>${after.no + 1}주차</b>가 시작돼요.` : `다음 순서: <b>${esc(next)} ${esc(nextDay ? nextDay.title : '')}</b>`}</p>
      <button class="btn primary" data-action="finish-confirm">완료 저장</button>
      <button class="btn text" data-action="close-modal">계속 운동하기</button>`);
  },
  async 'finish-confirm'(el, ctx) {
    const session = ctx.draft();
    session.status = 'done';
    session.endedAt = Date.now();
    ctx.saveDraftNow();
    let week = session.weekItem ? markDone(ctx.week(), session.weekItem, session.id) : ctx.week();
    const complete = isComplete(week);
    if (complete) week = newWeek(ctx.routine(), week.no + 1);
    ctx.store.saveSettings({ week, gymId: session.gymId });
    if (complete) setTimeout(() => ctx.toast(`이번 주차 완료! ${week.no}주차를 시작해요`), 2300);
    ctx.stopRest();
    ctx.setDraft(null);
    await keepAwake(false);
    ctx.closeModal();
    ctx.toast('기록을 저장했어요');
    ctx.rerender();
    window.scrollTo({ top: 0 });
  },

  'cancel-session'(el, ctx) {
    ctx.openModal(`
      <div class="modal-title">이번 기록을 취소할까요?</div>
      <p class="modal-sub">오늘 입력한 세트가 모두 지워지고 되돌릴 수 없어요.</p>
      <button class="btn danger" data-action="cancel-confirm">기록 지우기</button>
      <button class="btn text" data-action="close-modal">돌아가기</button>`);
  },
  async 'cancel-confirm'(el, ctx) {
    const session = ctx.draft();
    if (session) ctx.store.deleteSession(session.id);
    ctx.stopRest();
    ctx.setDraft(null);
    await keepAwake(false);
    ctx.closeModal();
    ctx.rerender();
  },

  'gym-add'(el, ctx) {
    const fromSession = el.dataset.from === 'session' && ctx.draft();
    ctx.openModal(`
      <div class="modal-title">헬스장 추가</div>
      ${fromSession ? '<p class="modal-sub">추가하면 지금 하는 운동도 이 헬스장 기록으로 바뀌어요. 머신 기록은 헬스장별로 따로 쌓여요.</p>' : ''}
      <input class="text-input" id="gym-name-input" maxlength="30" placeholder="예: 회사 앞 헬스장">
      <button class="btn primary" data-action="gym-add-confirm" ${fromSession ? 'data-from="session"' : ''}>추가</button>
      <button class="btn text" data-action="${fromSession ? 's-settings' : 'close-modal'}">${fromSession ? '돌아가기' : '닫기'}</button>`);
    setTimeout(() => { const i = document.getElementById('gym-name-input'); i && i.focus(); }, 50);
  },
  'gym-add-confirm'(el, ctx) {
    const input = document.getElementById('gym-name-input');
    const name = (input && input.value || '').trim();
    if (!name) { ctx.toast('이름을 입력해주세요'); return; }
    const id = makeId('g');
    ctx.store.saveGym({ id, name, notes: {}, createdAt: Date.now() });
    ctx.store.saveSettings({ gymId: id });
    const d = ctx.draft();
    if (el.dataset.from === 'session' && d) {
      d.gymId = id;
      ctx.saveDraftNow();
      ctx.toast(`${name}에서 운동 중으로 바꿨어요`);
      ctx.openModal(sessionSettingsHTML(ctx));
      ctx.rerender();
      return;
    }
    ctx.closeModal();
  },
};

// 진행 중 세션의 계획을 루틴 편집 함수로 바꾸고, 원하면 루틴에도 똑같이 반영
function editSessionPlan(ctx, fn, alsoRoutine) {
  const d = ctx.draft();
  if (!d) return;
  const routine = ctx.routine();
  const fake = { days: [{ key: d.dayKey, title: d.dayTitle || '', sub: '', groups: planOf(d, routine) }], customExercises: routine.customExercises };
  const r = fn(fake, d.dayKey);
  d.plan = r.days[0].groups;
  const ids = new Set(d.plan.flat().map((s) => s.id));
  for (const s of d.plan.flat()) {
    if (!d.entries[s.id]) {
      d.entries[s.id] = { ex: s.ex, detail: defaultDetail(s.ex), sets: Array.from({ length: evenSets(s.ex, s.sets) }, () => ({ w: null, r: null, done: false })) };
    }
  }
  for (const id of Object.keys(d.entries)) if (!ids.has(id)) delete d.entries[id];
  ctx.saveDraftNow();
  if (alsoRoutine && getDay(routine, d.dayKey)) ctx.updateRoutine((rt) => fn(rt, d.dayKey));
  ctx.rerender();
}

function openSlotEditor(ctx, slotId) {
  const d = ctx.draft();
  if (!d) return;
  const groups = planOf(d, ctx.routine());
  const gi = groups.findIndex((g) => g.some((s) => s.id === slotId));
  if (gi < 0) { ctx.closeModal(); return; }
  const slot = groups[gi].find((s) => s.id === slotId);
  const entry = d.entries[slotId];
  const ex = getExercise(entry ? entry.ex : slot.ex);
  const inSS = groups[gi].length > 1;
  const day = getDay(ctx.routine(), d.dayKey);
  const step = (label, field) => `<div class="rt-step"><span>${label}</span>
    <button data-action="s-num" data-field="${field}" data-d="-1" data-slot="${slotId}">−</button><b>${slot[field]}</b>
    <button data-action="s-num" data-field="${field}" data-d="1" data-slot="${slotId}">+</button></div>`;
  ctx.openModal(`
    <div class="modal-title">${esc(ex.name)} 편집</div>
    <p class="modal-sub">오늘 운동에 바로 적용돼요.</p>
    <div class="rt-steps">${step('세트', 'sets')}${step('최소 횟수', 'lo')}${step('최대 횟수', 'hi')}</div>
    <div class="rt-actions">
      <button data-action="s-move" data-d="-1" data-slot="${slotId}" ${gi === 0 ? 'disabled' : ''}>↑ 앞으로</button>
      <button data-action="s-move" data-d="1" data-slot="${slotId}" ${gi === groups.length - 1 ? 'disabled' : ''}>↓ 뒤로</button>
      ${inSS ? `<button data-action="s-unlink" data-slot="${slotId}">슈퍼세트 풀기</button>` : gi < groups.length - 1 ? `<button data-action="s-link" data-slot="${slotId}">다음 종목과 슈퍼세트</button>` : ''}
      <button class="del" data-action="s-remove" data-slot="${slotId}">이 종목 빼기</button>
    </div>
    ${day ? `<label class="toggle" style="margin-top:10px"><span>루틴(${esc(day.key)} ${esc(day.title)})에도 똑같이 반영</span><input type="checkbox" ${ctx.ui.sApply ? 'checked' : ''} data-action="s-apply" data-slot="${slotId}"><i></i></label>` : ''}
    <button class="btn text" data-action="close-modal">닫기</button>`);
}

// 종목 고르기 창에서 고른 결과 (오늘 운동용)
export function sessionPick(ctx, mode, slotId, exId, alsoRoutine) {
  const d = ctx.draft();
  if (!d) return;
  if (mode === 's-add') {
    editSessionPlan(ctx, (r, k) => E.addSlot(r, k, exId), alsoRoutine);
    tuneOnAdd(ctx, exId, `오늘 운동 '${d.dayTitle || ''}'에 추가`);
    ctx.toast(alsoRoutine ? '오늘 운동과 루틴에 추가했어요' : '오늘 운동에 추가했어요');
    setTimeout(() => { const cards = document.querySelectorAll('.ex-card'); const last = cards[cards.length - 1]; last && last.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
  } else if (mode === 's-swap') {
    editSessionPlan(ctx, (r, k) => E.addAlt(r, k, slotId, exId), alsoRoutine);
    if (applySwap(ctx, slotId, exId)) {
      ctx.rerender();
      const s = slotById(ctx, ctx.draft(), slotId);
      ctx.toast(s ? `${getExercise(exId).name} · ${s.sets}×${s.lo}~${s.hi}로 맞췄어요` : '종목을 바꿨어요');
    } else ctx.toast('종목을 바꿨어요');
  }
}

function plateModal(work, s) {
  const p = platesPerSide(work, s.barWeight, s.minPlate);
  const wu = warmups(work, s.barWeight, s.minPlate);
  const plateStr = (w) => {
    const r = platesPerSide(w, s.barWeight, s.minPlate);
    return r.perSide.length ? r.perSide.map(fmtKg).join(' + ') : '빈 봉';
  };
  return `
    <div class="modal-title">원판 계산기</div>
    <div class="plate-stepper">
      <button class="mini" data-action="plate-adjust" data-d="-1">−${fmtKg(s.minPlate * 2)}</button>
      <div class="plate-total">${fmtKg(work)}<small>kg</small></div>
      <button class="mini" data-action="plate-adjust" data-d="1">+${fmtKg(s.minPlate * 2)}</button>
    </div>
    <div class="plate-visual">${p.perSide.map((x) => `<span class="plate p${String(x).replace('.', '_')}">${fmtKg(x)}</span>`).join('') || '<span class="muted">빈 봉</span>'}</div>
    <p class="modal-sub">한쪽에 끼울 원판 (봉 ${fmtKg(s.barWeight)}kg 기준)${p.remainder ? ` · ${fmtKg(p.remainder)}kg는 맞출 수 없어요` : ''}</p>
    ${wu.length ? `<div class="row-label">준비 운동 세트</div>
    <div class="wu-list">${wu.map((x) => `<div class="wu"><b>${fmtKg(x.w)}kg × ${x.r}</b><span>${esc(plateStr(x.w))}</span></div>`).join('')}</div>
    <p class="modal-sub">준비 운동 세트는 기록하지 않아도 돼요.</p>` : ''}
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

// 입력 이벤트
export function onInput(el, ctx) {
  if (el.dataset.field) {
    const entry = draftEntry(ctx, el.dataset.slot);
    if (!entry) return;
    const set = entry.sets[Number(el.dataset.i)];
    if (!set) return;
    const v = el.value.trim().replace(',', '.');
    const n = Number(v);
    set[el.dataset.field] = v === '' || v === '-' || Number.isNaN(n) ? null : n;
    el.classList.remove('auto');
    if (el.dataset.field === 'w') el.classList.toggle('neg', v.startsWith('-'));
    ctx.saveDraftSoon();
  }
  if (el.dataset.recnote) {
    const entry = draftEntry(ctx, el.dataset.recnote);
    if (!entry) return;
    entry.note = el.value.slice(0, 60);
    ctx.saveDraftSoon();
  }
}

export function onChange(el, ctx) {
  if (el.dataset.note !== undefined) {
    const session = ctx.draft();
    const gymId = session ? session.gymId : ctx.currentGymId();
    const gym = ctx.gymById(gymId) || { id: 'default', name: '기본 헬스장', notes: {}, createdAt: Date.now() };
    const { virtual, ...base } = gym;
    const notes = { ...(base.notes || {}) };
    const text = el.value.trim();
    if (text) notes[el.dataset.note] = text; else delete notes[el.dataset.note];
    ctx.store.saveGym({ ...base, createdAt: base.createdAt || Date.now(), notes });
    ctx.toast('머신 메모 저장');
  }
  const d = ctx.draft();
  if (d && el.matches('[data-s-title]')) {
    d.dayTitle = el.value.trim().slice(0, 20) || d.dayTitle;
    ctx.saveDraftNow();
    ctx.rerender();
  }
  if (d && el.matches('[data-s-start]') && /^\d{2}:\d{2}$/.test(el.value)) {
    const [h, m] = el.value.split(':').map(Number);
    const t = new Date(d.startedAt);
    t.setHours(h, m, 0, 0);
    if (t.getTime() > Date.now()) t.setDate(t.getDate() - 1);
    d.startedAt = t.getTime();
    ctx.saveDraftNow();
    ctx.rerender();
  }
}

// 입력칸을 누른 뒤 첫 숫자를 치면 기존 값을 지우고 새로 입력 (60 → 7 누르면 7, 6070 안 됨)
// 맨몸 종목의 어시스트(−) 부호는 유지
export function onFocus(el) {
  if (el.matches && el.matches('input[data-field]')) el.dataset.fresh = '1';
}

export function onBeforeInput(e) {
  const el = e.target;
  if (!el.matches || !el.matches('input[data-field]') || el.dataset.fresh !== '1') return;
  delete el.dataset.fresh;
  if (e.inputType !== 'insertText' || !e.data || !/^[0-9.,]+$/.test(e.data)) return;
  e.preventDefault();
  const neg = el.dataset.field === 'w' && String(el.value).trim().startsWith('-');
  el.value = (neg ? '-' : '') + e.data;
  try { el.setSelectionRange(el.value.length, el.value.length); } catch (err) { /* 무시 */ }
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
