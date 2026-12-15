// =============================================================
// 동작 그림: 아주 단순한 막대 인형 애니메이션 + 움직이는 궤적(점선)
// - 옆에서 본 모습(side), 앞에서 본 모습(front), 위에서 본 모습(top)
// - 패턴마다 자세 A ↔ B 두 개만 정하고 사이를 부드럽게 오감
// - 각도는 도(deg): 0 = 오른쪽, 90 = 위, 180 = 왼쪽, -90 = 아래 (사람은 오른쪽을 봄)
// =============================================================
import { getExercise } from '../logic/catalog.js';

const L = { t: 38, ua: 20, fa: 19, th: 26, sh: 26, ft: 9, neck: 5, head: 7 };
const G = 142; // 바닥 높이
const rad = (d) => (d * Math.PI) / 180;
const dir = (a) => [Math.cos(rad(a)), -Math.sin(rad(a))];
const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };

const STAND = { t: 90, ua: -92, fa: -92, th: -90, sh: -90, ft: 0 };
const SIT = { t: 90, ua: -92, fa: -92, th: 0, sh: -90, ft: 0 };

// 2관절 IK: base에서 target까지 l1·l2로 닿게, 굽는 방향(pref: up/down/front/back)을 골라 관절 위치
function ik(base, target, l1, l2, pref) {
  const dx = target[0] - base[0], dy = target[1] - base[1];
  let d = Math.hypot(dx, dy);
  const maxD = l1 + l2 - 0.01, minD = Math.abs(l1 - l2) + 0.01;
  const th = Math.atan2(dy, dx);
  const dd = Math.min(maxD, Math.max(minD, d));
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd))));
  const c1 = [base[0] + l1 * Math.cos(th + a), base[1] + l1 * Math.sin(th + a)];
  const c2 = [base[0] + l1 * Math.cos(th - a), base[1] + l1 * Math.sin(th - a)];
  const v = { up: [0, -1], down: [0, 1], front: [1, 0], back: [-1, 0] }[pref || 'down'];
  const m = [(base[0] + target[0]) / 2, (base[1] + target[1]) / 2];
  const s1 = (c1[0] - m[0]) * v[0] + (c1[1] - m[1]) * v[1];
  const s2 = (c2[0] - m[0]) * v[0] + (c2[1] - m[1]) * v[1];
  const j = s1 >= s2 ? c1 : c2;
  // 닿지 않으면 끝점을 팔·다리 길이만큼으로 당김
  const end = d > maxD ? [base[0] + dx / d * maxD, base[1] + dy / d * maxD] : target;
  return [j, end];
}

// 옆모습 관절 계산
// 몸통: hip+t / sho+t / hip+sho(둘 다 주면 각도 자동) / root 'foot'·'hand' + 각도
// 팔: hand(절대 위치) 또는 handRel(어깨 기준) → IK(eb), 아니면 ua·fa 각도
// 다리: ank(절대 위치) → IK(kb), 아니면 th·sh 각도
function sideJoints(p) {
  let hip, sh, el, hd, kn, an;
  let t = p.t;
  if (p.hip && p.sho) { hip = p.hip; sh = p.sho; t = (Math.atan2(-(sh[1] - hip[1]), sh[0] - hip[0]) * 180) / Math.PI; }
  else if (p.sho) { sh = p.sho; hip = add(sh, t + 180, L.t); }
  else if (p.hip) { hip = p.hip; sh = add(hip, t, L.t); }
  else if (p.root === 'foot') {
    an = p.at; kn = add(an, p.sh + 180, L.sh); hip = add(kn, p.th + 180, L.th); sh = add(hip, t, L.t);
  } else if (p.root === 'hand') {
    hd = p.at; el = add(hd, p.fa + 180, L.fa); sh = add(el, p.ua + 180, L.ua); hip = add(sh, t + 180, L.t);
  }
  if (!hd) {
    const tgt = p.hand || (p.handRel ? [sh[0] + p.handRel[0], sh[1] + p.handRel[1]] : null);
    if (tgt) [el, hd] = ik(sh, tgt, L.ua, L.fa, p.eb);
    else { el = add(sh, p.ua, L.ua); hd = add(el, p.fa, L.fa); }
  } else if (!el) el = add(hd, p.fa + 180, L.fa);
  if (!kn) {
    if (p.ank) [kn, an] = ik(hip, p.ank, L.th, L.sh, p.kb || 'front');
    else { kn = add(hip, p.th, L.th); an = add(kn, p.sh, L.sh); }
  }
  const toe = add(an, p.ft ?? 0, L.ft);
  const neck = add(sh, t, L.neck);
  const head = add(neck, t + (p.ht || 0), L.head);
  const j = { hip, shoulder: sh, elbow: el, hand: hd, knee: kn, ankle: an, toe, neck, head };
  if (p.ank2) { [j.knee2, j.ankle2] = ik(hip, p.ank2, L.th, L.sh, p.kb2 || 'down'); j.toe2 = add(j.ankle2, p.ft2 ?? 0, L.ft); }
  else if (p.th2 != null) { j.knee2 = add(hip, p.th2, L.th); j.ankle2 = add(j.knee2, p.sh2, L.sh); j.toe2 = add(j.ankle2, p.ft2 ?? 0, L.ft); }
  if (p.ua2 != null) { j.elbow2 = add(sh, p.ua2, L.ua); j.hand2 = add(j.elbow2, p.fa2, L.fa); }
  return j;
}

