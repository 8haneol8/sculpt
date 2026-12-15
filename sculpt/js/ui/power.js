// 파워·운동능력 블록: 오늘 탭 시작 화면의 카드 + 시작
import { POWER_BLOCKS, PATTERNS } from '../config/power.js';
import { getExercise, defaultDetail, evenSets } from '../logic/catalog.js';
import { makeId } from '../logic/routine.js';
import { esc, PWR_KEY } from './common.js';
import { keepAwake, unlockAudio } from './timer.js';

const blockOf = (key) => POWER_BLOCKS.find((b) => b.key === key) || POWER_BLOCKS[0];

function powerDone(sessions) {
  return Object.values(sessions || {}).filter((s) => s.dayKey === PWR_KEY && s.status === 'done')
    .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
}

export function nextBlockKey(sessions) {
  const done = powerDone(sessions);
  const last = done[done.length - 1];
  if (!last || !last.powerBlock) return POWER_BLOCKS[0].key;
  const i = POWER_BLOCKS.findIndex((b) => b.key === last.powerBlock);
  return POWER_BLOCKS[(i + 1) % POWER_BLOCKS.length].key;
}

function patternFor(exId, n) {
  const list = PATTERNS[exId];
  return list ? list[n % list.length] : '';
}

function slotLine(s) {
  const ex = getExercise(s.ex);
  const unit = ex.timed ? '초' : '회';
  const rng = s.lo === s.hi ? `${s.lo}` : `${s.lo}~${s.hi}`;
  return `<div class="pv-row"><span class="pv-name">${esc(ex.name)}</span><span class="pv-sets">${ex.uni ? `좌우 ${s.sets / 2}×${rng}` : `${s.sets}×${rng}`}${unit}</span></div>`;
}

export function minutesOf(block) {
  // 좌우 종목은 왼·오를 이어서 하고 쉬는 기준
  let sec = 0;
  for (const s of block.groups.flat()) {
    const ex = getExercise(s.ex);
    const work = ex.timed ? s.hi : ['sprint', 'shuttle'].includes(s.ex) ? 40 : 12;
    const rest = s.ex === 'dyn_warmup' ? 0 : ex.timed ? 30 : 60;
    sec += ex.uni ? (s.sets / 2) * (work * 2 + rest) : s.sets * (work + rest);
  }
  return Math.round(sec / 60);
}

export function card(ctx) {
  const next = nextBlockKey(ctx.state.sessions);
  const pick = ctx.ui.pwrPick || next;
  const b = blockOf(pick);
  const n = powerDone(ctx.state.sessions).length;
  const chips = POWER_BLOCKS.map((x) => `<button class="chip ${x.key === pick ? 'on' : ''}" data-action="pwr-pick" data-k="${x.key}">${esc(x.title)}${x.key === next ? ' <em>다음</em>' : ''}</button>`).join('');
  const pat = b.groups.flat().filter((s) => s.pattern).map((s) => `<div class="pwr-pat">이번 패턴 · ${esc(getExercise(s.ex).name)}: ${esc(patternFor(s.ex, n))}</div>`).join('');
  return `<section class="card pwr-card">
    <div class="pwr-head"><span class="day-badge md" style="--head-l:#dff3ff;--deep-l:#1677b8;--head-d:#16303f;--deep-d:#6cc4ff">⚡</span>
      <div><b>파워 · 운동신경</b><small>주차와 별개 · 아무 때나 약 ${minutesOf(b)}분 · 주 2~3회</small></div></div>
    <div class="chips small">${chips}</div>
    <div class="pwr-sub">${esc(b.sub)}</div>
    <div class="pv-group">${b.groups.flat().map(slotLine).join('')}</div>
    ${pat}
    <button class="btn soft" data-action="pwr-start">⚡ ${esc(b.title)} 시작</button>
    <p class="hint left tiny">매 반복 최대 속도로, 느려지면 세트를 끝내요. 무게 칸은 공·덤벨 무게, 메모에 박스 높이나 거리를 적어두세요. 장비가 없으면 종목 변경에서 대체 종목으로 바꿔요.</p>
  </section>`;
}

export const actions = {
  'pwr-pick'(el, ctx) { ctx.ui.pwrPick = el.dataset.k; ctx.rerender(); },
  async 'pwr-start'(el, ctx) {
    if (ctx.draft()) return;
    unlockAudio();
    const b = blockOf(ctx.ui.pwrPick || nextBlockKey(ctx.state.sessions));
    const n = powerDone(ctx.state.sessions).length;
    const plan = b.groups.map((g) => g.map((s) => ({
      id: `${b.key}-${Math.random().toString(36).slice(2, 8)}`,
      ex: s.ex, sets: s.sets, lo: s.lo, hi: s.hi, alts: [...(s.alts || [])],
      memo: s.pattern ? `이번 패턴 · ${patternFor(s.ex, n)}` : '', badge: '',
    })));
    const entries = {};
    for (const slot of plan.flat()) {
      entries[slot.id] = { ex: slot.ex, detail: defaultDetail(slot.ex), sets: Array.from({ length: evenSets(slot.ex, slot.sets) }, () => ({ w: null, r: null, done: false })) };
    }
    const session = {
      id: makeId('s'), schemaVersion: 2, dayKey: PWR_KEY, dayTitle: `파워 · ${b.title}`,
      powerBlock: b.key, gymId: ctx.currentGymId(), weekItem: '', status: 'active',
      startedAt: Date.now(), endedAt: null, plan, entries,
    };
    ctx.store.saveSession(session);
    ctx.ui.pwrPick = null;
    ctx.setDraft(session);
    const ok = await keepAwake(true);
    ctx.ui.awakeFailed = !ok;
    ctx.rerender();
    window.scrollTo({ top: 0 });
  },
};
