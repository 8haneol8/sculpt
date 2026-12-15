// 기록 화면: 지난 운동 목록 · 세트별 상세 · 종목별 전체 기록 · 삭제
import { getExercise } from '../logic/catalog.js';
import { getDay } from '../logic/routine.js';
import { unmarkSession } from '../logic/week.js';
import { sessionOverloads, finishedSessions, sessionSummary, sessionPRs, doneSets, estOf, isGymSpecific, PR_LABEL, loggedExercises, exerciseHistory, bestOf } from '../logic/stats.js';
import { esc, fmtDate, fmtTime, fmtKg, fmtW, dayBadge, setsLabel } from './common.js';

// ---------------- 종목 검색 ----------------
// 띄어쓰기 무시 + 초성 검색 (ㅂㅂㄹㅇ → 바벨로우)
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
function chosung(str) {
  return Array.from(str).map((ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch;
  }).join('');
}
const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
export function matchExercise(name, q) {
  const n = norm(name), k = norm(q);
  if (!k) return false;
  if (n.includes(k)) return true;
  return /^[ㄱ-ㅎ]+$/.test(k) && chosung(n).includes(k);
}

function searchResults(ctx, q) {
  if (!norm(q)) return '';
  const ids = loggedExercises(ctx.state.sessions).filter((id) => matchExercise(getExercise(id).name, q) || matchExercise(getExercise(id).target, q));
  if (!ids.length) return '<p class="hint left">이 이름으로 기록한 종목이 없어요.</p>';
  return ids.slice(0, 12).map((id) => {
    const ex = getExercise(id);
    const bw = ex.equip === 'bodyweight';
    const hist = exerciseHistory(ctx.state.sessions, id, {});
    const last = hist[hist.length - 1];
    const best = bestOf(hist);
    const gymSpecific = isGymSpecific(id);
    return `<div class="hs-item">
      <div class="hs-head"><b>${esc(ex.name)}</b><span>${hist.length}회 기록</span></div>
      ${last ? `<div class="hs-last">지난번 ${esc(fmtDate(last.date))}${gymSpecific ? ` · ${esc(ctx.gymName(last.gymId))}` : ''} · <b>${esc(setsLabel(last.sets, bw))}</b>${ex.timed ? ' (초)' : ''}</div>` : ''}
      ${last && last.note ? `<div class="hs-note">메모 · ${esc(last.note)}</div>` : ''}
      <div class="hs-best">최고 ${hist.length ? `${fmtW(best.weight, bw)}${bw && !best.weight ? '' : 'kg'}` : '-'}${best.e1rm > 0 ? ` · 추정 1RM ${fmtKg(Math.round(best.e1rm * 10) / 10)}kg` : ''}</div>
      <button class="btn soft small" data-action="exlog-open" data-ex="${esc(id)}" data-gym="all">세트별 전체 기록</button>
    </div>`;
  }).join('');
}

function searchCard(ctx) {
  const q = ctx.ui.hq || '';
  return `<section class="card hsearch">
    <input class="text-input" type="search" data-hsearch enterkeyhint="search" placeholder="종목 검색 (예: 바벨로우, ㅂㅂㄹㅇ)" value="${esc(q)}">
    <div id="hsearch-results">${searchResults(ctx, q)}</div>
  </section>`;
}

export function onInput(el, ctx) {
  if (el.matches && el.matches('[data-hsearch]')) {
    ctx.ui.hq = el.value;
    const box = document.getElementById('hsearch-results');
    if (box) box.innerHTML = searchResults(ctx, el.value);
  }
}

function sessionTitle(ctx, s) {
  return s.dayTitle || (getDay(ctx.routine(), s.dayKey) || {}).title || s.dayKey;
}

