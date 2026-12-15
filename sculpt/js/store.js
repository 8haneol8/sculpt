// =============================================================
// 저장소 계층
// 화면과 로직은 이 파일의 함수만 씁니다. 저장 방식이 바뀌어도 여기만 고치면 됨.
//  - cloud: claude.ai 계정 저장소 (기기 간 동기화)
//  - local: 이 브라우저에만 임시 저장 (저장소에 연결할 수 없을 때)
// 문서 경로: app/settings · app/routine · gyms/<id> · sessions/<id>
// =============================================================
import { DEFAULT_SETTINGS } from './config/routine.js';

const LS_KEY = 'gymlog-local-v1';
const SETTINGS_PATH = 'app/settings';
const ROUTINE_PATH = 'app/routine';
const LIBRARY_PATH = 'app/library';
const EXERCISES_PATH = 'app/exercises'; // 종목별 설정 { overrides: { exId: {...} } } // 저장해 둔 루틴 세트 { items: [{ id, name, savedAt, routine }] }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (o) => JSON.parse(JSON.stringify(o ?? null));

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);
}

function mergeSettings(saved) {
  const s = { ...DEFAULT_SETTINGS, ...(saved || {}) };
  s.rest = { ...DEFAULT_SETTINGS.rest, ...((saved && saved.rest) || {}) };
  return s;
}

