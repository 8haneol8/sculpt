// =============================================================
// 종목 정보 · 종목 설정
// - 보기: 사진, 포인트, 내 코멘트, AI 초보자 설명
// - 설정: 새로 넣을 때 세트·횟수, 휴식 종류, 한쪽씩(짝수 세트), 시간(초) 기록,
//         증량 단위, 세부 타겟 칩 편집
// 설정은 app/exercises 문서에 종목별로 저장 (루틴을 바꿔도 유지)
// =============================================================
import { EQUIP_LABEL, MUSCLE_GROUPS } from '../config/routine.js';
import { getExercise, getOverride, exDefaults, detailOptions, repUnit } from '../logic/catalog.js';
import { guideFor, videoSearchUrl } from '../config/guide.js';
import { motionHTML, startMotion } from './motion.js';
import { esc, fmtKg } from './common.js';
import { aiState, aiGuideFor, aiTuneExercise } from './ai.js';

let assetsPromise = null;
function assetsApi() {
  if (!assetsPromise) {
    const c = typeof window !== 'undefined' ? window.claude : null;
    assetsPromise = c && typeof c.use === 'function'
      ? Promise.race([c.use('assets').catch(() => null), new Promise((r) => setTimeout(() => r(null), 5000))])
      : Promise.resolve(null);
  }
  return assetsPromise;
}

export function videoSrc(v) {
  if (v && v.id) return '/_blob/' + encodeURIComponent(v.id);
  return '';
}
const VIDEO_MAX = 20 * 1024 * 1024;

export function photoSrc(photo) {
  if (!photo) return '';
  if (photo.id) return '/_blob/' + encodeURIComponent(photo.id);
  if (typeof photo.data === 'string' && photo.data.startsWith('data:image/')) return photo.data;
  return '';
}

// 사진을 줄여서 JPEG로 (긴 변 max px)
async function shrink(file, max, quality) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob(res, 'image/jpeg', quality));
  } finally { URL.revokeObjectURL(url); }
}

const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

const REST_LABEL = { auto: '자동', main: '메인 (길게)', normal: '보통', iso: '고립 (짧게)' };
const INC_OPTIONS = [1, 2, 2.5, 5, 10];