function detailHTML(ctx, s, prs, ovs = []) {
  const ovBy = new Map(ovs.map((o) => [o.slotId, o]));
  const prKey = new Map(prs.map((p) => [`${p.slotId}|${p.i}`, p.kind]));
  const order = Array.isArray(s.plan) ? s.plan.flat().map((x) => x.id) : Object.keys(s.entries);
  const ids = [...new Set([...order, ...Object.keys(s.entries)])].filter((id) => s.entries[id]);
  const blocks = ids.map((slotId) => {
    const e = s.entries[slotId];
    const sets = doneSets(e);
    if (!sets.length) return '';
    const ex = getExercise(e.ex);
    const bw = ex.equip === 'bodyweight';
    const vol = sets.reduce((a, x) => a + Math.max(0, bw ? 0 : Number(x.w)) * Number(x.r), 0);
    const best = Math.max(...sets.map((x) => estOf(e.ex, x.w, x.r)));
    const rows = sets.map((x, i) => {
      const kind = prKey.get(`${slotId}|${i}`);
      const time = x.t ? fmtTime(x.t) : '';
      return `<div class="lg-set ${kind ? 'is-pr' : ''}"><span class="no">${i + 1}</span><b>${fmtW(x.w, bw)}${bw && !Number(x.w) ? '' : '<small>kg</small>'} × ${x.r}${kind ? `<span class="pr">${PR_LABEL[kind]}</span>` : ''}</b><span class="est">${estOf(e.ex, x.w, x.r) > 0 ? `1RM ${fmtKg(Math.round(estOf(e.ex, x.w, x.r) * 10) / 10)}` : ''}</span><span class="tm">${time}</span></div>`;
    }).join('');
    return `
      <div class="hd-block">
        <div class="hd-head">
          <span class="hd-name">${ex.fixed ? '<i class="star">★</i>' : ''}${esc(ex.name)}</span>
          ${e.detail ? `<span class="detail-chip static">${esc(e.detail)}</span>` : ''}
          <button class="link" data-action="exlog-open" data-ex="${esc(e.ex)}" data-gym="${esc(isGymSpecific(e.ex) ? s.gymId : '')}">전체 기록 ›</button>
        </div>
        ${ovBy.get(slotId) ? `<div class="ov-line">▲ 지난번보다 성장 · ${esc(ovBy.get(slotId).text)}</div>` : ''}
        ${rows}
        <div class="lg-foot"><span>${sets.length}세트</span>${bw ? '' : `<span>볼륨 ${Math.round(vol).toLocaleString()}</span>`}${best > 0 ? `<span>최고 1RM ${fmtKg(Math.round(best * 10) / 10)}</span>` : ''}</div>
      </div>`;
  }).join('');
  return `
    <div class="hist-detail">
      ${blocks || '<div class="empty">완료한 세트가 없어요.</div>'}
      <div class="two-btn">
        <button class="btn soft" data-action="re-open" data-id="${esc(s.id)}">기록 수정</button>
        <button class="btn text danger-text" data-action="hist-delete" data-id="${esc(s.id)}">이 기록 삭제</button>
      </div>
    </div>`;
}

export function render(ctx) {
  const list = finishedSessions(ctx.state.sessions).reverse();
  if (!list.length) {
    return `<section class="card"><div class="empty">아직 완료한 운동이 없어요.<br>오늘 운동을 마치면 여기에 쌓여요.</div></section>`;
  }
  const open = ctx.ui.historyOpen || {};
  let lastMonth = '';
  return searchCard(ctx) + list.map((s) => {
    const d = new Date(s.startedAt);
    const month = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
    const header = month !== lastMonth ? `<div class="month">${month}</div>` : '';
    lastMonth = month;
    const sum = sessionSummary(s);
    const prs = sessionPRs(ctx.state.sessions, s);
    const ovs = sessionOverloads(ctx.state.sessions, s);
    const exNames = Object.values(s.entries).filter((e) => doneSets(e).length).map((e) => getExercise(e.ex).name);
    return `${header}
      <section class="card hist ${open[s.id] ? 'open' : ''}">
        <button class="hist-head" data-action="hist-toggle" data-id="${esc(s.id)}">
          ${dayBadge(s.dayKey)}
          <div class="hist-main">
            <div class="hist-title">${esc(fmtDate(s.startedAt))} · ${esc(sessionTitle(ctx, s))}</div>
            <div class="hist-meta">${esc(ctx.gymName(s.gymId))} · ${fmtTime(s.startedAt)}${s.endedAt ? `~${fmtTime(s.endedAt)}` : ''} · ${sum.minutes ?? '-'}분 · ${sum.sets}세트 · ${sum.volume.toLocaleString()}kg</div>
            ${open[s.id] ? '' : `<div class="hist-ex">${esc(exNames.join(' · '))}</div>`}
          </div>
          <span class="hist-badges">${prs.length ? `<span class="pr">PR ${prs.length}</span>` : ''}${ovs.length ? `<span class="ov-badge">▲ ${ovs.length}</span>` : ''}</span>
        </button>
        ${open[s.id] ? detailHTML(ctx, s, prs, ovs) : ''}
      </section>`;
  }).join('');
}

export const actions = {
  'hist-toggle'(el, ctx) {
    ctx.ui.historyOpen = ctx.ui.historyOpen || {};
    ctx.ui.historyOpen[el.dataset.id] = !ctx.ui.historyOpen[el.dataset.id];
    ctx.rerender();
  },
  'hist-delete'(el, ctx) {
    ctx.openModal(`
      <div class="modal-title">이 기록을 삭제할까요?</div>
      <p class="modal-sub">삭제하면 되돌릴 수 없어요. 그래프와 최고 기록에서도 빠져요.</p>
      <button class="btn danger" data-action="hist-delete-confirm" data-id="${esc(el.dataset.id)}">삭제</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'hist-delete-confirm'(el, ctx) {
    ctx.store.deleteSession(el.dataset.id);
    const w = ctx.week();
    if (w.items.some((i) => i.done === el.dataset.id)) ctx.saveWeek(unmarkSession(w, el.dataset.id));
    ctx.closeModal();
    ctx.toast('삭제했어요');
  },
};
