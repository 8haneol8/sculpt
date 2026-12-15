// 가벼운 SVG 선 그래프 (외부 라이브러리 없이)
import { esc, fmtKg } from './common.js';

export function lineChart(points, { series = [], height = 200 } = {}) {
  // points: [{label, values: {key: number}}], series: [{key, name, color}]
  if (!points.length) return '<div class="empty">아직 그래프를 그릴 기록이 없어요.</div>';
  const W = 340, H = height, padL = 38, padR = 12, padT = 14, padB = 28;
  const ok = (v) => typeof v === 'number' && Number.isFinite(v) && v !== 0;
  const all = points.flatMap((p) => series.map((s) => p.values[s.key]).filter(ok));
  if (!all.length) return '<div class="empty">아직 그래프를 그릴 기록이 없어요.</div>';
  let min = Math.min(...all), max = Math.max(...all);
  if (min === max) { min -= 5; max += 5; }
  const pad = (max - min) * 0.12;
  min = min >= 0 ? Math.max(0, min - pad) : min - pad; max += pad;
  const x = (i) => padL + (points.length === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (points.length - 1));
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);

  const ticks = 4;
  let grid = '';
  for (let k = 0; k <= ticks; k++) {
    const v = min + ((max - min) * k) / ticks;
    const yy = y(v);
    grid += `<line x1="${padL}" x2="${W - padR}" y1="${yy}" y2="${yy}" class="grid"/>`;
    grid += `<text x="${padL - 6}" y="${yy + 4}" class="axis" text-anchor="end">${esc(fmtKg(Math.round(v)))}</text>`;
  }
  const step = Math.max(1, Math.ceil(points.length / 5));
  let labels = '';
  points.forEach((p, i) => {
    if (i % step === 0 || i === points.length - 1) {
      labels += `<text x="${x(i)}" y="${H - 8}" class="axis" text-anchor="middle">${esc(p.label)}</text>`;
    }
  });
  let lines = '';
  for (const s of series) {
    const pts = points.map((p, i) => [i, p.values[s.key]]).filter(([, v]) => ok(v));
    if (!pts.length) continue;
    const d = pts.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    lines += `<path d="${d}" fill="none" style="stroke:${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    lines += pts.map(([i, v]) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" class="dot" style="stroke:${s.color}" stroke-width="2"/>`).join('');
  }
  const legend = series.map((s) => `<span class="legend-item"><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="성장 그래프">${grid}${labels}${lines}</svg><div class="legend">${legend}</div></div>`;
}