// 앞모습 (좌우 대칭: 오른팔 각도 a → 왼팔 180-a)
function frontJoints(p) {
  const cx = 100;
  const hipY = p.hipY ?? (G - L.th - L.sh);
  const hipC = [cx, hipY];
  const shC = [cx, hipY - L.t + (p.shrug || 0) * -1];
  const sR = [cx + 13, shC[1]], sL = [cx - 13, shC[1]];
  const hR = [cx + 8, hipY], hL = [cx - 8, hipY];
  const eR = add(sR, p.ua, L.ua), wR = add(eR, p.fa, L.fa);
  const eL = add(sL, 180 - p.ua, L.ua), wL = add(eL, 180 - p.fa, L.fa);
  const kR = add(hR, p.th, L.th), aR = add(kR, p.sh, L.sh);
  const kL = add(hL, 180 - p.th, L.th), aL = add(kL, 180 - p.sh, L.sh);
  return { hipC, shC, sR, sL, hR, hL, eR, wR, eL, wL, kR, aR, kL, aL, head: [cx, shC[1] - 13] };
}

// 위에서 본 모습: 머리(원) + 어깨선 + 두 팔. rot = 몸통 회전, ua = 오른팔 방향(어깨 기준), 팔은 곧게
function topJoints(p) {
  const c = [100, 84];
  const r = p.rot || 0;
  const sR = add(c, -r, 16), sL = add(c, 180 - r, 16);
  const hR = add(sR, p.arm - r, 34), hL = add(sL, 180 - p.arm - r, 34);
  return { c, sR, sL, hR, hL };
}

function lerp(a, b, k) {
  const o = {};
  for (const key of Object.keys(a)) {
    const x = a[key], y = b[key];
    if (Array.isArray(x)) o[key] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k];
    else if (typeof x === 'number' && typeof y === 'number') o[key] = x + (y - x) * k;
    else o[key] = x;
  }
  return o;
}

