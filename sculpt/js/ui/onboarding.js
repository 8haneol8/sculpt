// 처음 쓰는 사람을 위한 사용법 슬라이드 · 루틴 고르기 · 루틴 불러오기/내보내기
import { parseRoutineText, routineToFormat, aiPrompt } from '../logic/routineFormat.js';
import { defaultRoutine, normalizeRoutine } from '../logic/routine.js';
import { newWeek } from '../logic/week.js';
import { getExercise } from '../logic/catalog.js';
import { esc } from './common.js';

const SLIDES = [
  {
    icon: 'logo', color: 'accent', title: 'Sculpt에 오신 걸 환영해요',
    body: ['루틴대로 세트를 기록하고, 휴식 타이머와 성장 그래프로 꾸준함을 도와줘요.', '1분이면 사용법을 다 볼 수 있어요.'],
  },
  {
    icon: 'A', color: '', title: '오늘 탭: 주차와 블록',
    body: ['루틴의 날(A, B, C…)이 이번 주차 블록으로 보여요. 아무 블록이나 눌러서 시작하면 돼요.', '블록을 길게 누르면 순서를 바꾸거나 같은 날을 한 번 더 넣을 수 있어요.', '다 하지 않아도 언제든 새 주차로 넘어갈 수 있어요.'],
    demo: `<div class="wk-strip"><span class="wk-pill on"><b>A</b><span>상체</span><em>다음</em></span><span class="wk-pill done"><b>✓</b><span>하체</span></span><span class="wk-pill"><b>C</b><span>등·어깨</span></span></div>`,
  },
  {
    icon: '✓', color: '', title: '세트 기록은 터치 한 번',
    body: ['회색 숫자는 지난번 같은 세트의 기록이에요(자동으로 올리지 않아요). 그대로 했으면 바로 ✓, 다르면 무게·횟수를 −/+로 고치세요. 증량 제안은 카드 위에 따로 보여요.', '목표 횟수보다 적게(많이) 하면 다음 세트 무게를 자동으로 내려(올려)줘요.', '✓를 누르면 휴식 타이머가 시작되고, 끝나면 소리와 화면 깜빡임으로 알려줘요.'],
    demo: `<div class="set-head"><span></span><span>kg</span><span>회</span><span></span></div><div class="set-row"><span class="set-no">1</span><div class="reps wt"><span class="step">−</span><label class="inp w"><input class="auto" value="60" readonly tabindex="-1"></label><span class="step">+</span></div><div class="reps"><span class="step">−</span><label class="inp r"><input class="auto" value="10" readonly tabindex="-1"></label><span class="step">+</span></div><span class="check on">✓</span></div>`,
  },
  {
    icon: '★', color: '', title: '종목 카드 읽는 법',
    body: ['오른쪽 위 "3×8~12"는 루틴이 추천하는 세트 수 × 횟수 범위예요. 실제로 한 횟수는 아래 칸에 기록돼요.', '점선 칩은 세부 타겟 메모예요. 눌러서 상부·중부·하부처럼 바꿀 수 있어요.', '종목 변경·편집으로 오늘 운동을 바로 바꿀 수 있어요.'],
    demo: `<div class="ex-head"><div class="ex-name"><i class="star">★</i>벤치프레스<span class="tag">가슴</span><span class="detail-chip">전체</span></div><div class="ex-plan">4×4~8</div></div>`,
  },
  {
    icon: '☰', color: '', title: '루틴은 내 마음대로',
    body: ['루틴 탭에서 날짜, 종목, 세트, 횟수를 바꿀 수 있어요.', 'ChatGPT 같은 AI에게 요청문을 붙여넣으면 내 루틴을 만들어줘요. 결과를 그대로 불러오면 끝이에요.', '내 루틴을 복사해서 친구에게 보낼 수도 있어요.'],
  },
  {
    icon: '↗', color: '', title: '알아두면 좋은 팁',
    body: ['사파리 공유 버튼 → "홈 화면에 추가"를 하면 앱처럼 쓸 수 있어요.', '알림 소리는 미디어 음량을 따라요. 소리가 작으면 볼륨 버튼을 올려주세요.', '설정에서 휴식 시간, 알림 소리, 다크 모드, 체중을 바꿀 수 있어요.'],
  },
];

const LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><polyline points="78,18 32,18 22,28 22,40 32,50 68,50 78,60 78,72 68,82 22,82" fill="none" stroke="currentColor" stroke-width="13" stroke-linejoin="miter" stroke-miterlimit="4"/></svg>';

function slideHTML(i, firstRun) {
  const s = SLIDES[i];
  const dots = SLIDES.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
  const last = i === SLIDES.length - 1;
  return `
    <div class="tut">
      <div class="tut-icon ${s.color}">${s.icon === 'logo' ? LOGO : esc(s.icon)}</div>
      <div class="modal-title center">${esc(s.title)}</div>
      ${s.demo ? `<div class="tut-demo" aria-hidden="true">${s.demo}</div>` : ''}
      <ul class="tut-body">${s.body.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
      <div class="tut-dots">${dots}</div>
      <div class="tut-nav">
        ${i > 0 ? `<button class="btn soft" data-action="tut-go" data-i="${i - 1}">이전</button>` : `<button class="btn text" data-action="tut-skip">건너뛰기</button>`}
        ${last ? `<button class="btn primary" data-action="tut-skip">${firstRun ? '루틴 고르기' : '시작하기'}</button>` : `<button class="btn primary" data-action="tut-go" data-i="${i + 1}">다음</button>`}
      </div>
    </div>`;
}

function chooserHTML() {
  return `
    <div class="modal-title">어떤 루틴으로 시작할까요?</div>
    <p class="modal-sub">나중에 루틴 탭에서 언제든 바꾸거나 다시 불러올 수 있어요.</p>
    <div class="opt-list">
      <button class="opt" data-action="ob-default"><span>예시 루틴으로 시작</span><small>상체·하체를 번갈아 하는 주 4회 근성장 루틴 (A~D)</small></button>
      <button class="opt" data-action="ob-import"><span>AI로 만든 루틴 불러오기</span><small>ChatGPT·Gemini·Claude 등에 요청문을 붙여넣고 결과를 가져와요</small></button>
      <button class="opt" data-action="ob-blank"><span>빈 루틴에서 직접 만들기</span><small>루틴 탭에서 종목을 하나씩 추가해요</small></button>
    </div>`;
}

function importHTML(ctx) {
  const res = ctx.ui.importResult;
  const preview = res ? `
    <div class="imp-preview">
      <div class="row-label">미리보기${res.name ? ` · ${esc(res.name)}` : ''}</div>
      ${res.routine.days.map((d) => `<div class="imp-day"><b>${esc(d.key)} ${esc(d.title)}</b><small>${d.groups.flat().map((s) => esc(getExercise(s.ex).name)).join(' · ') || '종목 없음'}</small></div>`).join('')}
      ${res.warnings.map((w) => `<p class="hint left">${esc(w)}</p>`).join('')}
      <button class="btn primary" data-action="imp-apply">이 루틴으로 바꾸기</button>
    </div>` : '';
  return `
    <div class="modal-title">루틴 불러오기</div>
    <ol class="tips">
      <li><b>요청문 복사</b>를 눌러 ChatGPT 같은 AI에 붙여넣고, [내 정보]를 채워서 보내요.</li>
      <li>AI가 준 결과(JSON)를 통째로 복사해서 아래 칸에 붙여넣어요.</li>
      <li><b>미리보기</b>로 확인한 뒤 불러오면 끝이에요.</li>
    </ol>
    <button class="btn soft" data-action="imp-copy-prompt">AI 요청문 복사</button>
    <textarea class="dump" id="imp-text" placeholder='{"format": "gym-routine-v1", "days": [...]} 를 여기에 붙여넣기'>${esc(ctx.ui.importText || '')}</textarea>
    ${ctx.ui.importError ? `<p class="hint left err">${esc(ctx.ui.importError)}</p>` : ''}
    <button class="btn soft" data-action="imp-preview">미리보기</button>
    ${preview}
    <p class="hint left">불러오면 지금 루틴이 바뀌고 새 주차가 시작돼요. 지난 운동 기록은 그대로 남아요.</p>
    <button class="btn text" data-action="close-modal">닫기</button>`;
}

