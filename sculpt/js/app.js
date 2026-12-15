// =============================================================
// 앱 진입점: 화면 전환 · 이벤트 연결 · 공용 동작
// 새 화면을 추가하려면 ui/에 render/actions를 만들고 TABS에 등록하면 됩니다.
// =============================================================
import { createStore } from './store.js';
import * as Today from './ui/today.js';
import * as History from './ui/history.js';
import * as Progress from './ui/progress.js';
import * as Options from './ui/options.js';
import * as Routine from './ui/routineEditor.js';
import * as ExLog from './ui/exlog.js';
import * as Onboarding from './ui/onboarding.js';
import * as Library from './ui/library.js';
import * as AI from './ui/ai.js';
import * as RecordEdit from './ui/recordEdit.js';
import * as ExSettings from './ui/exSettings.js';
import * as Power from './ui/power.js';
import * as Guide from './ui/guide.js';
import * as Push from './ui/push.js';
import * as Ntfy from './ui/ntfy.js';
import { normalizeRoutine } from './logic/routine.js';
import { setCustomExercises, setOverrides } from './logic/catalog.js';
import { normalizeWeek } from './logic/week.js';
import { createTimer, unlockAudio, audioReady, keepAwake, prepareSounds, setMixMode, runRestShortcut } from './ui/timer.js';
import { setBodyweight } from './logic/stats.js';
import { esc, fmtClock, STANDALONE } from './ui/common.js';

const TABS = {
  today: { mod: Today, hash: 'today', label: '오늘' },
  routine: { mod: Routine, hash: 'routine', label: '루틴' },
  guide: { mod: Guide, hash: 'guide', label: '종목' },
  history: { mod: History, hash: 'history', label: '기록' },
  progress: { mod: Progress, hash: 'growth', label: '성장' },
  options: { mod: Options, hash: 'prefs', label: '설정' },
};

const $ = (sel) => document.querySelector(sel);
const clone = (o) => (o ? JSON.parse(JSON.stringify(o)) : null);

const store = createStore();
const ui = { tab: 'today', startItem: null, weekEdit: false, editDay: null, noteOpen: {}, historyOpen: {}, awakeFailed: false };
let draft = null;      // 진행 중 세션의 작업본
let dirty = false;     // 작업본에 아직 저장 안 된 입력이 있는지
let saveTimer = null;
let pendingRender = false;

function activeFromStore() {
  return Object.values(store.state.sessions)
    .filter((s) => s && s.status === 'active')
    .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))[0] || null;
}

let downloadsPromise = null;

// 저장된 루틴(없으면 기본 루틴)을 정리해서 사용. 같은 원본이면 다시 계산하지 않음
let routineCache = { src: undefined, value: null };
let overridesSrc;
function currentRoutine() {
  if (overridesSrc !== store.state.exercises) {
    overridesSrc = store.state.exercises;
    setOverrides((overridesSrc && overridesSrc.overrides) || {});
  }
  const src = store.state.routine;
  if (routineCache.src !== src || !routineCache.value) {
    routineCache = { src, value: normalizeRoutine(src) };
    setCustomExercises(routineCache.value.customExercises);
  }
  return routineCache.value;
}

// 이번 주차 (저장된 게 없으면 루틴 순서대로 만들고, 첫 동작 때 저장)
let weekCache = { src: undefined, routine: null, value: null };
function currentWeek() {
  const src = store.state.settings.week;
  const routine = currentRoutine();
  if (weekCache.src !== src || weekCache.routine !== routine || !weekCache.value) {
    weekCache = { src, routine, value: normalizeWeek(src, routine) };
  }
  return weekCache.value;
}