function html(ctx, exId) {
  const ex = getExercise(exId);
  const o = getOverride(exId);
  const def = exDefaults(exId);
  const img = photoSrc(o.photo);
  const opts = detailOptions(exId);
  const restKey = o.rest || 'auto';
  const busy = ctx.ui.exBusy || '';
  const step = (label, field, v) => `<div class="rt-step"><span>${label}</span>
    <button data-action="exs-num" data-ex="${esc(exId)}" data-field="${field}" data-d="-1">−</button><b>${v}</b>
    <button data-action="exs-num" data-ex="${esc(exId)}" data-field="${field}" data-d="1">+</button></div>`;
  const fromLabel = { user: '내가 정한 값', ai: 'AI가 맞춘 값', catalog: '종목 기본값', guess: '종목 성격으로 추정' }[def.from] || '';
  const g = guideFor(exId);
  const vid = videoSrc(o.video);
  const open = !!ctx.ui.exsExpanded;
  const unit = repUnit(ex);
  return `
    <div class="modal-title">${esc(ex.name)}</div>
    <p class="modal-sub">${esc(MUSCLE_GROUPS[ex.group]?.label || '')} · ${esc(ex.target || '')} · ${esc(EQUIP_LABEL[ex.equip] || '')} · 기본 ${def.sets}×${def.lo}~${def.hi}${unit}</p>

    ${motionHTML(exId)}
    ${img || vid ? `<div class="exi-media">${vid ? `<video src="${esc(vid)}" controls playsinline loop muted preload="metadata"></video>` : ''}${img ? `<div class="exi-photo"><img src="${esc(img)}" alt="${esc(ex.name)} 사진"></div>` : ''}</div>` : ''}
    <div class="exi-media-btns">
      <label class="chip file-btn">${img ? '사진 바꾸기' : '+ 사진'}<input type="file" accept="image/*" data-exphoto="${esc(exId)}" hidden></label>
      ${window.claude ? `<label class="chip file-btn">${vid ? '영상 바꾸기' : '+ 영상'}<input type="file" accept="video/*" data-exvideo="${esc(exId)}" hidden></label>` : ''}
      ${img ? `<button class="chip" data-action="exs-photo-del" data-ex="${esc(exId)}">사진 지우기</button>` : ''}
      ${vid ? `<button class="chip" data-action="exs-video-del" data-ex="${esc(exId)}">영상 지우기</button>` : ''}
    </div>
    <a class="btn soft small exi-yt" href="${esc(videoSearchUrl(ex.name))}" target="_blank" rel="noopener noreferrer">▶ 유튜브에서 자세 영상 찾아보기</a>

    ${g ? `<div class="exi-guide-list">
      <div class="gl-row"><b>준비</b><p>${esc(g.setup)}</p></div>
      <div class="gl-row"><b>동작</b><p>${esc(g.move)}</p></div>
      <div class="gl-row focus"><b>집중</b><p>${esc(g.focus)}</p></div>
      <div class="gl-row warn"><b>주의</b><p>${esc(g.mistake)}</p></div>
    </div>` : '<p class="hint left">아직 기본 설명이 없는 종목이에요. 아래 내 코멘트나 AI 설명을 써보세요.</p>'}
    ${ex.tip ? `<div class="cue">포인트 · ${esc(ex.tip)}</div>` : ''}

    <div class="row-label">내 코멘트</div>
    <textarea class="rt-memo" rows="2" maxlength="300" data-exset="comment" data-ex="${esc(exId)}" placeholder="예: 의자 높이 4, 팔꿈치를 엉덩이 쪽으로">${esc(o.comment || '')}</textarea>

    ${o.aiGuide ? `<div class="row-label">AI 설명</div><div class="exi-guide">${esc(o.aiGuide)}</div>` : ''}
    ${aiState.available ? `<button class="btn soft small" data-action="exs-ai-guide" data-ex="${esc(exId)}" ${busy ? 'disabled' : ''}>${busy === 'guide' ? '설명을 만드는 중…' : o.aiGuide ? 'AI 설명 다시 만들기' : '✦ AI로 더 자세한 설명 만들기'}</button>` : ''}

    <button class="exi-sep-btn" data-action="exs-toggle" data-ex="${esc(exId)}">종목 설정 <span>${open ? '▲' : '▼'}</span></button>
    ${open ? `

    <div class="row-label">새로 넣을 때 세트·${unit === '회' ? '횟수' : `시간(${unit})`} <small class="muted">· ${esc(fromLabel)}</small></div>
    <div class="rt-steps">${step('세트', 'sets', def.sets)}${step(unit === '회' ? '최소 횟수' : `최소 ${unit}`, 'lo', def.lo)}${step(unit === '회' ? '최대 횟수' : `최대 ${unit}`, 'hi', def.hi)}</div>
    <div class="two-btn">
      <button class="btn soft small" data-action="exs-apply-routine" data-ex="${esc(exId)}">루틴의 이 종목에도 적용</button>
      ${aiState.available ? `<button class="btn soft small" data-action="exs-ai-tune" data-ex="${esc(exId)}" ${busy ? 'disabled' : ''}>${busy === 'tune' ? 'AI가 맞추는 중…' : '✦ AI로 맞추기'}</button>` : '<span></span>'}
    </div>

    <div class="row-label">휴식 시간</div>
    <div class="chips small">${Object.entries(REST_LABEL).map(([k, v]) => `<button class="chip ${restKey === k ? 'on' : ''}" data-action="exs-rest" data-ex="${esc(exId)}" data-v="${k}">${v}</button>`).join('')}</div>

    <label class="toggle"><span>한쪽씩 번갈아 (세트를 짝수로, 왼·오 표시)</span><input type="checkbox" data-exset="uni" data-ex="${esc(exId)}" ${ex.uni ? 'checked' : ''}><i></i></label>
    <label class="toggle"><span>횟수 대신 시간(초)으로 기록</span><input type="checkbox" data-exset="timed" data-ex="${esc(exId)}" ${ex.timed ? 'checked' : ''}><i></i></label>

    <div class="row-label">무게 −/+ 단위</div>
    <div class="chips small">${INC_OPTIONS.map((v) => `<button class="chip ${Number(ex.inc) === v ? 'on' : ''}" data-action="exs-inc" data-ex="${esc(exId)}" data-v="${v}">${fmtKg(v)}kg</button>`).join('')}</div>

    <div class="row-label">세부 타겟 칩 <small class="muted">· 누르면 기본값(★), ×는 빼기</small></div>
    <div class="chips small">${opts.map((d, i) => `<span class="chip ${i === 0 ? 'on' : ''}"><button class="chip-in" data-action="exs-detail-def" data-ex="${esc(exId)}" data-v="${esc(d)}">${i === 0 ? '★ ' : ''}${esc(d)}</button>${opts.length > 1 ? `<button class="chip-x" data-action="exs-detail-del" data-ex="${esc(exId)}" data-v="${esc(d)}" aria-label="${esc(d)} 빼기">×</button>` : ''}</span>`).join('')}</div>
    <div class="inline-add"><input class="text-input" data-exdetail="${esc(exId)}" maxlength="10" placeholder="칩 추가 (예: 중간, 바깥쪽)"><button class="mini" data-action="exs-detail-add" data-ex="${esc(exId)}">추가</button></div>

    ${Object.keys(o).length ? `<button class="btn text small" data-action="exs-reset" data-ex="${esc(exId)}">설정 초기화</button>` : ''}
    ` : ''}
    <button class="btn soft" data-action="close-modal">닫기</button>`;
}

