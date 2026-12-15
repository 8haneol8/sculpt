// =============================================================
// AI 맞춤 추천 (그날 운동)
// claude.ai 페이지의 sample 기능으로 Claude에게 오늘 운동을 물어봄.
// 쓸 수 없는 환경(로그인 안 함, PWA 등)에서는 버튼이 보이지 않고 규칙 기반 추천만 보여줌.
// =============================================================
import { MUSCLE_GROUPS, EQUIP_LABEL } from '../config/routine.js';
import { getExercise, allExerciseIds, defaultDetail, evenSets, exDefaults, getOverride } from '../logic/catalog.js';
import { makeId } from '../logic/routine.js';
import { doneSets, finishedSessions } from '../logic/stats.js';
import { routineWeekly, recentLoad } from '../logic/recommend.js';
import { extractJSON } from '../logic/routineFormat.js';
import { esc, FREE_KEY } from './common.js';
import { keepAwake, unlockAudio } from './timer.js';

export const aiState = { available: false, sample: null, busy: false, result: null, error: '' };

export function initAI(ctx) {
  try {
    const c = typeof window !== 'undefined' ? window.claude : null;
    if (!c || typeof c.use !== 'function') return;
    c.use('sample').then((s) => {
      if (!s) return;
      aiState.sample = s;
      aiState.available = true;
      ctx.rerender();
    }).catch(() => {});
  } catch (e) { /* 없음 */ }
}

const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const WD = ['일', '월', '화', '수', '목', '금', '토'];

