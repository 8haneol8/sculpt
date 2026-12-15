// 종목 사전: 운동 중이 아니어도 모든 종목의 사용법·자세를 볼 수 있는 탭
import { MUSCLE_GROUPS, EQUIP_LABEL } from '../config/routine.js';
import { getExercise, allExerciseIds, getOverride } from '../logic/catalog.js';
import { guideFor } from '../config/guide.js';
import { esc } from './common.js';

// 띄어쓰기 무시 + 초성 검색
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const chosung = (s) => Array.from(s).map((ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; }).join('');
const norm = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();

const ORDER = ['chest', 'back', 'shoulder', 'arms', 'legs', 'core', 'full', 'athletic', 'cardio', 'mobility', 'etc'];

export function render(ctx) {
  const ids = allExerciseIds();
  const g = ctx.ui.guideGroup || '';
  const groups = ORDER.filter((k) => MUSCLE_GROUPS[k] && ids.some((id) => getExercise(id).group === k));
  const chips = `<button class="chip ${g ? '' : 'on'}" data-action="guide-group" data-group="">전체</button>` +
    groups.map((k) => `<button class="chip ${g === k ? 'on' : ''}" data-action="guide-group" data-group="${k}">${esc(MUSCLE_GROUPS[k].label)}</button>`).join('');
  const sections = groups.filter((k) => !g || g === k).map((k) => {
    const list = ids.filter((id) => getExercise(id).group === k).map((id) => {
      const ex = getExercise(id);
      const o = getOverride(id);
      const media = `${o.photo ? '<i title="사진">📷</i>' : ''}${o.video ? '<i title="영상">▶</i>' : ''}`;
      const key = norm(`${ex.name} ${ex.target} ${EQUIP_LABEL[ex.equip] || ''}`);
      return `<button class="gd-item" data-action="ex-info" data-ex="${esc(id)}" data-key="${esc(key)}" data-cho="${esc(chosung(key))}">
        <span class="gd-name">${esc(ex.name)}${ex.custom ? ' <em>나만의</em>' : ''}${media ? ` <span class="gd-media">${media}</span>` : ''}</span>
        <small>${esc(ex.target)} · ${esc(EQUIP_LABEL[ex.equip] || '')}${!guideFor(id) && !o.comment ? ' · 설명 없음' : ''}</small></button>`;
    }).join('');
    return `<div class="gd-sec" data-sec="${k}"><div class="row-label">${esc(MUSCLE_GROUPS[k].label)}</div>${list}</div>`;
  }).join('');
  return `
    <section class="card">
      <div class="card-title">종목 사전</div>
      <p class="hint left">기구 세팅, 동작, 집중 포인트, 흔한 실수를 볼 수 있어요. 사진·영상을 직접 찍어 넣으면 다음에 바로 볼 수 있어요.</p>
      <input class="text-input" type="search" data-gsearch enterkeyhint="search" placeholder="종목·부위·기구 검색 (예: 체스트, 광배, ㄹㅍㄷ)" value="${esc(ctx.ui.gq || '')}">
      <div class="chips small">${chips}</div>
      <div class="gd-count hint left tiny">${ids.length}개 종목</div>
    </section>
    <section class="card gd-list">${sections}<p class="empty gd-empty" hidden>찾는 종목이 없어요. 루틴 편집에서 나만의 종목을 만들 수 있어요.</p></section>`;
}

function filter(q) {
  const k = norm(q);
  const cho = /^[ㄱ-ㅎ]+$/.test(k);
  let shown = 0;
  document.querySelectorAll('.gd-sec').forEach((sec) => {
    let n = 0;
    sec.querySelectorAll('.gd-item').forEach((b) => {
      const ok = !k || b.dataset.key.includes(k) || (cho && b.dataset.cho.includes(k));
      b.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    sec.style.display = n ? '' : 'none';
    shown += n;
  });
  const e = document.querySelector('.gd-empty');
  if (e) e.hidden = shown > 0;
}

export function afterRender(ctx) { if (ctx.ui.gq) filter(ctx.ui.gq); }

export function onInput(el, ctx) {
  if (el.matches && el.matches('[data-gsearch]')) { ctx.ui.gq = el.value; filter(el.value); }
}

export const actions = {
  'guide-group'(el, ctx) { ctx.ui.guideGroup = el.dataset.group; ctx.rerender(); },
};
