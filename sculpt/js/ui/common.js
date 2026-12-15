// 화면 공용 도구
import { DAY_PALETTE } from '../config/routine.js';

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function fmtKg(w) {
  if (w === null || w === undefined || w === '' || Number.isNaN(Number(w))) return '';
  const n = Number(w);
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

export function fmtDate(ts, withTime = false) {
  if (!ts) return '';
  const d = new Date(ts);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const base = `${d.getMonth() + 1}/${d.getDate()}(${days[d.getDay()]})`;
  if (!withTime) return base;
  return `${base} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtTime(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function dayColor(key) {
  if (key === 'PWR') return { head: '#dff3ff', deep: '#1677b8', headD: '#16303f', deepD: '#6cc4ff' };
  if (key === 'FREE') return { head: '#fff1c9', deep: '#c08a12', headD: '#3d321c', deepD: '#f2c066' };
  const i = Math.max(0, String(key || 'A').charCodeAt(0) - 65);
  return DAY_PALETTE[i % DAY_PALETTE.length];
}

// 배포한 앱(내 도메인·홈 화면 앱)인지, claude.ai 안에서 열린 건지
export const STANDALONE = typeof location !== 'undefined' && !/(^|\.)(claudeusercontent\.com|claude\.ai|claude\.site)$/.test(location.hostname);
export const FREE_KEY = 'FREE'; // 자유 운동(빈 루틴) 세션
export const PWR_KEY = 'PWR'; // 파워·운동능력 블록 (주차 순서와 별개)

export function dayBadge(key, size = 'md') {
  const label = key === FREE_KEY ? '✦' : key === PWR_KEY ? '⚡' : key;
  return `<span class="day-badge ${size}" style="${dayStyle(key)}">${esc(label)}</span>`;
}

export function dayStyle(key) {
  const c = dayColor(key);
  return `--head-l:${c.head};--deep-l:${c.deep};--head-d:${c.headD};--deep-d:${c.deepD}`;
}

// 맨몸 종목: +5 / −15(어시스트) / 맨몸
export function fmtW(w, bw = false) {
  if (!bw) return fmtKg(w);
  const n = Number(w) || 0;
  if (n > 0) return '+' + fmtKg(n);
  if (n < 0) return '−' + fmtKg(-n);
  return '맨몸';
}

export function setsLabel(sets, bw = false) {
  return sets.map((s) => `${fmtW(s.w, bw)}×${s.r}`).join(' · ');
}
