// ntfy 알림: 휴식이 끝날 시각에 ntfy 공용 서버가 폰의 ntfy 앱으로 알림을 보냄
// - 서버를 따로 운영할 필요 없음 (https://ntfy.sh 무료)
// - 같은 번호(sequence id)로 다시 보내면 예약이 바뀌고, DELETE로 취소
// - 예약은 최소 10초 뒤부터 가능
const SEQ = 'rest';
let scheduledAt = 0;

export function settingsOf(st) { const n = (st && st.ntfy) || {}; return { on: !!n.on && !!n.topic, topic: n.topic || '', server: (n.server || 'https://ntfy.sh').replace(/\/$/, '') }; }
export function newTopic() {
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  return 'sculpt-' + Array.from(a, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20);
}

export async function schedule(st, endAt, title = '휴식 끝!', body = '다음 세트를 시작하세요') {
  const n = settingsOf(st);
  if (!n.on) return false;
  const at = Math.round(endAt / 1000);
  if (at - Date.now() / 1000 < 10) return false; // ntfy 최소 예약 10초
  scheduledAt = endAt;
  const q = new URLSearchParams({ title, priority: 'high', tags: 'muscle', at: String(at) });
  try {
    const r = await fetch(`${n.server}/${encodeURIComponent(n.topic)}/${SEQ}?${q}`, { method: 'POST', body, keepalive: true });
    return r.ok;
  } catch (e) { return false; }
}

export async function cancel(st) {
  const n = settingsOf(st);
  if (!scheduledAt || !n.on) { scheduledAt = 0; return false; }
  scheduledAt = 0;
  try { const r = await fetch(`${n.server}/${encodeURIComponent(n.topic)}/${SEQ}`, { method: 'DELETE', keepalive: true }); return r.ok || r.status === 404; } catch (e) { return false; }
}

export function isScheduled() { return scheduledAt > 0; }

export async function test(st) {
  return schedule(st, Date.now() + 12000, '테스트 알림', '잠금 화면에서도 이렇게 와요');
}