function buildPrompt(ctx) {
  const s = ctx.state.settings;
  const routine = ctx.routine();
  const week = ctx.week();
  const now = Date.now();
  const minutes = ctx.ui.aiMin || 60;
  const note = (ctx.ui.aiNote || '').trim();
  const goal = (s.goalNote || '').trim();

  const routineTxt = routine.days.map((d) => {
    const it = week.items.find((i) => i.key === d.key);
    const st = it && it.done ? ' (이번 주차 완료)' : '';
    const ex = d.groups.map((g) => g.map((x) => `${getExercise(x.ex).name} ${x.sets}×${x.lo}~${x.hi}`).join(' ⇄ ')).join(' / ');
    return `- ${d.key} ${d.title}${st}: ${ex}`;
  }).join('\n');

  const recent = finishedSessions(ctx.state.sessions).filter((x) => x.startedAt >= now - 14 * 86400000);
  const recentTxt = recent.length ? recent.map((x) => {
    const mins = x.endedAt ? Math.round((x.endedAt - x.startedAt) / 60000) : '?';
    const ex = Object.values(x.entries || {}).map((e) => {
      const sets = doneSets(e);
      if (!sets.length) return '';
      return `  · ${getExercise(e.ex).name}${e.detail && e.detail !== '전체' ? `(${e.detail})` : ''}: ${sets.map((t) => `${t.w}×${t.r}`).join(', ')}`;
    }).filter(Boolean).join('\n');
    return `${fmtDate(x.startedAt)} ${x.dayTitle || ''} (${mins}분, ${ctx.gymName(x.gymId)})\n${ex}`;
  }).join('\n') : '(최근 14일 기록 없음)';

  const target = routineWeekly(routine);
  const { vol, last } = recentLoad(ctx.state.sessions, now);
  const loadTxt = Object.keys(MUSCLE_GROUPS).filter((g) => MUSCLE_GROUPS[g].target !== null).map((g) => {
    const h = last[g] ? Math.round((now - last[g]) / 3600000) : null;
    return `- ${MUSCLE_GROUPS[g].label}: 최근 7일 ${vol[g] || 0}세트 / 루틴 한 바퀴 ${target[g] || 0}세트, 마지막 ${h === null ? '기록 없음' : `${h}시간 전`}`;
  }).join('\n');

  const catalog = allExerciseIds().map((id) => {
    const e = getExercise(id);
    return `${id}: ${e.name} (${MUSCLE_GROUPS[e.group]?.label || ''}, ${e.target || ''}, ${EQUIP_LABEL[e.equip] || e.equip})`;
  }).join('\n');

  const budget = Math.max(6, Math.round(minutes / 3.2));
  return `당신은 근비대 전문 퍼스널 트레이너예요. 아래 사용자 기록을 보고 "오늘 하루" 운동을 짜주세요.

[오늘] ${fmtDate(now)} (${WD[new Date(now).getDay()]}) · 헬스장: ${ctx.gymName(ctx.currentGymId())} · 쓸 수 있는 시간: ${minutes}분
[오늘 상태·요청] ${note || '(없음)'}
[사용자 목표] ${goal || '(따로 적지 않음 — 루틴 구성에서 우선순위를 추론)'}
[체중] ${s.bodyweight ? `${s.bodyweight}kg` : '모름'}

[현재 루틴 (순환식, 요일 고정 아님)]
${routineTxt}

[부위별 최근 부하]
${loadTxt}

[최근 14일 기록 (무게kg×횟수, 음수 무게 = 어시스트)]
${recentTxt}

[규칙]
1. 24시간 안에 많이 한 부위는 피하거나 가볍게, 최근 7일 부족한 부위를 우선하세요.
2. 이 사용자의 실제 속도는 세트당 약 3분이에요. 총 세트는 ${budget}세트 안팎으로 맞추세요.
3. 메인 복합 종목 1~2개를 먼저(4~8회), 그다음 보조(8~15회), 고립(12~20회) 순서로.
4. 시간을 아끼려면 서로 겹치지 않는 부위끼리 슈퍼세트(한 그룹에 2개)로 묶으세요.
5. 종목은 반드시 아래 목록의 id만 쓰세요. 헬스장 장비가 다를 수 있으니 흔한 장비 위주로.
6. 오늘 상태·요청이 있으면 그것을 가장 먼저 반영하세요(통증 부위는 빼기).

[종목 목록 id: 이름]
${catalog}

[출력] 설명 없이 JSON 하나만:
{"title":"오늘 운동 이름(12자 이내)","reason":"왜 이렇게 짰는지 2~3문장, 기록의 숫자를 근거로","groups":[[{"ex":"종목id","sets":3,"lo":8,"hi":12,"memo":"짧은 팁(선택)"}],[{"ex":"...","sets":3,"lo":10,"hi":15},{"ex":"...","sets":3,"lo":12,"hi":20}]]}
groups의 각 배열은 순서대로 하는 묶음이고, 2개가 들어 있으면 번갈아 하는 슈퍼세트예요.`;
}

function validate(raw) {
  const ids = new Set(allExerciseIds());
  const groups = (Array.isArray(raw && raw.groups) ? raw.groups : []).slice(0, 8).map((g) =>
    (Array.isArray(g) ? g : [g]).filter((x) => x && ids.has(x.ex)).slice(0, 3).map((x) => {
      const lo = Math.max(1, Math.min(30, Math.round(Number(x.lo) || 8)));
      const hi = Math.max(lo, Math.min(40, Math.round(Number(x.hi) || lo + 4)));
      return { ex: x.ex, sets: Math.max(1, Math.min(6, Math.round(Number(x.sets) || 3))), lo, hi, memo: String(x.memo || '').slice(0, 60) };
    })).filter((g) => g.length);
  if (!groups.length) throw new Error('추천에 쓸 수 있는 종목이 없었어요. 다시 시도해주세요.');
  return { title: String(raw.title || 'AI 추천').slice(0, 16), reason: String(raw.reason || '').slice(0, 400), groups };
}