// ---------- 패턴 ----------
// a·b(·m) = 자세, trail = 궤적을 그릴 관절, load = 무게 표시, props = 기구 그림
const A0 = [104, 140]; // 서 있을 때 발목
const UP = { hip: [100, 88], t: 90 };
const P = {
  bench: { view: 'side', trail: 'hand', load: 'plate',
    a: { hip: [100, 102], t: 180, hand: [66, 94], eb: 'down', ank: [128, 140], kb: 'up' },
    b: { hip: [100, 102], t: 180, hand: [63, 62], eb: 'down', ank: [128, 140], kb: 'up' },
    props: [['bench', 36, 104, 108]] },
  incline: { view: 'side', trail: 'hand', load: 'plate',
    a: { hip: [112, 110], t: 145, hand: [86, 84], eb: 'down', ank: [136, 140], kb: 'up' },
    b: { hip: [112, 110], t: 145, hand: [92, 50], eb: 'down', ank: [136, 140], kb: 'up' },
    props: [['incline', 112, 112, 145]] },
  seatPress: { view: 'side', trail: 'hand', load: 'handle',
    a: { hip: [80, 112], t: 95, hand: [90, 76], eb: 'down', ank: [108, 140], kb: 'up' },
    b: { hip: [80, 112], t: 95, hand: [114, 76], eb: 'down', ank: [108, 140], kb: 'up' },
    props: [['seat', 80, 114, 95]] },
  ohpStand: { view: 'side', trail: 'hand', load: 'plate',
    a: { ...UP, hand: [106, 46], eb: 'down', ank: A0 },
    b: { ...UP, hand: [101, 13], eb: 'front', ank: A0 } },
  ohpSeat: { view: 'side', trail: 'hand', load: 'db',
    a: { hip: [96, 112], t: 90, hand: [100, 70], eb: 'down', ank: [124, 140], kb: 'up' },
    b: { hip: [96, 112], t: 90, hand: [97, 36], eb: 'front', ank: [124, 140], kb: 'up' },
    props: [['seat', 96, 114, 92]] },
  dips: { view: 'side', trail: 'shoulder', load: 'none',
    a: { sho: [106, 42], t: 82, hand: [108, 80], eb: 'back', th: -100, sh: -150 },
    b: { sho: [100, 66], t: 66, hand: [108, 80], eb: 'back', th: -96, sh: -150 },
    props: [['bar', 108, 82, 14]] },
  pushup: { view: 'side', trail: 'shoulder', load: 'none',
    a: { sho: [140, 102], t: 25, hand: [142, 140], eb: 'back', th: -155, sh: -155, ft: -70 },
    b: { sho: [138, 125], t: 10, hand: [142, 140], eb: 'up', th: -170, sh: -170, ft: -80 } },
  pulldown: { view: 'side', trail: 'hand', load: 'cable', cable: [100, 6],
    a: { hip: [92, 112], t: 100, hand: [94, 34], eb: 'front', ank: [120, 140], kb: 'up' },
    b: { hip: [92, 112], t: 104, hand: [94, 72], eb: 'down', ank: [120, 140], kb: 'up' },
    props: [['seat', 92, 114, 100]] },
  pullup: { view: 'side', trail: 'shoulder', load: 'none',
    a: { sho: [102, 60], t: 92, hand: [104, 22], eb: 'front', th: -94, sh: -112 },
    b: { sho: [97, 34], t: 102, hand: [104, 22], eb: 'down', th: -96, sh: -124 },
    props: [['bar', 104, 22, 26]] },
  rowSeat: { view: 'side', trail: 'hand', load: 'cable', cable: [160, 104],
    a: { hip: [70, 118], t: 80, hand: [112, 86], eb: 'down', ank: [122, 128], kb: 'up' },
    b: { hip: [70, 118], t: 94, hand: [86, 96], eb: 'back', ank: [122, 128], kb: 'up' },
    props: [['floorseat', 70, 120]] },
  rowBent: { view: 'side', trail: 'hand', load: 'plate',
    a: { hip: [80, 94], t: 26, hand: [114, 114], eb: 'back', ank: A0 },
    b: { hip: [80, 94], t: 28, hand: [100, 96], eb: 'up', ank: A0 } },
  straightPd: { view: 'side', trail: 'hand', load: 'cable', cable: [170, 30],
    a: { hip: [94, 90], t: 74, ua: 36, fa: 36, ank: A0 },
    b: { hip: [94, 90], t: 76, ua: -92, fa: -92, ank: A0 } },
  invRow: { view: 'side', trail: 'shoulder', load: 'none',
    a: { sho: [62, 118], t: 166, hand: [60, 80], eb: 'down', th: -14, sh: -14, ft: 70 },
    b: { sho: [64, 94], t: 151, hand: [60, 80], eb: 'down', th: -29, sh: -29, ft: 60 },
    props: [['bar', 60, 80, 14]] },
  hang: { view: 'side', trail: null, load: 'none', hold: true,
    a: { sho: [102, 61], t: 92, hand: [104, 22], eb: 'front', th: -94, sh: -100 },
    b: { sho: [102, 62], t: 92, hand: [104, 22], eb: 'front', th: -94, sh: -100 },
    props: [['bar', 104, 22, 26]] },
  frontRaise: { view: 'side', trail: 'hand', load: 'db',
    a: { ...UP, ua: -86, fa: -84, ank: A0 },
    b: { ...UP, ua: 2, fa: 4, ank: A0 } },
  curl: { view: 'side', trail: 'hand', load: 'db',
    a: { ...UP, ua: -94, fa: -86, ank: A0 },
    b: { ...UP, ua: -96, fa: 96, ank: A0 } },
  pushdown: { view: 'side', trail: 'hand', load: 'cable', cable: [126, 8],
    a: { hip: [100, 88], t: 84, ua: -98, fa: 40, ank: A0 },
    b: { hip: [100, 88], t: 84, ua: -98, fa: -94, ank: A0 } },
  ohExt: { view: 'side', trail: 'hand', load: 'db',
    a: { ...UP, ua: 104, fa: 232, ank: A0 },
    b: { ...UP, ua: 102, fa: 98, ank: A0 } },
  kickback: { view: 'side', trail: 'hand', load: 'db',
    a: { hip: [80, 94], t: 26, ua: 190, fa: 270, ank: A0 },
    b: { hip: [80, 94], t: 26, ua: 190, fa: 190, ank: A0 } },
  squat: { view: 'side', trail: 'shoulder', load: 'plateBack',
    a: { hip: [100, 88], t: 90, handRel: [10, 4], eb: 'down', ank: A0 },
    b: { hip: [80, 118], t: 54, handRel: [10, 4], eb: 'down', ank: A0 } },
  frontSquat: { view: 'side', trail: 'shoulder', load: 'plateFront',
    a: { hip: [102, 88], t: 90, handRel: [12, 0], eb: 'down', ank: A0 },
    b: { hip: [90, 116], t: 72, handRel: [12, 0], eb: 'down', ank: A0 } },
  legPress: { view: 'side', trail: 'ankle', load: 'none',
    a: { hip: [70, 116], t: 140, ua: -60, fa: -10, ank: [90, 96], kb: 'up', ft: 135 },
    b: { hip: [70, 116], t: 140, ua: -60, fa: -10, ank: [105, 81], kb: 'up', ft: 135 },
    props: [['incline', 70, 118, 140], ['platform', 'ankle']] },
  lunge: { view: 'side', trail: 'hip', load: 'db',
    a: { hip: [100, 90], t: 88, ua: -90, fa: -90, ank: [124, 140], kb: 'front', ank2: [72, 134], kb2: 'down', ft2: -40 },
    b: { hip: [100, 113], t: 84, ua: -90, fa: -90, ank: [124, 140], kb: 'front', ank2: [72, 134], kb2: 'down', ft2: -40 } },
  hinge: { view: 'side', trail: 'hand', load: 'plate',
    a: { hip: [100, 88], t: 90, ua: -90, fa: -90, ank: A0 },
    b: { hip: [76, 92], t: 24, ua: -88, fa: -88, ank: A0 } },
  deadlift: { view: 'side', trail: 'hand', load: 'plate',
    a: { hip: [78, 108], t: 38, ua: -88, fa: -88, ank: A0 },
    b: { hip: [100, 88], t: 90, ua: -90, fa: -90, ank: A0 } },
  hipThrust: { view: 'side', trail: 'hip', load: 'plateHip',
    a: { sho: [62, 98], hip: [92, 122], ua: -150, fa: -120, ank: [128, 140], kb: 'up' },
    b: { sho: [62, 98], hip: [98, 98], ua: -150, fa: -120, ank: [128, 140], kb: 'up' },
    props: [['bench', 30, 100, 70]] },
  legExt: { view: 'side', trail: 'ankle', load: 'pad',
    a: { hip: [86, 112], t: 100, ua: -100, fa: -60, th: 0, sh: -92 },
    b: { hip: [86, 112], t: 100, ua: -100, fa: -60, th: 0, sh: 4 },
    props: [['seat', 86, 114, 100]] },
  legCurlSeat: { view: 'side', trail: 'ankle', load: 'pad',
    a: { hip: [86, 112], t: 100, ua: -100, fa: -60, th: 0, sh: 2 },
    b: { hip: [86, 112], t: 100, ua: -100, fa: -60, th: 0, sh: -100 },
    props: [['seat', 86, 114, 100]] },
  legCurlLie: { view: 'side', trail: 'ankle', load: 'pad',
    a: { hip: [104, 102], t: 180, ua: -150, fa: 180, th: 0, sh: 0, ft: -90, ht: -50 },
    b: { hip: [104, 102], t: 180, ua: -150, fa: 180, th: 0, sh: 110, ft: 20, ht: -50 },
    props: [['bench', 40, 104, 150]] },
  calf: { view: 'side', root: 'foot', trail: 'head', load: 'none',
    a: { at: [100, 138], t: 90, ua: -92, fa: -92, th: -90, sh: -90, ft: -10 },
    b: { at: [100, 127], t: 90, ua: -92, fa: -92, th: -90, sh: -90, ft: -64 },
    props: [['step', 100, 142]] },
  crunch: { view: 'side', trail: 'shoulder', load: 'none',
    a: { hip: [104, 138], t: 180, ua: 140, fa: -20, ank: [134, 140], kb: 'up' },
    b: { hip: [104, 138], t: 140, ua: 100, fa: -40, ank: [134, 140], kb: 'up' } },
  cableCrunch: { view: 'side', trail: 'shoulder', load: 'cable', cable: [112, 6],
    a: { hip: [92, 110], t: 82, handRel: [4, -10], eb: 'front', th: -90, sh: 180, ft: 180 },
    b: { hip: [92, 110], t: 16, handRel: [2, -10], eb: 'front', th: -90, sh: 180, ft: 180 } },
  hangLegRaise: { view: 'side', trail: 'ankle', load: 'none',
    a: { sho: [100, 60], t: 92, hand: [102, 22], eb: 'front', th: -90, sh: -90 },
    b: { sho: [99, 60], t: 96, hand: [102, 22], eb: 'front', th: 4, sh: 2 },
    props: [['bar', 102, 22, 26]] },
  lyingLegRaise: { view: 'side', trail: 'ankle', load: 'none',
    a: { hip: [96, 138], t: 180, ua: -172, fa: -176, th: 4, sh: 2, ft: 90 },
    b: { hip: [96, 138], t: 180, ua: -172, fa: -176, th: 86, sh: 86, ft: 0 } },
  plank: { view: 'side', trail: null, load: 'none', hold: true,
    a: { hip: [96, 120], t: 8, ua: -90, fa: 0, th: 186, sh: 186, ft: -90 },
    b: { hip: [96, 121], t: 8, ua: -90, fa: 0, th: 186, sh: 186, ft: -90 } },
  rollout: { view: 'side', trail: 'hand', load: 'wheel',
    a: { hip: [86, 112], t: 46, hand: [116, 134], eb: 'down', th: -90, sh: 180, ft: 180 },
    b: { hip: [86, 122], t: 10, hand: [158, 134], eb: 'down', th: -50, sh: 180, ft: 180 } },
  jump: { view: 'side', trail: 'hip', load: 'none',
    a: { hip: [84, 112], t: 52, ua: -150, fa: -130, ank: A0 },
    b: { hip: [100, 66], t: 90, ua: 100, fa: 96, ank: [104, 118], ft: -50 } },
  swing: { view: 'side', trail: 'hand', load: 'kb',
    a: { hip: [78, 94], t: 30, hand: [96, 124], eb: 'down', ank: A0 },
    m: { hip: [92, 90], t: 64, hand: [130, 94], eb: 'down', ank: A0 },
    b: { hip: [100, 88], t: 90, hand: [138, 54], eb: 'down', ank: A0 } },
  slam: { view: 'side', trail: 'hand', load: 'ball',
    a: { ...UP, hand: [104, 14], eb: 'front', ank: A0 },
    b: { hip: [84, 110], t: 46, hand: [128, 130], eb: 'down', ank: A0 } },
  run: { view: 'side', trail: null, load: 'none',
    a: { hip: [100, 90], t: 84, ua: -130, fa: -40, th: -50, sh: -110, th2: -120, sh2: -170, ua2: -50, fa2: 20 },
    b: { hip: [100, 88], t: 84, ua: -50, fa: 20, th: -120, sh: -170, th2: -50, sh2: -110, ua2: -130, fa2: -40 } },
  bike: { view: 'side', trail: 'ankle', load: 'none',
    a: { hip: [84, 92], t: 64, ua: -6, fa: -30, ank: [110, 108], kb: 'up', ank2: [110, 136], kb2: 'up' },
    m: { hip: [84, 92], t: 64, ua: -6, fa: -30, ank: [124, 122], kb: 'up', ank2: [96, 122], kb2: 'up' },
    b: { hip: [84, 92], t: 64, ua: -6, fa: -30, ank: [110, 136], kb: 'up', ank2: [110, 108], kb2: 'up' },
    props: [['bike', 84, 94]] },
  carry: { view: 'side', trail: null, load: 'db',
    a: { hip: [100, 89], t: 90, ua: -92, fa: -92, th: -78, sh: -96, th2: -102, sh2: -96 },
    b: { hip: [100, 88], t: 90, ua: -92, fa: -92, th: -102, sh: -96, th2: -78, sh2: -96 } },
  // ---- 앞모습 ----
  latRaise: { view: 'front', trail: 'wR', load: 'db',
    a: { ua: -80, fa: -82, th: -90, sh: -90 },
    b: { ua: 4, fa: 8, th: -90, sh: -90 } },
  yRaise: { view: 'front', trail: 'wR', load: 'db',
    a: { ua: -80, fa: -82, th: -90, sh: -90 },
    b: { ua: 48, fa: 50, th: -90, sh: -90 } },
  shrug: { view: 'front', trail: 'sR', load: 'db',
    a: { ua: -90, fa: -90, th: -90, sh: -90, shrug: 0 },
    b: { ua: -90, fa: -90, th: -90, sh: -90, shrug: 7 } },
  uprightRow: { view: 'front', trail: 'wR', load: 'barFront',
    a: { ua: -100, fa: -82, th: -90, sh: -90 },
    b: { ua: 10, fa: -150, th: -90, sh: -90 } },
  abduction: { view: 'front', trail: 'aR', load: 'none', seated: true,
    a: { hipY: 88, ua: -100, fa: -90, th: -84, sh: -92 },
    b: { hipY: 88, ua: -100, fa: -90, th: -50, sh: -70 } },
  sideBend: { view: 'front', trail: 'wR', load: 'db', bend: true,
    a: { ua: -90, fa: -90, th: -90, sh: -90, lean: 0 },
    b: { ua: -90, fa: -90, th: -90, sh: -90, lean: 16 } },
  // ---- 위에서 본 모습 ----
  fly: { view: 'top', trail: 'hR', load: 'handle',
    a: { arm: 0, rot: 0 }, b: { arm: 80, rot: 0 } },
  rearFly: { view: 'top', trail: 'hR', load: 'handle',
    a: { arm: 80, rot: 0 }, b: { arm: 0, rot: 0 } },
  rotate: { view: 'top', trail: 'hR', load: 'ball', together: true,
    a: { arm: 90, rot: -40 }, b: { arm: 90, rot: 40 } },
};

