// 알림음 엔진
// 아이폰 사파리는 Web Audio(실시간 합성) 소리를 무음 스위치에 따라 꺼버리고,
// 터치 직후가 아니면 재생을 막는 경우가 많음.
// 그래서 소리를 미리 WAV 파일로 만들어 두고 <audio>로 재생함.
// (<audio>는 미디어 소리로 취급돼서 무음 스위치 영향을 덜 받고, 한 번 터치로 풀어두면 나중에도 재생됨)

const N = { G5: 784, A5: 880, B5: 988, C6: 1047, D6: 1175, E6: 1319, G6: 1568, A6: 1760, C7: 2093 };

// ---------- 합성 (실시간·파일 만들기 공용) ----------
function voice(c, dest, when, freq, dur, type = 'sine', vol = 0.5) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.01);
  g.gain.setValueAtTime(vol, when + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g).connect(dest);
  osc.start(when);
  osc.stop(when + dur + 0.05);
  return osc;
}
// 마림바: 부드러운 기본음 + 짧게 사라지는 높은 배음
function marimba(c, d, t, f, vol = 0.5, dur = 0.6) {
  return [voice(c, d, t, f, dur, 'sine', vol), voice(c, d, t, f * 4, Math.min(0.12, dur), 'sine', vol * 0.18), voice(c, d, t, f * 2, dur * 0.5, 'triangle', vol * 0.15)];
}
// 종: 맑고 길게 울리는 소리
function bell(c, d, t, f, vol = 0.45, dur = 1.4) {
  return [voice(c, d, t, f, dur, 'sine', vol), voice(c, d, t, f * 2.76, dur * 0.6, 'sine', vol * 0.28), voice(c, d, t, f * 5.4, dur * 0.3, 'sine', vol * 0.1)];
}

const SOUNDS = {
  // 산뜻한 선율: 솔-도-미-솔, 미-솔-도~ 두 번 (약 2.4초)
  melody: {
    len: 2.5,
    play(c, d, t) {
      const phrase = [['G5', 0], ['C6', 0.1], ['E6', 0.2], ['G6', 0.3], ['E6', 0.5], ['G6', 0.6], ['C7', 0.7, 0.65]];
      const out = [];
      [0, 1.1].forEach((off, k) => {
        for (const [n, at, dur] of phrase) out.push(...marimba(c, d, t + off + at, N[n], k ? 0.42 : 0.55, dur || 0.32));
      });
      return out;
    },
  },
  // 맑은 종소리: 도-미-솔-높은 도 (약 2.3초)
  bell: {
    len: 2.4,
    play(c, d, t) {
      return [...bell(c, d, t, N.C6, 0.45, 0.95), ...bell(c, d, t + 0.3, N.E6, 0.45, 0.95), ...bell(c, d, t + 0.6, N.G6, 0.45, 0.95), ...bell(c, d, t + 0.97, N.C7, 0.5, 1.25)];
    },
  },
  // 또렷한 띠리링: 빠르게 올라가는 소리 3번 (약 2.2초)
  bright: {
    len: 2.3,
    play(c, d, t) {
      const notes = [N.C6, N.E6, N.G6, N.C7];
      const out = [];
      for (let rep = 0; rep < 3; rep++) {
        notes.forEach((f, k) => {
          const at = t + rep * 0.68 + k * 0.1;
          const dur = k === notes.length - 1 ? 0.34 : 0.1;
          out.push(voice(c, d, at, f, dur, 'square', 0.3), voice(c, d, at, f * 2, dur, 'triangle', 0.2));
        });
      }
      return out;
    },
  },
  // 예고음: 발랄한 "또로롱"
  pre: {
    len: 0.9,
    play(c, d, t) {
      return [...marimba(c, d, t, N.A5, 0.4, 0.25), ...marimba(c, d, t + 0.09, N.C6, 0.4, 0.25), ...marimba(c, d, t + 0.18, N.E6, 0.45, 0.4)];
    },
  },
};

function masterChain(c) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 6;
  comp.ratio.value = 8;
  comp.attack.value = 0.002;
  comp.release.value = 0.12;
  const g = c.createGain();
  g.gain.value = 1.6;
  g.connect(comp).connect(c.destination);
  return g;
}