function reopen(ctx, exId) {
  const sheet = document.querySelector('#modal .sheet');
  const y = sheet ? sheet.scrollTop : 0;
  ctx.ui.exOpen = exId;
  ctx.openModal(html(ctx, exId));
  const s2 = document.querySelector('#modal .sheet');
  if (s2) s2.scrollTop = y;
  startMotion();
}

function isOpen(ctx, exId) {
  const m = document.getElementById('modal');
  return m && m.classList.contains('open') && ctx.ui.exOpen === exId;
}

export function openExInfo(ctx, exId) { reopen(ctx, exId); }

export const actions = {
  'ex-info'(el, ctx) { ctx.ui.exBusy = ''; ctx.ui.exsExpanded = el.dataset.open === 'settings'; openExInfo(ctx, el.dataset.ex); },
  'exs-toggle'(el, ctx) { ctx.ui.exsExpanded = !ctx.ui.exsExpanded; reopen(ctx, el.dataset.ex); },
  'exs-video-del'(el, ctx) {
    ctx.saveExOverride(el.dataset.ex, { video: null });
    reopen(ctx, el.dataset.ex);
  },
  'exs-num'(el, ctx) {
    const exId = el.dataset.ex;
    const def = exDefaults(exId);
    const v = { sets: def.sets, lo: def.lo, hi: def.hi };
    const ex = getExercise(exId);
    const f = el.dataset.field;
    const stepBy = f === 'sets' ? (ex.uni ? 2 : 1) : ex.timed ? 5 : 1;
    v[f] = Math.max(f === 'sets' ? 1 : 1, v[f] + Number(el.dataset.d) * stepBy);
    if (v.lo > v.hi) { if (f === 'lo') v.hi = v.lo; else v.lo = v.hi; }
    ctx.saveExOverride(exId, { ...v, aiTuned: null });
    reopen(ctx, exId);
  },
  'exs-apply-routine'(el, ctx) {
    const exId = el.dataset.ex;
    const def = exDefaults(exId);
    let n = 0;
    ctx.updateRoutine((r) => {
      const c = JSON.parse(JSON.stringify(r));
      for (const d of c.days) for (const g of d.groups) for (const s of g) if (s.ex === exId) { s.sets = def.sets; s.lo = def.lo; s.hi = def.hi; n++; }
      return c;
    });
    ctx.toast(n ? `루틴의 ${n}곳에 ${def.sets}×${def.lo}~${def.hi}를 적용했어요` : '지금 루틴에는 이 종목이 없어요');
  },
  'exs-rest'(el, ctx) {
    ctx.saveExOverride(el.dataset.ex, { rest: el.dataset.v === 'auto' ? null : el.dataset.v });
    reopen(ctx, el.dataset.ex);
  },
  'exs-inc'(el, ctx) {
    ctx.saveExOverride(el.dataset.ex, { inc: Number(el.dataset.v) });
    reopen(ctx, el.dataset.ex);
  },
  'exs-detail-def'(el, ctx) {
    const exId = el.dataset.ex;
    ctx.saveExOverride(exId, { details: detailOptions(exId), detail: el.dataset.v });
    reopen(ctx, exId);
  },
  'exs-detail-del'(el, ctx) {
    const exId = el.dataset.ex;
    const next = detailOptions(exId).filter((d) => d !== el.dataset.v);
    if (!next.length) return;
    ctx.saveExOverride(exId, { details: next, detail: next[0] });
    reopen(ctx, exId);
  },
  'exs-detail-add'(el, ctx) {
    const exId = el.dataset.ex;
    const input = document.querySelector(`[data-exdetail="${CSS.escape(exId)}"]`);
    const v = input ? input.value.trim().slice(0, 10) : '';
    if (!v) return;
    const cur = detailOptions(exId);
    if (cur.includes(v)) { ctx.toast('이미 있는 칩이에요'); return; }
    ctx.saveExOverride(exId, { details: [...cur, v], detail: cur[0] });
    reopen(ctx, exId);
  },
  'exs-photo-del'(el, ctx) {
    ctx.saveExOverride(el.dataset.ex, { photo: null });
    reopen(ctx, el.dataset.ex);
  },
  'exs-reset'(el, ctx) {
    const exId = el.dataset.ex;
    const o = getOverride(exId);
    const patch = {};
    for (const k of Object.keys(o)) if (k !== 'photo' && k !== 'comment' && k !== 'aiGuide') patch[k] = null;
    ctx.saveExOverride(exId, patch);
    ctx.toast('사진·코멘트는 남기고 설정만 초기화했어요');
    reopen(ctx, exId);
  },
  async 'exs-ai-guide'(el, ctx) {
    const exId = el.dataset.ex;
    ctx.ui.exBusy = 'guide';
    reopen(ctx, exId);
    try {
      const text = await aiGuideFor(ctx, exId);
      if (text) ctx.saveExOverride(exId, { aiGuide: text });
    } catch (e) {
      ctx.toast((e && e.message) || 'AI 설명을 만들지 못했어요');
    } finally {
      ctx.ui.exBusy = '';
      if (isOpen(ctx, exId)) reopen(ctx, exId);
    }
  },
  async 'exs-ai-tune'(el, ctx) {
    const exId = el.dataset.ex;
    ctx.ui.exBusy = 'tune';
    reopen(ctx, exId);
    try {
      const r = await aiTuneExercise(ctx, exId, { force: true });
      if (r) ctx.toast(`AI 추천: ${r.sets}×${r.lo}~${r.hi}${repUnit(exId)}${r.why ? ` · ${r.why}` : ''}`, 4000);
    } catch (e) {
      ctx.toast((e && e.message) || 'AI가 맞추지 못했어요');
    } finally {
      ctx.ui.exBusy = '';
      if (isOpen(ctx, exId)) reopen(ctx, exId);
    }
  },
};