async function copyText(ctx, text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    ctx.toast(okMsg);
  } catch (e) {
    ctx.openModal(`
      <div class="modal-title">복사하기</div>
      <p class="modal-sub">아래 내용을 길게 눌러 전체 선택 후 복사해주세요.</p>
      <textarea class="dump tall" readonly>${esc(text)}</textarea>
      <button class="btn text" data-action="close-modal">닫기</button>`);
  }
}

function finishOnboarding(ctx, routine) {
  const r = normalizeRoutine(routine);
  ctx.updateRoutine(() => r);
  const no = ctx.state.settings.week ? (ctx.week().no || 0) + 1 : 1;
  ctx.store.saveSettings({ onboarded: true, week: newWeek(ctx.routine(), no) });
  ctx.ui.firstRun = false;
  ctx.ui.startItem = null;
  ctx.ui.editDay = null;
  ctx.ui.importResult = null;
  ctx.ui.importText = '';
  ctx.ui.importError = '';
}

export function openTutorial(ctx, firstRun = false) {
  ctx.ui.firstRun = firstRun;
  ctx.openModal(slideHTML(0, firstRun));
}

export function openImport(ctx) {
  ctx.ui.importResult = null;
  ctx.ui.importError = '';
  ctx.openModal(importHTML(ctx));
}

export const actions = {
  'tut-open'(el, ctx) { openTutorial(ctx, false); },
  'tut-go'(el, ctx) { ctx.openModal(slideHTML(Number(el.dataset.i), ctx.ui.firstRun)); },
  'tut-skip'(el, ctx) {
    if (ctx.ui.firstRun) ctx.openModal(chooserHTML());
    else ctx.closeModal();
  },
  'ob-default'(el, ctx) {
    finishOnboarding(ctx, defaultRoutine());
    ctx.closeModal();
    ctx.toast('예시 루틴으로 시작해요');
  },
  'ob-blank'(el, ctx) {
    finishOnboarding(ctx, { days: [{ key: 'A', title: 'A일', sub: '', groups: [] }], customExercises: ctx.routine().customExercises || {} });
    ctx.closeModal();
    ctx.go('routine');
    ctx.toast('+ 종목 추가로 루틴을 만들어보세요');
  },
  'ob-import'(el, ctx) { openImport(ctx); },
  'rt-import'(el, ctx) { openImport(ctx); },
  'imp-copy-prompt'(el, ctx) { copyText(ctx, aiPrompt(), '요청문을 복사했어요. AI 채팅에 붙여넣어 주세요'); },
  'imp-preview'(el, ctx) {
    const ta = document.getElementById('imp-text');
    ctx.ui.importText = ta ? ta.value : '';
    try {
      ctx.ui.importResult = parseRoutineText(ctx.ui.importText, ctx.routine().customExercises || {});
      ctx.ui.importError = '';
    } catch (e) {
      ctx.ui.importResult = null;
      ctx.ui.importError = e.message || '불러오지 못했어요.';
    }
    ctx.openModal(importHTML(ctx));
  },
  'imp-apply'(el, ctx) {
    const res = ctx.ui.importResult;
    if (!res) return;
    finishOnboarding(ctx, res.routine);
    ctx.closeModal();
    ctx.toast('루틴을 불러왔어요');
    ctx.go('today');
  },
  'rt-export'(el, ctx) {
    const json = JSON.stringify(routineToFormat(ctx.routine()), null, 2);
    ctx.openModal(`
      <div class="modal-title">내 루틴 내보내기</div>
      <p class="modal-sub">복사해서 친구에게 보내면, 친구는 루틴 탭 → 루틴 불러오기에 붙여넣으면 돼요. AI에게 보여주고 "이 루틴 고쳐줘"라고 할 때도 써요.</p>
      <textarea class="dump tall" readonly>${esc(json)}</textarea>
      <button class="btn primary" data-action="rt-export-copy">복사</button>
      <button class="btn text" data-action="close-modal">닫기</button>`);
  },
  'rt-export-copy'(el, ctx) {
    copyText(ctx, JSON.stringify(routineToFormat(ctx.routine()), null, 2), '루틴을 복사했어요');
  },
};