const ctx = {
  store,
  get state() { return store.state; },
  ui,
  draft: () => draft,
  routine: currentRoutine,
  week: currentWeek,
  saveWeek(w) { store.saveSettings({ week: w }); },
  updateRoutine(fn) {
    const next = normalizeRoutine(fn(currentRoutine()));
    store.saveRoutine(next);
  },
  setDraft(s) { draft = clone(s); dirty = false; },
  saveDraftNow() {
    clearTimeout(saveTimer);
    dirty = false;
    if (draft) store.saveSession(draft);
  },
  saveDraftSoon() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => ctx.saveDraftNow(), 700);
  },
  gymList() {
    const list = Object.values(store.state.gyms).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return list.length ? list : [{ id: 'default', name: '기본 헬스장', notes: {}, virtual: true }];
  },
  gymById(id) {
    if (store.state.gyms[id]) return store.state.gyms[id];
    if (id === 'default' || !id) return { id: 'default', name: '기본 헬스장', notes: {}, virtual: true };
    return null;
  },
  gymName(id) {
    const g = ctx.gymById(id);
    return g ? g.name : '알 수 없음';
  },
  currentGymId() {
    const list = ctx.gymList();
    const id = store.state.settings.gymId;
    return list.some((g) => g.id === id) ? id : list[0].id;
  },
  rerender: () => render(true),
  go: (tab) => go(tab),
  openModal(html) {
    const root = $('#modal');
    root.innerHTML = `<div class="backdrop" data-action="close-modal"></div><div class="sheet" role="dialog">${html}</div>`;
    root.classList.add('open');
  },
  closeModal() {
    const root = $('#modal');
    root.classList.remove('open');
    root.innerHTML = '';
  },
  toast(msg, ms = 2200) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('show'), ms);
  },
  startRest(seconds, { label, next }) {
    startAnyTimer(seconds, { label, next }, ['휴식 끝!', next ? `다음 · ${next}` : '다음 세트를 시작하세요']);
  },
  stopRest() { timer.stop(); remote.cancel(); },
  flash(title, sub) {
    const f = $('#flash');
    f.innerHTML = `<div class="flash-inner"><div class="flash-title">${esc(title)}</div>${sub ? `<div class="flash-sub">${esc(sub)}</div>` : ''}<div class="flash-tap">화면을 누르면 닫혀요</div></div>`;
    f.classList.add('on');
    clearTimeout(f._h);
    f._h = setTimeout(() => f.classList.remove('on'), 9000);
  },
  sessionPick(mode, slotId, exId, also) { Today.sessionPick(ctx, mode, slotId, exId, also); },
  // 종목별 설정 저장 (patch의 null 값은 지움)
  saveExOverride(exId, patch) {
    const cur = JSON.parse(JSON.stringify(store.state.exercises || { overrides: {} }));
    cur.overrides = cur.overrides || {};
    const o = { ...(cur.overrides[exId] || {}) };
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === undefined) delete o[k]; else o[k] = v; }
    if (Object.keys(o).length) cur.overrides[exId] = o; else delete cur.overrides[exId];
    store.saveExercises(cur);
    overridesSrc = undefined;
    currentRoutine();
  },
  downloads() {
    if (!downloadsPromise) {
      const c = window.claude;
      downloadsPromise = c && typeof c.use === 'function'
        ? Promise.race([c.use('downloads').catch(() => null), new Promise((r) => setTimeout(() => r(null), 5000))])
        : Promise.resolve(null);
    }
    return downloadsPromise;
  },
};

// ---------------- 타이머 ----------------
// 세트 사이 휴식과 별개로 아무 때나 쓰는 타이머 (화면 오른쪽 아래 작은 버튼)
const QT_LABEL = '__quick__';
let pushText = ['휴식 끝!', '다음 세트를 시작하세요'];

