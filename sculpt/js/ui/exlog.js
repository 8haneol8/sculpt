// 종목별 전체 기록 (어느 화면에서든 열 수 있는 상세 기록 창)
import { getExercise } from '../logic/catalog.js';
import { exerciseHistory, estOf, isGymSpecific, getBodyweight, entryPRs, bestOf, PR_LABEL, overloadOf } from '../logic/stats.js';
import { EQUIP_LABEL } from '../config/routine.js';
import { esc, fmtKg, fmtDate, fmtW } from './common.js';

function delta(cur, prev) {
  if (!(prev > 0)) return '';
  const d = Math.round((cur - prev) * 10) / 10;
  if (Math.abs(d) < 0.05) return '<span class="dl same">=</span>';
  return d > 0 ? `<span class="dl up">▲${fmtKg(d)}</span>` : `<span class="dl down">▼${fmtKg(-d)}</span>`;
}

export function exerciseLogHTML(ctx, exId, gymId) {
  const ex = getExercise(exId);
  const gymSpecific = isGymSpecific(exId);
  const gyms = ctx.gymList();
  // 머신·케이블: 기본은 모든 헬스장 기록(헬스장 이름 표시), 칩으로 한 곳만 골라볼 수 있음
  const g = gymSpecific && gymId && gymId !== 'all' && ctx.gymById(gymId) ? gymId : null;
  const hist = exerciseHistory(ctx.state.sessions, exId, { gymId: g });
  // 비교(PR·성장)는 같은 헬스장 기록끼리만
  const sameGym = (h, list) => (gymSpecific ? list.filter((x) => x.gymId === h.gymId) : list);
  const bw = ex.equip === 'bodyweight';
  const unit = bw ? (getBodyweight() ? 'kg' : '') : 'kg';

  const rows = hist.map((h, idx) => {
    const before = sameGym(h, hist.slice(0, idx));
    const prev = before[before.length - 1];
    const prMap = new Map(entryPRs(h.sets, bestOf(before), exId).map((p) => [p.i, p.kind]));
    const ov = overloadOf(exId, h, prev);
    const sets = h.sets.map((s, i) => {
      const est = estOf(exId, s.w, s.r);
      const kind = prMap.get(i);
      return `<div class="lg-set ${kind ? 'is-pr' : ''}"><span class="no">${i + 1}</span><b>${fmtW(s.w, bw)}${bw && !s.w ? '' : `<small>${bw ? 'kg' : unit}</small>`} × ${s.r}${kind ? `<span class="pr">${PR_LABEL[kind]}</span>` : ''}</b>${est > 0 ? `<span class="est">1RM ${fmtKg(Math.round(est * 10) / 10)}</span>` : '<span class="est"></span>'}</div>`;
    }).join('');
    return { date: h.date, html: `
      <div class="lg-item">
        <div class="lg-head">
          <span class="lg-date">${esc(fmtDate(h.date, true))}</span>
          ${h.detail ? `<span class="detail-chip static">${esc(h.detail)}</span>` : ''}
          <span class="lg-gym">${esc(ctx.gymName(h.gymId))}</span>
        </div>
        ${ov ? `<div class="ov-line">▲ ${esc(ov.text)}</div>` : ''}
        ${sets}
        <div class="lg-foot">
          <span>최고 ${fmtW(h.topWeight, bw)}${bw && !h.topWeight ? '' : 'kg'} ${delta(h.topWeight, prev && prev.topWeight)}</span>
          <span>1RM ${fmtKg(Math.round(h.bestE1rm * 10) / 10)} ${delta(Math.round(h.bestE1rm * 10) / 10, prev && Math.round(prev.bestE1rm * 10) / 10)}</span>
          <span>볼륨 ${Math.round(h.volume).toLocaleString()}</span>
        </div>
      </div>` };
  }).reverse().map((x) => x.html).join('');

  const gymChips = gymSpecific ? `<div class="chips small"><button class="chip ${g ? '' : 'on'}" data-action="exlog-gym" data-ex="${esc(exId)}" data-gym="all">전체</button>${gyms.map((x) => `<button class="chip ${x.id === g ? 'on' : ''}" data-action="exlog-gym" data-ex="${esc(exId)}" data-gym="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>` : '';

  return `
    <div class="modal-title">${ex.fixed ? '<i class="star">★</i>' : ''}${esc(ex.name)}</div>
    <p class="modal-sub">${esc(ex.target)} · ${esc(EQUIP_LABEL[ex.equip] || '')} · 기록 ${hist.length}회${gymSpecific ? ' · 비교(PR·성장)는 같은 헬스장끼리' : ''}${bw ? (getBodyweight() ? ` · 1RM은 체중 ${fmtKg(getBodyweight())}kg 포함` : ' · 설정에서 체중을 넣으면 1RM도 계산돼요') : ''}</p>
    ${gymChips}
    <div class="lg-list">${rows || '<div class="empty">아직 기록이 없어요.</div>'}</div>
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

export function openExerciseLog(ctx, exId, gymId) {
  ctx.openModal(exerciseLogHTML(ctx, exId, gymId));
}

export const actions = {
  'exlog-open'(el, ctx) { openExerciseLog(ctx, el.dataset.ex, el.dataset.gym); },
  'exlog-gym'(el, ctx) { openExerciseLog(ctx, el.dataset.ex, el.dataset.gym); },
};