function modalHTML(ctx) {
  const s = ctx.state.settings;
  const mins = [30, 45, 60, 75];
  const cur = ctx.ui.aiMin || 60;
  const r = aiState.result;
  let body = '';
  if (aiState.busy) {
    body = '<div class="ai-wait"><i></i><span>기록을 보고 오늘 운동을 짜는 중이에요…</span></div>';
  } else if (aiState.error) {
    body = `<p class="hint err left">${esc(aiState.error)}</p>`;
  } else if (r) {
    const total = r.groups.flat().reduce((a, x) => a + x.sets, 0);
    body = `<div class="ai-result">
      <div class="ai-title">${esc(r.title)} <small>${total}세트 · 약 ${Math.round(total * 3.2)}분</small></div>
      ${r.reason ? `<p class="ai-reason">${esc(r.reason)}</p>` : ''}
      ${r.groups.map((g) => `<div class="pv-group ${g.length > 1 ? 'ss' : ''}">${g.length > 1 ? '<span class="ss-mark">⇄</span>' : ''}${g.map((x) => {
        const e = getExercise(x.ex);
        return `<div class="pv-row"><span class="pv-name">${e.fixed ? '<i class="star">★</i>' : ''}${esc(e.name)}</span><span class="pv-sets">${x.sets}×${x.lo}~${x.hi}</span></div>${x.memo ? `<div class="ai-memo">${esc(x.memo)}</div>` : ''}`;
      }).join('')}</div>`).join('')}
    </div>
    <button class="btn primary big" data-action="ai-start">이걸로 운동 시작</button>`;
  }
  return `
    <div class="modal-title">AI 맞춤 추천</div>
    <p class="modal-sub">최근 기록·루틴·오늘 상태를 Claude에게 보내 오늘 할 운동을 짜요. 시작하면 자유 운동으로 기록되고, 주차 순서는 그대로예요.</p>
    <div class="row-label">쓸 수 있는 시간</div>
    <div class="chips small">${mins.map((m) => `<button class="chip ${m === cur ? 'on' : ''}" data-action="ai-min" data-v="${m}">${m}분</button>`).join('')}</div>
    <div class="row-label">오늘 상태·요청 (선택)</div>
    <textarea class="rt-memo" data-ai-note rows="2" maxlength="200" placeholder="예: 어깨가 조금 뻐근해요 / 하체는 빼고 / 덤벨만 있어요">${esc(ctx.ui.aiNote || '')}</textarea>
    <details class="adv" ${s.goalNote ? '' : 'open'}><summary>내 운동 목표 (한 번 적으면 계속 써요)</summary>
      <textarea class="rt-memo" data-ai-goal rows="3" maxlength="400" placeholder="예: 근비대. 등(광배 하부)·어깨·복근 우선, 팔은 적게. 3대 무게도 늘리고 싶음. 1시간 안.">${esc(s.goalNote || '')}</textarea>
    </details>
    <button class="btn ${r ? 'soft' : 'primary'}" data-action="ai-run" ${aiState.busy ? 'disabled' : ''}>${r ? '다시 추천 받기' : '추천 받기'}</button>
    ${body}
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

function refresh(ctx) {
  const m = document.getElementById('modal');
  if (ctx.ui.aiOpen && m && m.classList.contains('open')) ctx.openModal(modalHTML(ctx));
}

export const actions = {
  'ai-open'(el, ctx) {
    ctx.ui.aiOpen = true;
    aiState.error = '';
    ctx.openModal(modalHTML(ctx));
  },
  'ai-min'(el, ctx) {
    ctx.ui.aiMin = Number(el.dataset.v) || 60;
    refresh(ctx);
  },
  async 'ai-run'(el, ctx) {
    if (!aiState.sample || aiState.busy) return;
    aiState.busy = true;
    aiState.error = '';
    refresh(ctx);
    try {
      const prompt = buildPrompt(ctx);
      let raw;
      if (typeof aiState.sample.json === 'function') {
        raw = await aiState.sample.json(prompt, { modelTier: 'default' });
        if (typeof raw === 'string') raw = extractJSON(raw);
      } else {
        const res = await aiState.sample(prompt, { modelTier: 'default' });
        raw = extractJSON(res.text);
      }
      aiState.result = validate(raw);
    } catch (e) {
      const code = e && e.code;
      aiState.error = code === 'not_granted' ? 'AI 사용이 허용되지 않았어요. 허용을 누른 뒤 다시 시도해주세요.'
        : code === 'rate_limited' ? '요청이 많아요. 잠시 뒤 다시 시도해주세요.'
          : (e && e.message) || '추천을 받지 못했어요. 다시 시도해주세요.';
    } finally {
      aiState.busy = false;
      refresh(ctx);
    }
  },
  async 'ai-start'(el, ctx) {
    const r = aiState.result;
    if (!r || ctx.draft()) return;
    unlockAudio();
    const plan = r.groups.map((g) => g.map((x) => ({
      id: `AI-${Math.random().toString(36).slice(2, 8)}`, ex: x.ex, sets: x.sets, lo: x.lo, hi: x.hi, alts: [], memo: x.memo, badge: '',
    })));
    const entries = {};
    for (const slot of plan.flat()) {
      entries[slot.id] = { ex: slot.ex, detail: defaultDetail(slot.ex), sets: Array.from({ length: evenSets(slot.ex, slot.sets) }, () => ({ w: null, r: null, done: false })) };
    }
    const session = {
      id: makeId('s'), schemaVersion: 2, dayKey: FREE_KEY, dayTitle: `AI · ${r.title}`.slice(0, 20),
      gymId: ctx.currentGymId(), weekItem: '', status: 'active', startedAt: Date.now(), endedAt: null, plan, entries, ai: true,
    };
    ctx.store.saveSession(session);
    ctx.setDraft(session);
    ctx.ui.aiOpen = false;
    aiState.result = null;
    ctx.closeModal();
    const ok = await keepAwake(true);
    ctx.ui.awakeFailed = !ok;
    ctx.rerender();
    window.scrollTo({ top: 0 });
  },
};

export function onInput(el, ctx) {
  if (el.matches('[data-ai-note]')) ctx.ui.aiNote = el.value;
}

export function onChange(el, ctx) {
  if (el.matches('[data-ai-goal]')) ctx.store.saveSettings({ goalNote: el.value.trim() });
}

// ---------------- 종목별 AI (설명 · 세트/횟수 맞추기) ----------------
async function askJSON(prompt) {
  if (!aiState.sample) throw new Error('AI를 쓸 수 없는 화면이에요');
  let raw;
  try {
    if (typeof aiState.sample.json === 'function') {
      raw = await aiState.sample.json(prompt, { modelTier: 'quick' });
      if (typeof raw === 'string') raw = extractJSON(raw);
    } else {
      const res = await aiState.sample(prompt, { modelTier: 'quick' });
      raw = extractJSON(res.text);
    }
  } catch (e) {
    const code = e && e.code;
    if (code === 'not_granted') throw new Error('AI 사용이 허용되지 않았어요');
    if (code === 'rate_limited') throw new Error('요청이 많아요. 잠시 뒤 다시 시도해주세요');
    throw e;
  }
  return raw;
}

function exLine(ex) {
  return `${ex.name} (부위: ${MUSCLE_GROUPS[ex.group]?.label || ''}, 타깃: ${ex.target || ''}, 장비: ${EQUIP_LABEL[ex.equip] || ex.equip}, ${ex.iso ? '고립' : '복합'} 종목${ex.uni ? ', 한쪽씩' : ''}${ex.timed ? ', 시간으로 기록' : ''})`;
}

export async function aiGuideFor(ctx, exId) {
  const ex = getExercise(exId);
  const raw = await askJSON(`헬스 초보자에게 "${exLine(ex)}"를 처음 해볼 때 알아야 할 것을 알려주세요.
한국어, 친근한 존댓말(~요), 짧게. 설명 없이 JSON 하나만:
{"guide":"1) 자세 잡기 … 2) 움직이기 … 3) 흔한 실수 … 4) 어디에 느껴져야 하는지 … (줄바꿈으로 구분, 전체 300자 이내)"}`);
  const g = String((raw && raw.guide) || '').trim().slice(0, 400);
  if (!g) throw new Error('AI 설명을 받지 못했어요');
  return g;
}

// 종목에 맞는 기본 세트·횟수 (고반복이 맞는 종목은 고반복으로)
export async function aiTuneExercise(ctx, exId, { force = false, context = '' } = {}) {
  const o = getOverride(exId);
  if (!force && (o.aiTuned || (o.sets && o.lo && o.hi))) return null;
  const ex = getExercise(exId);
  const goal = (ctx.state.settings.goalNote || '').trim();
  const raw = await askJSON(`근비대 트레이너로서 이 종목의 기본 세트와 반복 범위를 정해주세요.
종목: ${exLine(ex)}
사용자 목표: ${goal || '근비대, 1회 운동 60분 이내'}
${context ? `상황: ${context}\n` : ''}규칙:
- 종목 특성에 맞게: 무거운 복합 종목은 낮은 반복(4~8), 고립·작은 근육·둔근 외전 같은 종목은 높은 반복(12~25 이상)도 가능
- 시간으로 기록하는 종목이면 lo/hi는 초 단위
- 한쪽씩 하는 종목이면 sets는 왼·오를 합친 수라서 짝수
- rest: 무거운 메인 종목 "main", 보통 "normal", 고립 "iso"
설명 없이 JSON 하나만: {"sets":3,"lo":12,"hi":20,"rest":"iso","why":"이유 한 줄(30자 이내)"}`);
  let sets = Math.max(1, Math.min(8, Math.round(Number(raw.sets) || 3)));
  let lo = Math.max(1, Math.min(120, Math.round(Number(raw.lo) || 8)));
  let hi = Math.max(lo, Math.min(180, Math.round(Number(raw.hi) || lo + 4)));
  if (ex.uni && sets % 2) sets += 1;
  const rest = ['main', 'normal', 'iso'].includes(raw.rest) ? raw.rest : null;
  ctx.saveExOverride(exId, { sets, lo, hi, rest, aiTuned: true });
  return { sets, lo, hi, rest, why: String(raw.why || '').slice(0, 40) };
}

// 종목을 새로 넣었을 때: 아직 정해진 값이 없으면 AI로 맞추고, 방금 넣은 자리(값을 안 바꾼 곳)에 반영
export function tuneOnAdd(ctx, exId, context = '') {
  if (!aiState.available) return;
  const before = exDefaults(exId);
  if (before.from !== 'guess') return;
  aiTuneExercise(ctx, exId, { context }).then((r) => {
    if (!r) return;
    const same = (s) => s.ex === exId && s.sets === before.sets && s.lo === before.lo && s.hi === before.hi;
    // 진행 중인 운동
    const d = ctx.draft();
    if (d && Array.isArray(d.plan)) {
      let changed = false;
      for (const g of d.plan) for (const s of g) {
        if (!same(s)) continue;
        const e = d.entries[s.id];
        if (e && e.sets.some((x) => x.done)) continue;
        s.sets = r.sets; s.lo = r.lo; s.hi = r.hi;
        if (e) e.sets = Array.from({ length: evenSets(exId, r.sets) }, () => ({ w: null, r: null, done: false }));
        changed = true;
      }
      if (changed) ctx.saveDraftNow();
    }
    // 루틴
    const rt = ctx.routine();
    if (rt.days.some((day) => day.groups.some((g) => g.some(same)))) {
      ctx.updateRoutine((x) => {
        const c = JSON.parse(JSON.stringify(x));
        for (const day of c.days) for (const g of day.groups) for (const s of g) if (same(s)) { s.sets = r.sets; s.lo = r.lo; s.hi = r.hi; }
        return c;
      });
    }
    ctx.toast(`✦ ${getExercise(exId).name} → ${r.sets}×${r.lo}~${r.hi}${getExercise(exId).timed ? '초' : '회'}로 맞췄어요${r.why ? ` · ${r.why}` : ''}`, 4500);
    ctx.rerender();
  }).catch(() => { /* 실패하면 추정값 그대로 */ });
}