// 휴식·타이머 시작: 아이폰 단축어 타이머를 쓰면 그쪽만 울리고 앱 타이머는 조용히 남은 시간만 표시
const iosOn = () => !!store.state.settings.iosTimer;
// 앱 밖에서도 울리는 알림: ntfy가 켜져 있으면 ntfy, 아니면 내 푸시 서버
const ntfyOn = () => Ntfy.settingsOf(store.state.settings).on;
const remote = {
  schedule(at) { return ntfyOn() ? Ntfy.schedule(store.state.settings, at, ...pushText) : Push.schedule(at, ...pushText); },
  cancel() { Ntfy.cancel(store.state.settings); Push.cancel(); },
  isScheduled() { return Ntfy.isScheduled() || Push.isScheduled(); },
  enabled() { return ntfyOn() || Push.enabled(); },
};
function startAnyTimer(seconds, { label = '', next = '' } = {}, text) {
  const st = store.state.settings;
  timer.start(seconds, { label, next, settings: st, silent: iosOn() });
  pushText = text;
  if (!iosOn()) remote.schedule(timer.state.endAt);
  else runRestShortcut(st, seconds);
}
// −15 / +30: 앱 타이머를 바꾸고, 아이폰 타이머도 남은 시간으로 다시 맞춤
function adjustTimer(delta) {
  timer.add(delta);
  const t = timer.state;
  if (!t.running) return;
  if (t.silent) {
    const st = store.state.settings;
    if (st.iosMode === 'notify') { ctx.toast('알림 2번 방식은 시간을 바꿀 수 없어요. 앱 표시만 바뀌어요', 3500); return; }
    const left = Math.max(1, Math.round((t.endAt - Date.now()) / 1000));
    runRestShortcut(st, left);
  } else if (remote.isScheduled()) remote.schedule(t.endAt);
}
function skipTimer() {
  const wasIos = timer.state.running && timer.state.silent;
  timer.stop();
  remote.cancel();
  const st = store.state.settings;
  if (!wasIos || st.iosMode === 'notify') return;
  runRestShortcut(st, 0);
}
const QT_PRESETS = [30, 45, 60, 90, 120, 180, 300];
function qtHTML() {
  const sec = ctx.ui.qtSecs || 60;
  const fmt = (s) => (s < 60 ? `${s}초` : s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s / 60}분`);
  return `
    <div class="modal-title">타이머</div>
    <p class="modal-sub">운동과 상관없이 쓸 수 있어요. 끝나면 휴식 타이머와 같은 소리·알림이 울려요.</p>
    <div class="chips">${QT_PRESETS.map((s) => `<button class="chip ${s === sec ? 'on' : ''}" data-action="qt-pick" data-s="${s}">${fmt(s)}</button>`).join('')}</div>
    <div class="qt-big">
      <button class="step" data-action="qt-step" data-d="-15">−15초</button>
      <b>${fmtClock(sec)}</b>
      <button class="step" data-action="qt-step" data-d="15">+15초</button>
    </div>
    <button class="btn primary" data-action="qt-start">시작</button>
    <button class="btn text" data-action="close-modal">닫기</button>`;
}
const timer = createTimer({
  onTick(left, t) {
    // 화면을 보고 있으면 끝나기 직전에 푸시를 취소 (앱 소리로 울리니까 중복 방지)
    if (t.running && remote.isScheduled() && t.endAt - Date.now() <= (ntfyOn() ? Ntfy.cancelBefore(store.state.settings) : 2000) && document.visibilityState === 'visible') remote.cancel();
    const bar = $('#timerbar');
    if (!t.running) { bar.classList.remove('on'); document.body.classList.remove('timing'); return; }
    bar.classList.add('on');
    document.body.classList.add('timing');
    const pct = t.total ? Math.max(0, Math.min(100, (left / t.total) * 100)) : 0;
    bar.querySelector('.tb-time').textContent = fmtClock(left);
    bar.querySelector('.tb-next').textContent = (t.next ? `다음 · ${t.next}` : t.label === QT_LABEL ? '타이머' : '휴식 중') + (t.silent ? ' · 아이폰 타이머' : '');
    bar.querySelector('.tb-fill').style.width = pct + '%';
  },
  onFinish(t) {
    $('#timerbar').classList.remove('on');
    document.body.classList.remove('timing');
    if (t.silent) return; // 아이폰 타이머가 울림
    const title = t.label === QT_LABEL ? '시간 끝!' : '휴식 끝!';
    if (store.state.settings.flash) ctx.flash(title, t.next ? `다음 · ${t.next}` : '');
    else ctx.toast(title);
  },
});

// ---------------- 렌더 ----------------
function renderChrome() {
  const st = store.state;
  const pill = $('#mode-pill');
  pill.className = 'mode-pill ' + st.mode;
  pill.textContent = st.mode === 'cloud' ? '계정 저장' : st.mode === 'local' ? (STANDALONE ? '이 폰에 저장' : '이 기기에만 저장') : '연결 중';
  const banner = $('#banner');
  const msg = st.error || st.note || (st.mode === 'local' && !STANDALONE ? '지금은 이 기기에만 임시 저장돼요. claude.ai에 로그인한 상태로 열면 계정에 저장돼요.' : '');
  banner.textContent = msg;
  banner.className = 'banner' + (msg ? ' show' : '') + (st.error ? ' error' : '');
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));
}

// 글자를 입력 중인 칸이면 화면을 다시 그리지 않음 (체크박스·버튼은 제외)
function isEditing(el) {
  if (!el || !$('#main').contains(el)) return false;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  return el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes((el.type || '').toLowerCase());
}

function render(force) {
  const main = $('#main');
  const active = document.activeElement;
  if (!force && isEditing(active)) {
    pendingRender = true;
    renderChrome();
    return;
  }
  pendingRender = false;
  renderChrome();
  currentRoutine(); // 나만의 종목·종목 설정 반영
  if (store.state.mode === 'loading') {
    main.innerHTML = '<section class="card"><div class="empty">기록을 불러오는 중…</div></section>';
    return;
  }
  main.innerHTML = TABS[ui.tab].mod.render(ctx);
  const m = TABS[ui.tab].mod;
  if (typeof m.afterRender === 'function') m.afterRender(ctx);
}

function syncDraftFromStore() {
  if (draft) {
    if (dirty) return;
    const fresh = store.state.sessions[draft.id];
    if (fresh && fresh.status === 'active') draft = clone(fresh);
    else if (!fresh || fresh.status === 'done') { draft = null; timer.stop(); remote.cancel(); }
  } else {
    const a = activeFromStore();
    if (a) draft = clone(a);
  }
}

// 테마: auto면 폰의 다크 모드 설정을 따름
const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const t = store.state.settings.theme || 'auto';
  const dark = t === 'dark' || (t === 'auto' && darkMQ && darkMQ.matches);
  document.documentElement.classList.toggle('dark', !!dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0E0F11' : '#EEEBE5');
  try { localStorage.setItem('gymlog-theme', t); } catch (e) { /* 무시 */ }
}
if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', applyTheme);

let lastPreset = null;
store.subscribe(() => {
  applyTheme();
  setBodyweight(store.state.settings.bodyweight);
  const preset = store.state.settings.soundPreset || 'melody';
  if (preset !== lastPreset) { lastPreset = preset; prepareSounds(preset); }
  setMixMode(store.state.settings.soundMix || 'mix', { media: !!store.state.settings.bgSound });
  syncDraftFromStore();
  render(false);
  maybeOnboard();
});

// 처음 쓰는 사람: 저장소를 다 불러온 뒤, 루틴·기록이 없고 안내를 본 적 없으면 사용법 보여주기
let onboardChecked = false;
function maybeOnboard() {
  const st = store.state;
  if (onboardChecked || st.mode === 'loading') return;
  if (st.mode === 'cloud' && !Object.values(st.ready).every(Boolean)) return;
  onboardChecked = true;
  const fresh = !st.settings.onboarded && !st.routine && !Object.keys(st.sessions).length;
  if (fresh && !$('#modal').classList.contains('open')) Onboarding.openTutorial(ctx, true);
}

// ---------------- 이벤트 ----------------
const ACTIONS = {
  ...Today.actions,
  ...History.actions,
  ...Progress.actions,
  ...Options.actions,
  ...Routine.actions,
  ...ExLog.actions,
  ...Onboarding.actions,
  ...Library.actions,
  ...AI.actions,
  ...RecordEdit.actions,
  ...ExSettings.actions,
  ...Power.actions,
  ...Guide.actions,
  'close-modal'() { ctx.ui.aiOpen = false; ctx.closeModal(); },
  tab(el) { go(el.dataset.tab); },
  'qt-open'() { unlockAudio(); ctx.openModal(qtHTML()); },
  'qt-pick'(el) { ctx.ui.qtSecs = Number(el.dataset.s); ctx.openModal(qtHTML()); },
  'qt-step'(el) { ctx.ui.qtSecs = Math.max(5, Math.min(3600, (ctx.ui.qtSecs || 60) + Number(el.dataset.d))); ctx.openModal(qtHTML()); },
  'qt-start'() {
    unlockAudio();
    ctx.closeModal();
    startAnyTimer(ctx.ui.qtSecs || 60, { label: QT_LABEL }, ['시간 끝!', '타이머가 끝났어요']);
  },
  'timer-add'() { adjustTimer(30); },
  'timer-sub'() { adjustTimer(-15); },
  'timer-skip'() { skipTimer(); },
  'flash-close'() { $('#flash').classList.remove('on'); timer.silence(); },
};

// 길게 누르기 (data-longpress="동작이름")
let lp = null;
let lpFired = false;
let suppressClickUntil = 0;
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-longpress]');
  if (!el) return;
  const x = e.clientX, y = e.clientY;
  lp = { el, x, y, t: setTimeout(() => {
    lpFired = true;
    const fn = ACTIONS[el.dataset.longpress];
    if (fn) fn(el, ctx);
    lp = null;
  }, 480) };
});
const cancelLp = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
// 길게 누른 뒤 손을 뗄 때 생기는 클릭 한 번만 무시
document.addEventListener('pointerup', () => {
  cancelLp();
  if (lpFired) { lpFired = false; suppressClickUntil = Date.now() + 350; }
});
document.addEventListener('pointercancel', cancelLp);
document.addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) cancelLp(); });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-longpress]')) e.preventDefault(); });

document.addEventListener('click', (e) => {
  if (Date.now() < suppressClickUntil) { e.preventDefault(); return; }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.action];
  if (!fn) return;
  e.preventDefault();
  try {
    const r = fn(el, ctx);
    if (r && typeof r.catch === 'function') r.catch((err) => { console.error(err); ctx.toast('문제가 생겼어요. 다시 시도해주세요'); });
  } catch (err) {
    console.error(err);
    ctx.toast('문제가 생겼어요. 다시 시도해주세요');
  }
});

// 아이폰은 터치가 끝나는 순간(touchend/click)에만 소리 재생 권한을 줌 → 매번 풀어둠
document.addEventListener('touchend', () => unlockAudio(), { capture: true, passive: true });
document.addEventListener('click', () => unlockAudio(), { capture: true });

document.addEventListener('input', (e) => {
  Today.onInput(e.target, ctx);
  History.onInput(e.target, ctx);
  Guide.onInput(e.target, ctx);
  Routine.onInput(e.target, ctx);
  AI.onInput(e.target, ctx);
  RecordEdit.onInput(e.target, ctx);
});

document.addEventListener('change', (e) => {
  Today.onChange(e.target, ctx);
  Progress.onChange(e.target, ctx);
  Options.onChange(e.target, ctx);
  Routine.onChange(e.target, ctx);
  AI.onChange(e.target, ctx);
  RecordEdit.onChange(e.target, ctx);
  ExSettings.onChange(e.target, ctx);
});

document.addEventListener('focusin', (e) => Today.onFocus(e.target));
document.addEventListener('beforeinput', (e) => Today.onBeforeInput(e));

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const el = e.target;
  if (el.matches('input[data-field="w"]')) {
    e.preventDefault();
    const r = el.closest('.set-row').querySelector('input[data-field="r"]');
    r && r.focus();
  } else if (el.matches('input[data-field="r"]')) {
    e.preventDefault();
    const btn = el.closest('.set-row').querySelector('[data-action="done"]');
    el.blur();
    btn && btn.click();
  } else if (el.id === 'gym-name-input') {
    e.preventDefault();
    const btn = document.querySelector('#modal .btn.primary');
    btn && btn.click();
  }
});

document.addEventListener('focusout', () => {
  setTimeout(() => {
    const a = document.activeElement;
    const editing = isEditing(a);
    if (pendingRender && !editing) render(true);
    if (!editing) repaintBars();
  }, 0);
});

// iOS: 키보드가 닫히거나 화면 크기가 바뀐 뒤 아래 고정 바(탭·타이머)가 안 보이는 경우가 있어 다시 그리게 함
function repaintBars() {
  for (const el of document.querySelectorAll('.tabbar, .timerbar')) {
    el.style.display = 'none';
    void el.offsetHeight;
    el.style.display = '';
  }
}
if (window.visualViewport) {
  let vvT = 0;
  window.visualViewport.addEventListener('resize', () => { clearTimeout(vvT); vvT = setTimeout(repaintBars, 120); });
}
window.addEventListener('orientationchange', () => setTimeout(repaintBars, 300));
window.addEventListener('pageshow', () => setTimeout(repaintBars, 50));

document.addEventListener('visibilitychange', () => {
  // 앱을 벗어나는 순간 휴식 중이면 푸시 예약 (취소됐던 경우 포함)
  if (document.visibilityState === 'hidden' && timer.state.running && !timer.state.silent && !remote.isScheduled() && remote.enabled()) remote.schedule(timer.state.endAt);
  if (document.visibilityState === 'visible') {
    timer.resync();
    setTimeout(repaintBars, 50);
    // 돌아왔는데 아이폰이 소리를 막아둔 상태면, 한 번 터치해 달라고 알려줌 (터치 순간에 다시 풀림)
    const st = store.state.settings;
    if (timer.state.running && !timer.state.silent && st.sound !== false && st.soundMix !== 'solo') {
      setTimeout(() => { if (timer.state.running && document.visibilityState === 'visible' && !audioReady()) ctx.toast('화면을 한 번 눌러주면 끝날 때 소리가 나요', 3500); }, 1200);
    }
    if (draft) keepAwake(true).then((ok) => { if (!ok && !ui.awakeFailed) { ui.awakeFailed = true; render(false); } });
  }
});

// ---------------- 화면 전환 (#today · #history · #growth · #prefs) ----------------
function tabFromHash() {
  const h = (location.hash || '').replace('#', '');
  return Object.keys(TABS).find((k) => TABS[k].hash === h) || 'today';
}

function go(tab) {
  if (!TABS[tab]) return;
  ui.tab = tab;
  if (location.hash !== '#' + TABS[tab].hash) {
    try { history.replaceState(null, '', '#' + TABS[tab].hash); } catch (e) { location.hash = TABS[tab].hash; }
  }
  render(true);
  window.scrollTo({ top: 0 });
}

window.addEventListener('hashchange', () => { const t = tabFromHash(); if (t !== ui.tab) { ui.tab = t; render(true); } });

ui.tab = tabFromHash();
applyTheme();
setMixMode(store.state.settings.soundMix || 'mix', { media: !!store.state.settings.bgSound });
prepareSounds(store.state.settings.soundPreset || 'melody');
render(true);
store.init();
ctx.recordPick = (exId) => RecordEdit.addPicked(ctx, exId);
AI.initAI(ctx);

// 배포한 앱: 오프라인에서도 열리도록 서비스 워커 등록 (claude.ai 안에서는 하지 않음)
// 새 버전을 올리면: 서비스 워커가 새 파일을 받아 교체한 순간 화면을 한 번 새로고침해서 바로 새 버전으로
if (STANDALONE && 'serviceWorker' in navigator && location.protocol === 'https:') {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || draft) return; // 운동 중이면 새로고침하지 않음 (다음에 열 때 적용)
    reloaded = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  });
}