export function onChange(el, ctx) {
  if (el.dataset.exset && el.dataset.ex) {
    const exId = el.dataset.ex;
    const k = el.dataset.exset;
    if (k === 'comment') ctx.saveExOverride(exId, { comment: el.value.trim().slice(0, 300) || null });
    if (k === 'uni' || k === 'timed') {
      ctx.saveExOverride(exId, { [k]: el.checked });
      // 한쪽씩으로 바꾸면 기본 세트도 짝수로
      if (k === 'uni' && el.checked) {
        const d = exDefaults(exId);
        if (d.sets % 2) ctx.saveExOverride(exId, { sets: d.sets + 1, lo: d.lo, hi: d.hi });
      }
      reopen(ctx, exId);
      ctx.rerender();
    }
  }
  if (el.dataset.exvideo) {
    const exId = el.dataset.exvideo;
    const file = el.files && el.files[0];
    if (!file) return;
    if (file.size > VIDEO_MAX) { ctx.toast(`영상이 너무 커요 (${Math.round(file.size / 1048576)}MB). 20MB 이하로 짧게 찍거나 잘라서 올려주세요`, 4500); return; }
    (async () => {
      try {
        const assets = await assetsApi();
        if (!assets) { ctx.toast('여기서는 영상을 올릴 수 없어요. claude.ai에 로그인한 상태로 열어주세요', 4000); return; }
        ctx.toast('영상을 올리는 중…', 8000);
        const r = await assets.upload(file);
        ctx.saveExOverride(exId, { video: { id: r.id } });
        ctx.toast('영상을 넣었어요');
        if (isOpen(ctx, exId)) reopen(ctx, exId);
        ctx.rerender();
      } catch (e) {
        ctx.toast((e && e.message) ? `영상을 넣지 못했어요 · ${e.message}` : '영상을 넣지 못했어요', 4500);
      }
    })();
  }
  if (el.dataset.exphoto) {
    const exId = el.dataset.exphoto;
    const file = el.files && el.files[0];
    if (!file) return;
    (async () => {
      try {
        ctx.toast('사진을 올리는 중…');
        const assets = await assetsApi();
        if (assets) {
          const blob = await shrink(file, 1000, 0.82);
          const r = await assets.upload(blob);
          ctx.saveExOverride(exId, { photo: { id: r.id } });
        } else {
          const blob = await shrink(file, 640, 0.7);
          ctx.saveExOverride(exId, { photo: { data: await blobToDataURL(blob) } });
        }
        ctx.toast('사진을 넣었어요');
        if (isOpen(ctx, exId)) reopen(ctx, exId);
        ctx.rerender();
      } catch (e) {
        ctx.toast('사진을 넣지 못했어요. 다른 사진으로 다시 시도해주세요');
      }
    })();
  }
}