// ---------- WAV 파일 만들기 ----------
function toWav(buffer) {
  const data = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
  const scale = peak > 0 ? 0.95 / peak : 1; // 최대 음량으로 맞춤
  const sr = buffer.sampleRate;
  const bytes = new ArrayBuffer(44 + data.length * 2);
  const v = new DataView(bytes);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + data.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i] * scale));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

function renderSound(kind) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !SOUNDS[kind]) return Promise.resolve(null);
  const sr = 44100;
  const c = new OAC(1, Math.ceil(SOUNDS[kind].len * sr), sr);
  SOUNDS[kind].play(c, masterChain(c), 0.02);
  return new Promise((resolve) => {
    const done = (buf) => { try { resolve(URL.createObjectURL(toWav(buf))); } catch (e) { resolve(null); } };
    try {
      const p = c.startRendering();
      if (p && typeof p.then === 'function') p.then(done, () => resolve(null));
      else c.oncomplete = (e) => done(e.renderedBuffer);
    } catch (e) { resolve(null); }
  });
}

// ---------- 재생 ----------
const players = {}; // kind -> <audio>
const pending = {};
let unlocked = false;
let liveCtx = null;

function ensure(kind) {
  if (players[kind] || pending[kind]) return;
  pending[kind] = renderSound(kind).then((url) => {
    if (!url) return;
    const a = new Audio();
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.src = url;
    players[kind] = a;
    if (unlocked) { try { a.load(); } catch (e) { /* 무시 */ } }
  });
}

export function prepareSounds(preset = 'melody') {
  ensure(preset);
  ensure('pre');
}

// 다른 앱 음악과의 관계 (아이폰 사파리 16.4+ Audio Session)
//   mix  = 'ambient'  : 음악과 같이 울림 (무음 스위치를 켜면 안 들림)   ← 기본
//   solo = 'playback' : 음악을 멈추고 울림 (무음 스위치와 상관없이 울림)
// 아이폰은 <audio>(미디어 재생)를 음악처럼 취급해서, 홈 화면 앱에서는 다른 음악을 멈춤.
// 그래서 같이 듣기에서는 <audio>를 아예 쓰지 않고 Web Audio(실시간 합성)로만 울림.
// ('잠깐 줄이기'는 웹킷이 ambient와 똑같이 처리해서 뺌)
const SESSION_TYPE = { mix: 'ambient', solo: 'playback' };
let mixMode = 'mix';
let mediaNeeded = false; // <audio>가 필요한 경우: 멈추기 모드, 휴식 소리 트랙
export function setMixMode(m, { media = false } = {}) {
  mixMode = SESSION_TYPE[m] ? m : 'mix';
  mediaNeeded = mixMode === 'solo' || !!media;
  setSession();
}
function setSession(type) {
  try { if (navigator.audioSession) navigator.audioSession.type = type || SESSION_TYPE[mixMode]; } catch (e) { /* 미지원 */ }
}

// ---------- 실시간 소리(Web Audio) 상태 관리 ----------
// 아이폰은 앱이 뒤로 갔다 오거나 알림이 오면 Web Audio를 'interrupted'(중단) 상태로 두고
// 한동안 풀어주지 않을 때가 있음. 이 상태에서 소리를 예약하면 재생되지 않고 쌓였다가,
// 나중에 상태가 풀리는 순간(예: 알림센터에서 알림을 지울 때) 한꺼번에 울림.
// → 터치할 때마다 멈춘 상태면 깨우거나 새로 만들고, 울릴 때 멈춰 있으면 깨운 뒤에만 울림.
const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
function freshCtx() {
  if (!AC) return null;
  const old = liveCtx;
  try { liveCtx = new AC(); } catch (e) { return old; }
  if (old && old !== liveCtx) { try { old.close(); } catch (e) { /* 무시 */ } }
  watchCtx(liveCtx);
  return liveCtx;
}
function watchCtx(c) {
  try {
    c.onstatechange = () => {
      if (c !== liveCtx) return;
      // 보고 있는 중에 멈추면 잠깐 뒤 다시 깨워봄
      if (c.state !== 'running' && c.state !== 'closed' && document.visibilityState === 'visible') setTimeout(() => wake(false), 400);
    };
  } catch (e) { /* 무시 */ }
}
function silentTick(c) { // 1샘플 무음 재생 (터치 순간에 하면 이후 재생이 풀림)
  try {
    const b = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = b; src.connect(c.destination); src.start(0);
  } catch (e) { /* 무시 */ }
}
// byTouch: 터치 순간이면 true (아이폰은 터치 순간에만 확실히 깨울 수 있음)
function wake(byTouch) {
  if (!AC) return;
  if (!liveCtx || liveCtx.state === 'closed') { freshCtx(); }
  else if (liveCtx.state !== 'running') {
    const st = liveCtx.state;
    try { const p = liveCtx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 무시 */ }
    // suspended가 아니면(아이폰 interrupted) 이어 쓰지 말고 새로 만듦
    if (st !== 'suspended' && byTouch) freshCtx();
  }
  if (liveCtx) {
    if (liveCtx.state !== 'running') { try { const p = liveCtx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 무시 */ } }
    silentTick(liveCtx);
  }
}
export function audioReady() { return !!liveCtx && liveCtx.state === 'running'; }

