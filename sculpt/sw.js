// Sculpt 서비스 워커: 앱 파일을 저장해 두고 오프라인에서도 열리게 함
// 새로 배포하면 VERSION이 바뀌어 옛 캐시를 지움
const VERSION = 'sculpt-26f3883005';
const FILES = ["./", "css/style.css", "icons/icon-180.png", "icons/icon-512.png", "icons/icon.svg", "index.html", "js/app.js", "js/config/guide.js", "js/config/guide1.js", "js/config/guide2.js", "js/config/power.js", "js/config/presets.js", "js/config/push.js", "js/config/routine.js", "js/logic/catalog.js", "js/logic/plates.js", "js/logic/progression.js", "js/logic/recommend.js", "js/logic/routine.js", "js/logic/routineEdit.js", "js/logic/routineFormat.js", "js/logic/stats.js", "js/logic/week.js", "js/store.js", "js/ui/ai.js", "js/ui/chart.js", "js/ui/common.js", "js/ui/exSettings.js", "js/ui/exlog.js", "js/ui/guide.js", "js/ui/history.js", "js/ui/library.js", "js/ui/motion.js", "js/ui/ntfy.js", "js/ui/onboarding.js", "js/ui/options.js", "js/ui/power.js", "js/ui/progress.js", "js/ui/push.js", "js/ui/recordEdit.js", "js/ui/routineEditor.js", "js/ui/sound.js", "js/ui/timer.js", "js/ui/today.js", "manifest.webmanifest"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'sculpt-push').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 앱 파일: 저장해 둔 것을 먼저 보여주고 뒤에서 새로 받아 갱신 / 글꼴 등 외부 파일: 한 번 받으면 저장
// ---- 잠금 화면 휴식 알림 (푸시) ----
// 푸시에는 내용이 없어서, 앱이 미리 알려준 문구를 캐시에 보관해 두고 씀
const TEXT_KEY = './__push_text__';
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'push-text') e.waitUntil(caches.open('sculpt-push').then((c) => c.put(TEXT_KEY, new Response(JSON.stringify({ title: d.title, body: d.body })))));
});
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let t = { title: '휴식 끝!', body: '다음 세트를 시작하세요' };
    try { const r = await (await caches.open('sculpt-push')).match(TEXT_KEY); if (r) t = await r.json(); } catch (err) { /* 기본 문구 */ }
    await self.registration.showNotification(t.title, { body: t.body, tag: 'sculpt-rest', renotify: true, icon: 'icons/icon-180.png', badge: 'icons/icon-180.png' });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