// ---------- 종목 → 패턴 ----------
const MAP = {
  bench: 'bench db_bench smith_bench close_grip_bench decline_bench db_fly db_pullover skull_crusher',
  incline: 'incline_db incline_bb smith_incline incline_machine incline_chest_press',
  seatPress: 'chest_press iso_chest_press mb_chest_pass landmine_press',
  ohpStand: 'ohp push_press thruster',
  ohpSeat: 'db_ohp machine_ohp smith_ohp arnold_press',
  dips: 'dips bench_dip dip_machine',
  pushup: 'pushup plyo_pushup plyo_pushup_incline',
  pulldown: 'lat_pd neutral_pd machine_pd iso_pd oa_cable_pd hk_oa_pd crossbody_pd oa_machine_pd',
  pullup: 'pullup_w chinup neutral_pu assist_pu',
  hang: 'dead_hang',
  rowSeat: 'seated_row machine_row iso_row cs_row face_pull rowing',
  rowBent: 'bb_row pendlay_row db_row oa_db_row meadows tbar_row incline_db_row seal_row',
  straightPd: 'straight_pd cable_pullover machine_pullover ski_erg',
  invRow: 'inverted_row trx_row explosive_inv_row',
  frontRaise: 'front_raise',
  curl: 'bb_curl ez_curl db_curl cable_curl hammer rope_hammer crossbody_curl incline_curl preacher_curl machine_curl spider_curl concentration_curl bayesian_curl reverse_curl',
  pushdown: 'pushdown rope_pushdown oa_cable_ext machine_tri_ext',
  ohExt: 'oh_ext db_oh_ext',
  kickback: 'db_kickback',
  squat: 'squat smith_squat belt_squat v_squat hack_squat pendulum deep_squat_hold cossack jump_squat sissy',
  frontSquat: 'front_squat goblet_squat kb_goblet wall_ball',
  legPress: 'leg_press',
  lunge: 'bulgarian split_squat rev_lunge walk_lunge step_up lateral_lunge split_jump',
  hinge: 'rdl db_rdl good_morning sl_rdl back_ext rack_pull ghr',
  deadlift: 'deadlift sumo_dl trap_bar_dl power_clean kb_clean',
  hipThrust: 'hip_thrust hip_thrust_machine glute_bridge',
  legExt: 'leg_ext',
  legCurlSeat: 'seated_curl',
  legCurlLie: 'lying_curl standing_leg_curl nordic cable_kickback glute_kickback_machine',
  calf: 'calf_standing calf_seated calf_lp tib_raise',
  crunch: 'crunch sit_up decline_situp bicycle_crunch oblique_crunch v_up machine_crunch ab_crunch_machine',
  cableCrunch: 'cable_crunch',
  hangLegRaise: 'hlr hanging_knee toes_to_bar captain l_sit',
  lyingLegRaise: 'lying_leg_raise rev_crunch flutter_kick dead_bug hollow_hold',
  plank: 'plank side_plank body_saw bird_dog stir_pot mountain_climber',
  rollout: 'ab_rollout',
  jump: 'box_jump tuck_jump broad_jump sl_broad_jump lateral_bound sl_hop_stick burpee jump_rope line_hops side_shuffle',
  swing: 'kb_swing kb_snatch mb_overhead_throw',
  slam: 'mb_slam battle_rope',
  run: 'treadmill incline_walk sprint shuttle stairmaster elliptical sled_push sled_pull',
  bike: 'bike assault_bike',
  carry: 'farmer_carry suitcase_carry',
  latRaise: 'lat_raise cable_lat_raise machine_lat_raise lying_lat_raise',
  yRaise: 'cable_y_raise',
  shrug: 'bb_shrug db_shrug',
  uprightRow: 'upright_row',
  abduction: 'hip_abd cable_abd hip_add',
  sideBend: 'db_side_bend kb_windmill',
  fly: 'pec_deck cable_fly low_cable_fly',
  rearFly: 'rear_fly rev_pecdeck bent_rear_fly cable_rear_fly band_pull_apart ext_rot',
  rotate: 'russian_twist woodchop pallof landmine_rot mb_rot_throw landmine_punch',
};
const BY_ID = {};
for (const [k, ids] of Object.entries(MAP)) for (const id of ids.split(' ')) BY_ID[id] = k;