// 터치(클릭)할 때마다 불러서 소리 재생 권한을 풀어둠
export function unlockAudio() {
  setSession();
  if (mediaNeeded) {
    unlockTrack();
    for (const a of Object.values(players)) {
      try { if (!a.dataset.unlocked) { a.load(); a.dataset.unlocked = '1'; } } catch (e) { /* 무시 */ }
    }
    if (Object.keys(players).length) unlocked = true;
  }
  wake(true);
}

export function isUnlocked() { return unlocked; }

// 멈춘 상태에 소리를 예약하면 나중에 엉뚱한 때 울리므로, 깨어 있을 때만 울림.
// 멈춰 있으면 깨워보고 1.5초 안에 깨어나면 그때 울리고, 못 깨우면 이번 소리는 버림.
let waitTimer = null;
function playLive(kind) {
  if (!AC || !SOUNDS[kind]) return false;
  const go = () => {
    try { SOUNDS[kind].play(liveCtx, masterChain(liveCtx), liveCtx.currentTime + 0.03); return true; } catch (e) { return false; }
  };
  if (liveCtx && liveCtx.state === 'running') return go();
  wake(false);
  if (liveCtx && liveCtx.state !== 'running' && liveCtx.state !== 'suspended') freshCtx(); // interrupted면 새로 만들어 봄
  if (liveCtx && liveCtx.state === 'running') return go();
  clearInterval(waitTimer);
  const until = Date.now() + 1500;
  waitTimer = setInterval(() => {
    if (liveCtx && liveCtx.state === 'running') { clearInterval(waitTimer); go(); }
    else if (Date.now() > until) clearInterval(waitTimer);
    else wake(false);
  }, 100);
  return true;
}

let current = null;
export function playSound(kind) {
  setSession();
  // 같이 듣기: Web Audio만 사용 (음악을 멈추지 않음)
  if (mixMode !== 'solo') return playLive(kind);
  if (current) { try { current.pause(); } catch (e) { /* 무시 */ } }
  const a = players[kind];
  if (a) {
    try {
      a.currentTime = 0;
      a.muted = false;
      const p = a.play();
      current = a;
      if (p && typeof p.catch === 'function') p.catch(() => playLive(kind));
      return true;
    } catch (e) { /* 아래로 */ }
  } else {
    ensure(kind);
  }
  return playLive(kind);
}

export function stopSound() {
  if (current) { try { current.pause(); current.currentTime = 0; } catch (e) { /* 무시 */ } }
}

// =============================================================
// 휴식 소리 트랙 (실험): 휴식 시간 길이의 오디오 한 개
//   [무음 ...] [예고음] [무음 ...] [종료음]
// 화면이 꺼지거나 다른 앱으로 넘어가도 '음악처럼' 계속 재생되면
// 손대지 않아도 예고음과 종료음이 정확한 시점에 울림
// =============================================================
const TRACK_SR = 12000; // 파일 크기를 줄이려고 낮은 샘플레이트 사용 (3분 ≈ 4MB)
const pcmCache = {};     // kind -> Float32Array (TRACK_SR 기준, 최대 음량 정규화)

