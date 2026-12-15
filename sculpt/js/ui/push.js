// 잠금 화면·다른 앱 사용 중에도 휴식 끝을 알려주는 푸시 알림
// 홈 화면에 추가한 앱(아이폰 16.4+)에서만 동작. 서버가 정해진 시각에 푸시를 보내면
// 서비스 워커가 '휴식 끝' 알림을 띄움 → 알림음이 음악을 멈추지 않고 울림.
import { PUSH } from '../config/push.js';
import { STANDALONE } from './common.js';

const LS = 'sculpt-push-sub';
let scheduledAt = 0;

export function configured() { return !!(STANDALONE && PUSH.server && PUSH.vapidPublicKey); }
export function supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
export function installed() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
function getSub() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
export function enabled() { return !!getSub() && supported() && Notification.permission === 'granted'; }

const keyBytes = (b64) => { const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };

function post(path, body) {
  return fetch(PUSH.server.replace(/\/$/, '') + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true,
  }).then((r) => r.ok).catch(() => false);
}

// 알림 문구를 서비스 워커에 미리 알려둠 (푸시에는 내용을 싣지 않음)
async function tellWorker(title, body) {
  try {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active) reg.active.postMessage({ type: 'push-text', title, body });
  } catch (e) { /* 무시 */ }
}

export async function enable() {
  if (!configured() || !supported()) return { ok: false, why: '이 환경에서는 쓸 수 없어요' };
  if (!installed()) return { ok: false, why: '홈 화면에 추가한 앱에서 켜주세요' };
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, why: '알림을 허용해야 해요. 아이폰 설정 → 알림 → Sculpt에서 켤 수 있어요' };
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUSH.vapidPublicKey) });
    localStorage.setItem(LS, JSON.stringify(sub.toJSON ? sub.toJSON() : sub));
    return { ok: true };
  } catch (e) {
    return { ok: false, why: '알림 등록에 실패했어요. 잠시 후 다시 해주세요' };
  }
}

export async function disable() {
  await cancel();
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await sub.unsubscribe();
  } catch (e) { /* 무시 */ }
  localStorage.removeItem(LS);
}

export async function schedule(endAt, title = '휴식 끝!', body = '다음 세트를 시작하세요') {
  const sub = getSub();
  if (!configured() || !sub || !enabled()) return false;
  scheduledAt = endAt;
  tellWorker(title, body);
  return post('/schedule', { sub, at: endAt });
}

export async function cancel() {
  const sub = getSub();
  if (!scheduledAt || !sub || !configured()) { scheduledAt = 0; return false; }
  scheduledAt = 0;
  return post('/cancel', { endpoint: sub.endpoint });
}

export function isScheduled() { return scheduledAt > 0; }

export async function test(seconds = 10) {
  return schedule(Date.now() + seconds * 1000, '테스트 알림', '잠금 화면에서도 이렇게 울려요');
}