// 나만의 종목은 부위·이름으로 대충 추정
function guessPattern(ex) {
  const n = ex.name || '';
  const rules = [[/벤치|체스트 ?프레스/, 'bench'], [/인클라인/, 'incline'], [/숄더|오버헤드 ?프레스/, 'ohpSeat'], [/풀다운|랫/, 'pulldown'], [/턱걸이|풀업/, 'pullup'], [/로우/, 'rowSeat'],
    [/컬/, 'curl'], [/푸시다운|익스텐션/, 'pushdown'], [/스쿼트/, 'squat'], [/런지/, 'lunge'], [/데드|RDL/, 'hinge'], [/레터럴|사이드 ?레이즈/, 'latRaise'], [/플라이|펙덱/, 'fly'], [/크런치|싯업/, 'crunch'],
    [/레그 ?레이즈/, 'hangLegRaise'], [/플랭크/, 'plank'], [/쓰러스트|브릿지/, 'hipThrust'], [/카프/, 'calf'], [/어브덕션|어덕션/, 'abduction']];
  for (const [re, k] of rules) if (re.test(n)) return k;
  return null;
}

export function patternOf(exId) {
  const ex = getExercise(exId);
  return BY_ID[exId] || (ex.custom ? guessPattern(ex) : null);
}

// ---------- 그리기 ----------
const ink = 'var(--ink)';
const ln = (a, b, w = 5, extra = '') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke-width="${w}" ${extra}/>`;

function drawProps(pat, j) {
  let s = '';
  for (const pr of pat.props || []) {
    const [k, ...v] = pr;
    if (k === 'bench') s += `<rect x="${v[0]}" y="${v[1]}" width="${v[2] - v[0]}" height="5" rx="2" class="mo-prop"/><line x1="${v[0] + 6}" y1="${v[1] + 5}" x2="${v[0] + 6}" y2="${G}" class="mo-propl"/><line x1="${v[2] - 6}" y1="${v[1] + 5}" x2="${v[2] - 6}" y2="${G}" class="mo-propl"/>`;
    else if (k === 'incline') { const a = add([v[0], v[1]], v[2], 50); s += `<line x1="${v[0]}" y1="${v[1] + 3}" x2="${a[0]}" y2="${a[1] + 3}" class="mo-propw"/><line x1="${v[0] - 8}" y1="${v[1] + 4}" x2="${v[0] + 14}" y2="${v[1] + 4}" class="mo-propw"/><line x1="${v[0]}" y1="${v[1] + 6}" x2="${v[0]}" y2="${G}" class="mo-propl"/>`; }
    else if (k === 'seat') { const a = add([v[0] - 4, v[1]], v[2], 44); s += `<line x1="${v[0] - 12}" y1="${v[1] + 2}" x2="${v[0] + 20}" y2="${v[1] + 2}" class="mo-propw"/><line x1="${v[0] - 6}" y1="${v[1] + 2}" x2="${a[0] - 6}" y2="${a[1]}" class="mo-propw"/><line x1="${v[0] + 4}" y1="${v[1] + 4}" x2="${v[0] + 4}" y2="${G}" class="mo-propl"/>`; }
    else if (k === 'floorseat') s += `<rect x="${v[0] - 14}" y="${v[1]}" width="30" height="${G - v[1]}" rx="2" class="mo-prop"/><line x1="150" y1="${G}" x2="150" y2="${v[1] - 6}" class="mo-propw"/>`;
    else if (k === 'bar') s += `<line x1="${v[0] - v[2]}" y1="${v[1]}" x2="${v[0] + v[2]}" y2="${v[1]}" class="mo-propw"/>`;
    else if (k === 'step') s += `<rect x="${v[0] - 16}" y="${v[1] - 2}" width="34" height="4" class="mo-prop"/>`;
    else if (k === 'bike') s += `<circle cx="${v[0] + 22}" cy="${v[1] + 30}" r="14" class="mo-propl" fill="none"/><line x1="${v[0] - 8}" y1="${v[1] + 2}" x2="${v[0] + 10}" y2="${v[1] + 2}" class="mo-propw"/><line x1="${v[0] + 2}" y1="${v[1] + 2}" x2="${v[0] + 18}" y2="${G}" class="mo-propl"/><line x1="${v[0] + 40}" y1="${v[1] - 20}" x2="${v[0] + 40}" y2="${G}" class="mo-propl"/>`;
    else if (k === 'platform') { const p = j[v[0]]; if (p) { const a = add(p, 135, 16), b = add(p, -45, 14); s += `<line x1="${a[0] + 3}" y1="${a[1] + 3}" x2="${b[0] + 3}" y2="${b[1] + 3}" class="mo-propw"/>`; } }
    else if (k === 'plateAt') { const p = j[v[0]]; if (p) s += `<line x1="${p[0] - 8}" y1="${p[1] + 14}" x2="${p[0] + 10}" y2="${p[1] - 12}" class="mo-propw"/>`; }
  }
  return s;
}

function drawLoad(pat, j) {
  const h = j.hand || j.wR;
  switch (pat.load) {
    case 'plate': return `<circle cx="${h[0]}" cy="${h[1]}" r="9" class="mo-load"/>`;
    case 'plateBack': return `<circle cx="${j.shoulder[0] - 4}" cy="${j.shoulder[1]}" r="9" class="mo-load"/>`;
    case 'plateFront': return `<circle cx="${j.shoulder[0] + 6}" cy="${j.shoulder[1] - 1}" r="8" class="mo-load"/>`;
    case 'plateHip': return `<circle cx="${j.hip[0]}" cy="${j.hip[1] - 8}" r="9" class="mo-load"/>`;
    case 'db': return `<rect x="${h[0] - 6}" y="${h[1] - 3}" width="12" height="6" rx="2" class="mo-load"/>${j.wL ? `<rect x="${j.wL[0] - 6}" y="${j.wL[1] - 3}" width="12" height="6" rx="2" class="mo-load"/>` : ''}`;
    case 'kb': return `<circle cx="${h[0]}" cy="${h[1] + 5}" r="6" class="mo-load"/>`;
    case 'ball': return `<circle cx="${h[0]}" cy="${h[1]}" r="7" class="mo-load"/>`;
    case 'wheel': return `<circle cx="${h[0]}" cy="${h[1] + 3}" r="6" class="mo-load"/>`;
    case 'handle': return `<circle cx="${h[0]}" cy="${h[1]}" r="3.5" class="mo-load"/>`;
    case 'pad': return `<circle cx="${j.ankle[0]}" cy="${j.ankle[1]}" r="5" class="mo-load"/>`;
    case 'barFront': return `<line x1="${j.wL[0] - 6}" y1="${j.wL[1]}" x2="${j.wR[0] + 6}" y2="${j.wR[1]}" stroke-width="4" class="mo-loadl"/>`;
    case 'cable': return `<line x1="${pat.cable[0]}" y1="${pat.cable[1]}" x2="${h[0]}" y2="${h[1]}" class="mo-cable"/><circle cx="${pat.cable[0]}" cy="${pat.cable[1]}" r="4" class="mo-prop"/><circle cx="${h[0]}" cy="${h[1]}" r="3.5" class="mo-load"/>`;
    default: return '';
  }
}

function drawFigure(pat, p) {
  if (pat.view === 'front') {
    const j = frontJoints(p);
    const lean = p.lean || 0;
    let s = `<g transform="rotate(${-lean} 100 ${j.hipC[1]})">`;
    s += ln(j.sL, j.sR, 5) + ln(j.shC, j.hipC, 6) + ln(j.hL, j.hR, 5);
    s += ln(j.sR, j.eR) + ln(j.eR, j.wR) + ln(j.sL, j.eL) + ln(j.eL, j.wL);
    s += `<circle cx="${j.head[0]}" cy="${j.head[1]}" r="8" class="mo-head"/>`;
    s += drawLoad(pat, j) + '</g>';
    s += ln(j.hR, j.kR) + ln(j.kR, j.aR) + ln(j.hL, j.kL) + ln(j.kL, j.aL);
    if (pat.seated) s += `<line x1="76" y1="${j.hipC[1] + 4}" x2="124" y2="${j.hipC[1] + 4}" class="mo-propw"/>`;
    return { svg: s, j };
  }
  if (pat.view === 'top') {
    const j = topJoints(p);
    let s = ln(j.sL, j.sR, 6) + ln(j.sR, j.hR) + ln(j.sL, j.hL);
    s += `<circle cx="${j.c[0]}" cy="${j.c[1]}" r="9" class="mo-head"/>`;
    s += `<text x="100" y="146" text-anchor="middle" class="mo-cap">위에서 본 모습</text>`;
    s += drawLoad(pat, { hand: j.hR, wR: j.hR, wL: j.hL });
    if (pat.load === 'handle') s += `<circle cx="${j.hL[0]}" cy="${j.hL[1]}" r="3.5" class="mo-load"/>`;
    return { svg: s, j: { hR: j.hR } };
  }
  const j = sideJoints(p);
  let s = '';
  if (j.knee2) s += `<g class="mo-far">${ln(j.hip, j.knee2)}${ln(j.knee2, j.ankle2)}${ln(j.ankle2, j.toe2, 4)}</g>`;
  if (j.elbow2) s += `<g class="mo-far">${ln(j.shoulder, j.elbow2)}${ln(j.elbow2, j.hand2)}</g>`;
  s += ln(j.hip, j.knee) + ln(j.knee, j.ankle) + ln(j.ankle, j.toe, 4);
  s += ln(j.hip, j.shoulder, 6) + ln(j.shoulder, j.neck, 5);
  s += `<circle cx="${j.head[0].toFixed(1)}" cy="${j.head[1].toFixed(1)}" r="${L.head}" class="mo-head"/>`;
  s += ln(j.shoulder, j.elbow) + ln(j.elbow, j.hand);
  s += drawLoad(pat, j);
  return { svg: s, j };
}

function poseAt(pat, k) {
  let p;
  if (pat.m) p = k < 0.5 ? lerp(pat.a, pat.m, k * 2) : lerp(pat.m, pat.b, (k - 0.5) * 2);
  else p = lerp(pat.a, pat.b, k);
  p.root = pat.root;
  return p;
}

function jointsAt(pat, k) {
  const p = poseAt(pat, k);
  if (pat.view === 'front') return frontJoints(p);
  if (pat.view === 'top') { const t = topJoints(p); return { hR: t.hR }; }
  return sideJoints(p);
}

// 궤적: A→B 사이를 샘플링한 점선 + 양끝 점
function trailPath(pat) {
  if (!pat.trail) return '';
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const j = jointsAt(pat, i / 24);
    let q = j[pat.trail];
    if (!q) return '';
    if (pat.view === 'front' && pat.bend) { // 옆으로 기울이기: 회전 반영
      const k = i / 24, lean = rad((pat.a.lean || 0) + ((pat.b.lean || 0) - (pat.a.lean || 0)) * k);
      const cy = j.hipC[1], dx = q[0] - 100, dy = q[1] - cy;
      q = [100 + dx * Math.cos(lean) + dy * Math.sin(lean), cy - dx * Math.sin(lean) + dy * Math.cos(lean)];
    }
    pts.push(q);
  }
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
  const a = pts[0], b = pts[pts.length - 1];
  return `<path d="${d}" class="mo-trail"/><circle cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="3" class="mo-dot"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="3" class="mo-dot"/>`;
}

export function frameSVG(exId, k) {
  const key = patternOf(exId);
  const pat = key && P[key];
  if (!pat) return '';
  const p = poseAt(pat, k);
  const fig = drawFigure(pat, p);
  return `${pat.view === 'top' ? '' : `<line x1="8" y1="${G}" x2="192" y2="${G}" class="mo-ground"/>`}${drawProps(pat, fig.j)}${trailPath(pat)}<g class="mo-body">${fig.svg}</g>`;
}

export function motionHTML(exId) {
  const key = patternOf(exId);
  if (!key || !P[key]) return '';
  return `<figure class="motion" data-motion="${exId}"><svg viewBox="0 0 200 150" role="img" aria-label="동작 그림">${frameSVG(exId, 0)}</svg><figcaption>${P[key].hold ? '자세를 그대로 버텨요' : '점선 = 움직이는 길'}</figcaption></figure>`;
}

// 열려 있는 동작 그림 하나만 움직임 (모달이 닫히면 멈춤)
let raf = 0;
export function startMotion() {
  cancelAnimationFrame(raf);
  const fig = document.querySelector('#modal .motion[data-motion]');
  if (!fig) return;
  const exId = fig.dataset.motion;
  const svg = fig.querySelector('svg');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  const tick = (now) => {
    if (!document.body.contains(fig)) return;
    const ph = ((now - t0) / 2600) % 1; // 2.6초에 한 번 왕복
    const k = reduce ? 0.5 : (1 - Math.cos(ph * Math.PI * 2)) / 2;
    svg.innerHTML = frameSVG(exId, k);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

export const PATTERNS = P;
