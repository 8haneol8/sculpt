// Sculpt 서비스 워커: 앱 파일을 저장해 두고 오프라인에서도 열리게 함
// 새로 배포하면 VERSION이 바뀌어 옛 캐시를 지움
const VERSION = 'sculpt-9958a2485b';
const FILES = ["./", "css/style.css", "icons/icon-180.png", "icons/icon-512.png", "icons/icon.svg", "index.html", "js/app.js", "js/config/guide.js", "js/config/guide1.js", "js/config/guide2.js", "js/config/power.js", "js/config/presets.js", "js/config/routine.js", "js/logic/catalog.js", "js/logic/plates.js", "js/logic/progression.js", "js/logic/recommend.js", "js/logic/routine.js", "js/logic/routineEdit.js", "js/logic/routineFormat.js", "js/logic/stats.js", "js/logic/week.js", "js/store.js", "js/ui/ai.js", "js/ui/chart.js", "js/ui/common.js", "js/ui/exSettings.js", "js/ui/exlog.js", "js/ui/guide.js", "js/ui/history.js", "js/ui/library.js", "js/ui/motion.js", "js/ui/onboarding.js", "js/ui/options.js", "js/ui/power.js", "js/ui/progress.js", "js/ui/recordEdit.js", "js/ui/routineEditor.js", "js/ui/sound.js", "js/ui/timer.js", "js/ui/today.js", "manifest.webmanifest"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 앱 파일: 저장해 둔 것을 먼저 보여주고 뒤에서 새로 받아 갱신 / 글꼴 등 외부 파일: 한 번 받으면 저장
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
