// 휴식 타이머: 카운트다운 · 예고음 · 종료음 · 화면 꺼짐 방지
// 시간은 종료 시각 기준으로 계산해서, 화면이 잠깐 꺼졌다 와도 정확함
import { playSound, stopSound, unlockAudio, audioReady, prepareSounds, startRestTrack, stopRestTrack, prepareTrackSounds, setMixMode } from './sound.js';
export { setMixMode };

export { unlockAudio, audioReady };

export function prepareAllSounds(preset) {
  prepareSounds(preset);
  prepareTrackSounds(preset);
}
export { prepareAllSounds as prepareSounds };

// 아이폰 시계 앱 타이머 (단축어 앱의 '타이머 시작' 동작을 실행)
// 홈 화면 앱/일반 사파리에서 동작. claude.ai 안에서는 막힐 수 있음
export function runShortcut(name, text) {
  const url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${encodeURIComponent(String(text))}`;
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_top';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch (e) {
    return false;
  }
}

// 설정에 맞춰 휴식 알림용 단축어 실행
// - timer: 입력 "180" → 시계 타이머 180초
// - notify: 입력 "165/15" → 165초 대기 후 알림, 15초 대기 후 알림
// seconds = 0 → 아이폰 타이머 취소 (단축어에 '타이머 취소'가 있어야 함)
export function runRestShortcut(settings, seconds) {
  if (seconds === 0 && settings.iosMode !== 'notify') return runShortcut(settings.iosTimerName || '휴식타이머', 0);
  const secs = Math.max(1, Math.round(seconds));
  if (settings.iosMode === 'notify') {
    const pre = Number(settings.preAlert ?? 10) || 0;
    const p = pre > 0 && secs > pre + 1 ? pre : 0;
    return runShortcut(settings.iosNotifyName || '휴식알림', `${secs - p}/${p}`);
  }
  return runShortcut(settings.iosTimerName || '휴식타이머', secs);
}

// 휴식 소리 트랙 테스트 (30초)
export function testRestTrack(settings, seconds = 30) {
  unlockAudio();
  return startRestTrack(seconds, { preset: settings.soundPreset || 'melody', pre: Number(settings.preAlert ?? 10) || 0, mix: false });
}
export { stopRestTrack };

export function playTestChime(preset) {
  unlockAudio();
  prepareSounds(preset);
  playSound(preset || 'melody');
}

export function playTestPreAlert() {
  unlockAudio();
  playSound('pre');
}

// ---------- 화면 꺼짐 방지 ----------
let wakeLock = null;
export async function keepAwake(on) {
  try {
    if (on) {
      if (!wakeLock && navigator.wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
      return !!wakeLock;
    }
    if (wakeLock) { await wakeLock.release(); wakeLock = null; }
    return false;
  } catch (e) {
    wakeLock = null;
    return false;
  }
}

// ---------- 타이머 ----------
export function createTimer({ onTick, onFinish }) {
  // silent: 아이폰 타이머(단축어)가 대신 울릴 때 → 앱은 남은 시간만 보여주고 소리·알림 없음
  const t = { endAt: 0, total: 0, label: '', next: '', running: false, interval: null, settings: {}, preFired: false, track: false, silent: false };

  function startTrack(seconds) {
    t.track = soundOn() && !!t.settings.bgSound && startRestTrack(seconds, {
      preset: t.settings.soundPreset || 'melody',
      pre: Number(t.settings.preAlert ?? 10) || 0,
      mix: false,
    });
  }

  function soundOn() { return !t.silent && t.settings && t.settings.sound !== false; }

  function tick() {
    if (!t.running) return;
    const leftExact = (t.endAt - Date.now()) / 1000;
    const left = Math.max(0, Math.ceil(leftExact));
    const pre = Number(t.settings.preAlert ?? 10) || 0;
    if (soundOn() && pre > 0 && !t.preFired && t.total > pre + 0.5 && leftExact <= pre && leftExact > 0.5) {
      t.preFired = true;
      if (!t.track) playSound('pre'); // 소리 트랙이 재생 중이면 트랙이 대신 울림
    }
    onTick && onTick(left, t);
    if (leftExact <= 0) finish();
  }

  function finish() {
    t.running = false;
    clearInterval(t.interval);
    if (soundOn() && !t.track) playSound(t.settings.soundPreset || 'melody');
    t.track = false;
    onFinish && onFinish(t);
  }

  return {
    get state() { return t; },
    start(seconds, { label = '', next = '', settings = {}, silent = false } = {}) {
      t.silent = !!silent;
      t.total = seconds;
      t.endAt = Date.now() + seconds * 1000;
      t.label = label;
      t.next = next;
      t.settings = settings || {};
      t.preFired = false;
      t.running = true;
      prepareAllSounds(t.settings.soundPreset || 'melody');
      startTrack(seconds);
      clearInterval(t.interval);
      t.interval = setInterval(tick, 200);
      tick();
    },
    add(sec) {
      if (!t.running) return;
      t.endAt += sec * 1000;
      t.total += sec;
      const pre = Number(t.settings.preAlert ?? 10) || 0;
      if ((t.endAt - Date.now()) / 1000 > pre) t.preFired = false;
      if (t.track) startTrack(Math.max(1, (t.endAt - Date.now()) / 1000));
      tick();
    },
    stop() {
      t.running = false;
      clearInterval(t.interval);
      if (t.track) { stopRestTrack(); t.track = false; }
      onTick && onTick(0, t);
    },
    silence() { stopSound(); stopRestTrack(); },
    resync() { tick(); },
  };
}
