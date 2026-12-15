// 원판 계산기 · 준비 운동 세트
const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];

export function platesPerSide(total, bar = 20, minPlate = 2.5) {
  const plates = ALL_PLATES.filter((p) => p >= minPlate);
  let side = (Number(total) - bar) / 2;
  if (!(side > 0)) return { perSide: [], remainder: 0, valid: Number(total) >= bar };
  const out = [];
  for (const p of plates) {
    while (side >= p - 1e-9) {
      out.push(p);
      side -= p;
    }
  }
  return { perSide: out, remainder: Math.round(side * 2 * 100) / 100, valid: true };
}

export function roundToLoadable(w, bar = 20, minPlate = 2.5) {
  const step = minPlate * 2;
  if (w <= bar) return bar;
  return bar + Math.round((w - bar) / step) * step;
}

// 작업 무게 기준 준비 운동: 빈 봉 → 40% → 60% → 80%
export function warmups(work, bar = 20, minPlate = 2.5) {
  const w = Number(work) || 0;
  if (w <= bar) return [];
  const plan = [
    { w: bar, r: 10 },
    { w: roundToLoadable(w * 0.4, bar, minPlate), r: 5 },
    { w: roundToLoadable(w * 0.6, bar, minPlate), r: 3 },
    { w: roundToLoadable(w * 0.8, bar, minPlate), r: 2 },
  ];
  const seen = new Set();
  return plan.filter((s) => {
    if (s.w >= w || seen.has(s.w)) return false;
    seen.add(s.w);
    return true;
  });
}