export function createStore() {
  const state = {
    mode: 'loading', // loading | cloud | local
    note: '',        // 사용자에게 보여줄 상태 메시지
    error: '',
    settings: mergeSettings(null),
    routine: null,   // 저장된 루틴 (없으면 기본 루틴 사용)
    library: { items: [] },
    exercises: { overrides: {} },
    gyms: {},
    sessions: {},
    ready: { settings: false, routine: false, library: false, exercises: false, gyms: false, sessions: false },
  };
  const listeners = new Set();
  let db = null;

  // 아직 저장이 확정되지 않은 로컬 변경 (스냅샷이 덮어쓰지 않도록)
  const pending = new Map(); // path -> data | null(삭제)
  const queue = new Map();   // path -> job
  const running = new Set();

  const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });

  function applyPath(path, data) {
    if (path === SETTINGS_PATH) {
      state.settings = mergeSettings(data);
    } else if (path === ROUTINE_PATH) {
      state.routine = data;
    } else if (path === EXERCISES_PATH) {
      state.exercises = data && data.overrides ? data : { overrides: {} };
    } else if (path === LIBRARY_PATH) {
      state.library = data && Array.isArray(data.items) ? data : { items: [] };
    } else if (path.startsWith('gyms/')) {
      const id = path.slice(5);
      if (data === null) delete state.gyms[id]; else state.gyms[id] = { ...data, id };
    } else if (path.startsWith('sessions/')) {
      const id = path.slice(9);
      if (data === null) delete state.sessions[id]; else state.sessions[id] = { ...data, id };
    }
  }

  // ---------- local ----------
  function loadLocal() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        state.settings = mergeSettings(d.settings);
        state.routine = d.routine || null;
        state.library = d.library && Array.isArray(d.library.items) ? d.library : { items: [] };
        state.exercises = d.exercises && d.exercises.overrides ? d.exercises : { overrides: {} };
        state.gyms = d.gyms || {};
        state.sessions = d.sessions || {};
      }
    } catch (e) { /* 저장소 사용 불가 */ }
    state.ready = { settings: true, routine: true, library: true, exercises: true, gyms: true, sessions: true };
  }
  let localTimer = null;
  function persistLocal() {
    clearTimeout(localTimer);
    localTimer = setTimeout(() => {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify({ settings: state.settings, routine: state.routine, library: state.library, exercises: state.exercises, gyms: state.gyms, sessions: state.sessions }));
      } catch (e) {
        state.error = '이 브라우저에 저장할 수 없어요. 기록이 새로고침하면 사라질 수 있어요.';
        emit();
      }
    }, 200);
  }

  // ---------- cloud ----------
  function describeError(e) {
    const code = e && e.code;
    if (code === 'quota_exceeded') return '저장 공간이 가득 찼어요. 오래된 기록을 내보낸 뒤 지워주세요.';
    if (code === 'invalid_argument') return '저장하지 못했어요. 이 페이지에 쓰기 권한이 없을 수 있어요.';
    if (code === 'resource_exhausted') return '저장 요청이 너무 많아요. 잠시 후 다시 시도돼요.';
    if (code === 'revoked') return '접근 권한이 바뀌어 저장할 수 없어요.';
    return '저장 중 문제가 생겼어요. 인터넷 연결을 확인해주세요.';
  }

  async function doWrite(path, job) {
    if (job.op === 'delete') await db.doc(path).delete();
    else await db.doc(path).set(job.data);
  }

  async function run(path) {
    running.add(path);
    while (queue.has(path)) {
      const job = queue.get(path);
      queue.delete(path);
      try {
        await doWrite(path, job);
        if (state.error) { state.error = ''; emit(); }
      } catch (e) {
        if (e && (e.code === 'unavailable' || !e.code)) {
          await sleep(400 + Math.random() * 800);
          try { await doWrite(path, job); continue; } catch (e2) { state.error = describeError(e2); emit(); }
        } else {
          state.error = describeError(e);
          emit();
        }
      }
    }
    running.delete(path);
    if (!queue.has(path)) pending.delete(path);
  }

  function write(path, data) {
    const body = data === null ? null : clone(data);
    applyPath(path, body);
    emit();
    if (state.mode === 'cloud') {
      pending.set(path, body);
      queue.set(path, body === null ? { op: 'delete' } : { op: 'set', data: body });
      if (!running.has(path)) run(path);
    } else {
      persistLocal();
    }
  }

  function overlayPending(prefix, target) {
    for (const [p, v] of pending) {
      if (!p.startsWith(prefix)) continue;
      const id = p.slice(prefix.length);
      if (v === null) delete target[id]; else target[id] = { ...v, id };
    }
    return target;
  }

  function subscribe() {
    const loadTimer = setTimeout(() => {
      if (Object.values(state.ready).some((v) => !v)) {
        state.note = '저장소 응답이 늦어요. 보이는 기록이 최신이 아닐 수 있어요.';
        emit();
      }
    }, 10000);
    const markReady = (k, snap) => {
      if (!snap.metadata || snap.metadata.fromCache === false) state.ready[k] = true;
      if (Object.values(state.ready).every(Boolean)) {
        clearTimeout(loadTimer);
        state.note = '';
      }
    };
    const onErr = (k) => (e) => {
      state.ready[k] = true;
      state.error = e && e.code === 'revoked' ? describeError(e) : '기록을 불러오지 못했어요. 페이지를 다시 열어주세요.';
      emit();
    };

    db.doc(SETTINGS_PATH).onSnapshot((snap) => {
      if (!pending.has(SETTINGS_PATH)) state.settings = mergeSettings(snap.exists ? snap.data() : null);
      markReady('settings', snap);
      emit();
    }, onErr('settings'));

    db.doc(ROUTINE_PATH).onSnapshot((snap) => {
      if (!pending.has(ROUTINE_PATH)) state.routine = snap.exists ? snap.data() : null;
      markReady('routine', snap);
      emit();
    }, onErr('routine'));

    db.doc(EXERCISES_PATH).onSnapshot((snap) => {
      if (!pending.has(EXERCISES_PATH)) {
        const d = snap.exists ? snap.data() : null;
        state.exercises = d && d.overrides ? d : { overrides: {} };
      }
      markReady('exercises', snap);
      emit();
    }, onErr('exercises'));

    db.doc(LIBRARY_PATH).onSnapshot((snap) => {
      if (!pending.has(LIBRARY_PATH)) {
        const d = snap.exists ? snap.data() : null;
        state.library = d && Array.isArray(d.items) ? d : { items: [] };
      }
      markReady('library', snap);
      emit();
    }, onErr('library'));

    db.collection('gyms').onSnapshot((qs) => {
      const next = {};
      qs.docs.forEach((d) => { next[d.id] = { ...d.data(), id: d.id }; });
      state.gyms = overlayPending('gyms/', next);
      markReady('gyms', qs);
      emit();
    }, onErr('gyms'));

    db.collection('sessions').onSnapshot((qs) => {
      const next = {};
      qs.docs.forEach((d) => { next[d.id] = { ...d.data(), id: d.id }; });
      state.sessions = overlayPending('sessions/', next);
      markReady('sessions', qs);
      emit();
    }, onErr('sessions'));
  }

  async function init() {
    let cap = null;
    try {
      const c = typeof window !== 'undefined' ? window.claude : null;
      if (c && typeof c.use === 'function') cap = await withTimeout(c.use('db'), 11000);
    } catch (e) { cap = null; }
    if (cap) {
      db = cap;
      state.mode = 'cloud';
      subscribe();
    } else {
      state.mode = 'local';
      loadLocal();
    }
    emit();
  }

  return {
    state,
    init,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    saveSettings(patch) {
      const next = { ...state.settings, ...patch };
      if (patch.rest) next.rest = { ...state.settings.rest, ...patch.rest };
      write(SETTINGS_PATH, next);
    },
    saveRoutine(routine) { write(ROUTINE_PATH, routine); },
    saveLibrary(library) { write(LIBRARY_PATH, library); },
    saveExercises(exercises) { write(EXERCISES_PATH, exercises); },
    saveGym(gym) { const { id, ...rest } = gym; write(`gyms/${id}`, rest); },
    deleteGym(id) { write(`gyms/${id}`, null); },
    saveSession(session) { const { id, ...rest } = session; write(`sessions/${id}`, rest); },
    deleteSession(id) { write(`sessions/${id}`, null); },
    // 내보내기용 전체 데이터
    dump() { return clone({ settings: state.settings, routine: state.routine, library: state.library, exercises: state.exercises, gyms: state.gyms, sessions: state.sessions }); },
  };
}
