// 성장 화면: 주간 부위별 세트 · 종목별 그래프 · 최고 기록
import { MUSCLE_GROUPS } from '../config/routine.js';
import { getExercise } from '../logic/catalog.js';
import { weeklyVolume, loggedExercises, exerciseHistory, bestOf, isGymSpecific, overloadOf } from '../logic/stats.js';
import { lineChart } from './chart.js';
import { routineWeekly, trainingStats, MESO_WEEKS, startOfDay } from '../logic/recommend.js';
import { esc, fmtKg, fmtW, fmtDate, setsLabel } from './common.js';

export function render(ctx) {
  const { state, ui } = ctx;
  const vol = weeklyVolume(state.sessions);
  const rw = routineWeekly(ctx.routine());
  const bars = Object.entries(MUSCLE_GROUPS).map(([k, g0]) => {
    const n = vol[k] || 0;
    const g = { ...g0, target: g0.target === null ? null : (rw[k] || g0.target) };
    if (!g.target) {
      if (!n) return '';
      return `<div class="vol-row"><span class="vol-label">${esc(g.label)}</span><div class="vol-bar free"><i style="width:${Math.min(100, n * 5)}%"></i></div><span class="vol-num">${n}</span></div>`;
    }
    const pct = Math.min(100, Math.round((n / g.target) * 100));
    return `<div class="vol-row">
      <span class="vol-label">${esc(g.label)}</span>
      <div class="vol-bar ${n >= g.target ? 'full' : ''}"><i style="width:${pct}%"></i></div>
      <span class="vol-num">${n}<small>/${g.target}</small></span>
    </div>`;
  }).join('');

  const exList = loggedExercises(state.sessions);
  let exSection;
  if (!exList.length) {
    exSection = '<section class="card"><div class="empty">운동을 기록하면 종목별 성장 그래프가 여기에 나와요.</div></section>';
  } else {
    const exId = exList.includes(ui.progressEx) ? ui.progressEx : exList[0];
    const ex = getExercise(exId);
    const gymSpecific = isGymSpecific(exId);
    const gyms = ctx.gymList();
    const allGyms = gymSpecific && ui.progressGym === 'all';
    const gymId = gymSpecific && !allGyms ? (ui.progressGym && gyms.some((g) => g.id === ui.progressGym) ? ui.progressGym : ctx.currentGymId()) : null;
    const hist = exerciseHistory(state.sessions, exId, { gymId });
    const best = bestOf(hist);
    const r1 = (v) => Math.round(v * 10) / 10;
    const ovs = hist.map((h, i) => { const b = hist.slice(0, i).filter((x) => !gymSpecific || x.gymId === h.gymId); return overloadOf(exId, h, b[b.length - 1]); });
    const grown = ovs.filter(Boolean).length;
    const metric = ui.progressMetric === 'vol' ? 'vol' : 'str';
    const points = hist.slice(-20).map((h) => ({
      label: fmtDate(h.date).replace(/\(.\)/, ''),
      values: metric === 'vol' ? { vol: Math.round(h.volume) } : { e1rm: r1(h.bestE1rm), avg: r1(h.avgE1rm), top: h.topWeight },
    }));
    const series = metric === 'vol'
      ? [{ key: 'vol', name: '총 볼륨 (무게×횟수)', color: 'var(--accent)' }]
      : [{ key: 'e1rm', name: '최고 1RM', color: 'var(--accent)' }, { key: 'avg', name: '세트 평균 1RM', color: 'var(--cool)' }, { key: 'top', name: '최고 무게', color: 'var(--ink2)' }];
    const bw = ex.equip === 'bodyweight';
    const options = exList.map((id) => `<option value="${esc(id)}" ${id === exId ? 'selected' : ''}>${getExercise(id).fixed ? '★ ' : ''}${esc(getExercise(id).name)}</option>`).join('');
    const gymSel = gymSpecific ? `<select class="select" data-select="progress-gym"><option value="all" ${allGyms ? 'selected' : ''}>모든 헬스장 (섞어서 보기)</option>${gyms.map((g) => `<option value="${esc(g.id)}" ${g.id === gymId ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>` : '';
    const recent = hist.map((h, i) => ({ h, ov: ovs[i] })).slice(-6).reverse().map(({ h, ov }) => `
      <div class="rec-row"><span>${esc(fmtDate(h.date))}${allGyms ? ` · ${esc(ctx.gymName(h.gymId))}` : ''}${h.detail ? ` <i class="detail-chip static">${esc(h.detail)}</i>` : ''}</span><small>${esc(setsLabel(h.sets, bw))}</small></div>
      ${ov ? `<div class="ov-line rec">▲ ${esc(ov.text)}</div>` : ''}`).join('');
    exSection = `
      <section class="card">
        <div class="card-title">종목별 성장</div>
        <select class="select" data-select="progress-ex">${options}</select>
        ${gymSel}
        ${gymSpecific ? `<p class="hint left">머신·케이블은 헬스장마다 무게 감이 달라서 기본은 한 곳씩 보여줘요.${allGyms ? ' 지금은 모든 헬스장 기록을 섞어서 보여줘요.' : ''}</p>` : ''}
        <div class="stat-grid">
          <div><b>${hist.length ? fmtW(best.weight, bw) : '-'}${hist.length && !(bw && !best.weight) ? '<small>kg</small>' : ''}</b><span>${bw ? '최고 추가 중량' : '최고 무게'}</span></div>
          <div><b>${best.e1rm > 0 ? fmtKg(Math.round(best.e1rm * 10) / 10) + '<small>kg</small>' : '-'}</b><span>추정 1RM</span></div>
          <div><b>${hist.length > 1 ? grown : '-'}<small>${hist.length > 1 ? `/${hist.length - 1}` : ''}</small></b><span>지난번보다 성장</span></div>
        </div>
        <div class="chips small"><button class="chip ${metric === 'str' ? 'on' : ''}" data-action="pg-metric" data-m="str">근력 (1RM)</button><button class="chip ${metric === 'vol' ? 'on' : ''}" data-action="pg-metric" data-m="vol">볼륨</button></div>
        ${hist.length ? lineChart(points, { series }) : '<div class="empty">이 헬스장에서는 아직 기록이 없어요.</div>'}
        <p class="hint left">${metric === 'vol' ? '볼륨은 모든 세트의 무게×횟수 합이에요. 세트 수를 바꾼 날은 같이 바뀌니 참고용으로 보세요.' : '최고 1RM은 가장 잘한 세트 하나만 봐요. 세트 평균 1RM은 모든 세트의 평균이라, 마지막 세트에 1~2회만 더해도 올라가요.'} ▲는 무게나 같은 무게의 총 횟수가 지난번보다 늘어난 날이에요.</p>
        ${recent ? `<div class="row-label">최근 기록</div>${recent}<button class="btn soft" data-action="exlog-open" data-ex="${esc(exId)}" data-gym="${esc(gymId || '')}">세트별 전체 기록 보기</button>` : ''}
      </section>`;
  }

  return `
    ${statsCard(ctx)}
    <section class="card">
      <div class="card-title">최근 7일 부위별 세트</div>
      ${bars}
      <p class="hint left">목표는 지금 루틴 한 바퀴의 세트 수예요. 채우면 막대에 강조색이 들어와요.</p>
    </section>
    ${exSection}`;
}

const md = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };

function statsCard(ctx) {
  const st = trainingStats({ sessions: ctx.state.sessions, routine: ctx.routine(), settings: ctx.state.settings });
  if (!st.sessions) return '';
  const deloadEnd = st.deloadAt + 7 * 86400000 - 1;
  const today = startOfDay(Date.now());
  let deloadLine;
  if (st.deloadActive) {
    deloadLine = `<b>디로딩 주 진행 중</b> · 세트는 자동으로 절반이에요. 1주 뒤 끝내면 새 쌓는 기간이 시작돼요.`;
  } else if (today >= st.deloadAt) {
    deloadLine = `<b>디로딩할 때예요</b> · 쌓는 기간 ${st.mesoWeek}주차. 이번 주는 세트를 절반으로 줄여 회복하세요.`;
  } else {
    deloadLine = `쌓는 기간 <b>${st.mesoWeek}/${MESO_WEEKS}주차</b> · 디로딩 권장 ${md(st.deloadAt)}~${md(deloadEnd)}`;
  }
  return `
    <section class="card">
      <div class="card-title">훈련 요약</div>
      <div class="stat-grid">
        <div><b>${st.spanDays}<small>일</small></b><span>${md(st.first)}부터</span></div>
        <div><b>${st.workoutDays}<small>일</small></b><span>운동한 날</span></div>
        <div><b>${st.rotations}<small>바퀴</small></b><span>${st.rotationBlocks ? `+${st.rotationBlocks}블록` : '루틴 순환'}</span></div>
        <div><b>${st.totalSets}</b><span>총 세트</span></div>
        <div><b>${st.avgMin ?? '-'}<small>${st.avgMin ? '분' : ''}</small></b><span>평균 운동 시간</span></div>
        <div><b>${st.freeDone}</b><span>자유·AI 운동</span></div>
      </div>
      <p class="hint left" style="margin-top:4px">${deloadLine}</p>
      ${st.avgMin && st.avgMin > 65 ? '<p class="hint left tiny">평균 운동 시간이 1시간을 넘어요. 블록당 세트를 줄이거나 슈퍼세트를 늘려보세요.</p>' : ''}
      <button class="btn soft small" data-action="${st.deloadActive ? 'deload-end' : 'deload-start'}">${st.deloadActive ? '디로딩 끝내기 · 새 기간 시작' : '디로딩 주 시작'}</button>
    </section>`;
}

export function onChange(el, ctx) {
  if (el.dataset.select === 'progress-ex') { ctx.ui.progressEx = el.value; ctx.rerender(); }
  if (el.dataset.select === 'progress-gym') { ctx.ui.progressGym = el.value; ctx.rerender(); }
}

export const actions = {
  'pg-metric'(el, ctx) { ctx.ui.progressMetric = el.dataset.m; ctx.rerender(); },
  'deload-start'(el, ctx) {
    ctx.store.saveSettings({ deload: { active: true, startedAt: Date.now() } });
    ctx.toast('디로딩 주를 시작했어요 · 새로 시작하는 운동은 세트가 절반이에요');
  },
  'deload-end'(el, ctx) {
    const d = ctx.state.settings.deload || {};
    ctx.store.saveSettings({ deload: { ...d, active: false, endedAt: Date.now() }, mesoStart: Date.now() });
    ctx.toast('새 쌓는 기간을 시작해요');
  },
};