function renderPCM(kind) {
  if (pcmCache[kind]) return pcmCache[kind];
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC || !SOUNDS[kind]) return null;
  pcmCache[kind] = new Promise((resolve) => {
    try {
      const c = new OAC(1, Math.ceil(SOUNDS[kind].len * TRACK_SR), TRACK_SR);
      SOUNDS[kind].play(c, masterChain(c), 0.02);
      const done = (buf) => {
        const d = buf.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
        const out = new Float32Array(d.length);
        const k = peak > 0 ? 0.95 / peak : 1;
        for (let i = 0; i < d.length; i++) out[i] = d[i] * k;
        pcmCache[kind] = out;
        resolve(out);
      };
      const p = c.startRendering();
      if (p && typeof p.then === 'function') p.then(done, () => resolve(null));
      else c.oncomplete = (e) => done(e.renderedBuffer);
    } catch (e) { resolve(null); }
  });
  return pcmCache[kind];
}

export function prepareTrackSounds(preset) {
  renderPCM(preset || 'melody');
  renderPCM('pre');
}

function pcmReady(kind) {
  const v = pcmCache[kind];
  return v instanceof Float32Array ? v : null;
}

// 동기적으로 만들어야 터치 직후에 바로 재생할 수 있음 (미리 렌더된 소리 사용)
function composeTrack(seconds, preset, pre) {
  const end = pcmReady(preset) || pcmReady('melody');
  if (!end) return null;
  const preP = pre > 0 && seconds > pre + 1 ? pcmReady('pre') : null;
  const total = Math.ceil(seconds * TRACK_SR) + end.length;
  const pcm = new Int16Array(total);
  const put = (src, at) => {
    for (let i = 0; i < src.length && at + i < total; i++) pcm[at + i] = Math.max(-1, Math.min(1, src[i])) * 0x7fff;
  };
  if (preP) put(preP, Math.floor((seconds - pre) * TRACK_SR));
  put(end, Math.floor(seconds * TRACK_SR));
  const bytes = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(bytes);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, TRACK_SR, true); v.setUint32(28, TRACK_SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  new Int16Array(bytes, 44).set(pcm);
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
}

let trackEl = null;
let trackUrl = null;

// 터치할 때 미리 만들어 둔 재생기를 풀어둠
export function unlockTrack() {
  if (!trackEl) {
    trackEl = new Audio();
    trackEl.setAttribute('playsinline', '');
    trackEl.preload = 'auto';
  }
  try { if (!trackEl.dataset.unlocked) { trackEl.load(); trackEl.dataset.unlocked = '1'; } } catch (e) { /* 무시 */ }
}

// mix: 다른 음악과 섞어서 재생 시도 (지원하는 아이폰만, 무음 스위치를 따를 수 있음)
export function startRestTrack(seconds, { preset = 'melody', pre = 10, mix = false } = {}) {
  stopRestTrack();
  const url = composeTrack(seconds, preset, pre);
  if (!url) { prepareTrackSounds(preset); return false; }
  unlockTrack();
  setSession(mix ? 'ambient' : 'playback'); // 잠금 화면에서 계속 재생하려면 playback이어야 함
  trackUrl = url;
  trackEl.src = url;
  trackEl.currentTime = 0;
  const p = trackEl.play();
  if (p && typeof p.catch === 'function') p.catch(() => { /* 재생 거부 */ });
  return true;
}

export function stopRestTrack() {
  if (trackEl) { try { trackEl.pause(); } catch (e) { /* 무시 */ } }
  setSession(); // 트랙이 끝나면 다시 음악과 섞이는 방식으로
  if (trackUrl) { try { URL.revokeObjectURL(trackUrl); } catch (e) { /* 무시 */ } trackUrl = null; }
}

export function trackPlaying() {
  return !!(trackEl && trackUrl && !trackEl.paused);
}

// 홈 화면 앱이 뒤로 갔다 돌아오면 Web Audio가 멈춰 있을 수 있어 다시 깨움
if (typeof document !== 'undefined') {
  const back = () => { if (document.visibilityState === 'visible' && liveCtx && liveCtx.state !== 'running') wake(false); };
  document.addEventListener('visibilitychange', back);
  window.addEventListener('pageshow', back);
  window.addEventListener('focus', back);
}
