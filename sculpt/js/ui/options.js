// 설정 화면: 헬스장 · 휴식 시간 · 알림 · 원판 · 내보내기
import { SOUND_PRESETS, SHORTCUT_LINKS } from '../config/routine.js';
import { getExercise } from '../logic/catalog.js';
import { doneSets } from '../logic/stats.js';
import * as Push from './push.js';
import * as Ntfy from './ntfy.js';
import { STANDALONE, esc, fmtKg, fmtDate } from './common.js';
import { playTestChime, playTestPreAlert, unlockAudio, runRestShortcut, testRestTrack, stopRestTrack, setMixMode } from './timer.js';

export function render(ctx) {
  const s = ctx.state.settings;
  const gyms = ctx.gymList();
  const modeText = {
    cloud: '계정에 저장 중 · 아이폰·PC 어디서든 같은 기록',
    local: STANDALONE ? '이 폰에 저장 중 · 폰을 바꾸거나 앱을 지우기 전에 전체 백업 파일을 만들어 두세요' : '이 기기에만 임시 저장 중 · claude.ai에 로그인한 상태로 열면 계정에 저장돼요',
    loading: '저장소 연결 중…',
  }[ctx.state.mode];

  const gymRows = gyms.map((g) => `
    <div class="gym-row">
      <span>${esc(g.name)}${g.id === ctx.currentGymId() ? ' <em class="muted">· 현재</em>' : ''}<small>${Object.keys(g.notes || {}).length}개 머신 메모</small></span>
      <button class="mini" data-action="gym-rename" data-id="${esc(g.id)}">이름</button>
      ${gyms.length > 1 && !g.virtual ? `<button class="mini ghost" data-action="gym-delete" data-id="${esc(g.id)}">삭제</button>` : ''}
    </div>`).join('');

  const restInput = (key, label) => `
    <label class="rest-row"><span>${label}</span>
      <span class="rest-ctl"><input inputmode="numeric" data-rest="${key}" value="${s.rest[key]}"><em>초</em></span>
    </label>`;

  return `
    <section class="card">
      <div class="card-title">화면</div>
      <div class="seg">${[['auto', '폰 설정 따라'], ['light', '라이트'], ['dark', '다크']].map(([k, v]) => `<button class="${(s.theme || 'auto') === k ? 'on' : ''}" data-action="theme" data-v="${k}">${v}</button>`).join('')}</div>
    </section>

    <section class="card">
      <div class="card-title">내 정보</div>
      <label class="rest-row"><span>체중</span><span class="rest-ctl"><input inputmode="decimal" data-num="bodyweight" value="${s.bodyweight ? fmtKg(s.bodyweight) : ''}" placeholder="-"><em>kg</em></span></label>
      <p class="hint left">턱걸이·딥스 같은 맨몸 종목의 1RM과 최고 기록을 '체중 + 추가 중량(어시스트면 −)'으로 계산해요. 비워두면 추가 중량만 비교해요.</p>
    </section>

    <section class="card">
      <div class="card-title">헬스장</div>
      ${gymRows}
      <button class="btn soft" data-action="gym-add">+ 헬스장 추가</button>
    </section>

    <section class="card">
      <div class="card-title">세트 기록</div>
      <label class="toggle"><span>목표 횟수에 맞춰 다음 세트 무게 자동 조절</span><input type="checkbox" data-toggle="autoAdjust" ${s.autoAdjust !== false ? 'checked' : ''}><i></i></label>
      <p class="hint left">목표 범위보다 적게 하면 다음 세트를 한 단계 내리고, 많이 하면 한 단계 올려요(3회 이상 벗어나면 두 단계). 직접 입력한 무게는 바꾸지 않아요.</p>
    </section>

    <section class="card">
      <div class="card-title">휴식 시간</div>
      ${restInput('main', '★ 고정 종목')}
      ${restInput('normal', '일반 복합 운동')}
      ${restInput('iso', '고립 운동')}
      ${restInput('superset', '슈퍼세트 사이')}
    </section>

    <section class="card">
      <div class="card-title">휴식 끝 알림</div>
      <label class="toggle"><span>소리</span><input type="checkbox" data-toggle="sound" ${s.sound ? 'checked' : ''}><i></i></label>
      ${s.sound ? `<div class="row-label" style="margin-top:8px">듣던 음악은</div>
      <div class="seg">
        <button class="${s.soundMix !== 'solo' ? 'on' : ''}" data-action="sound-mix" data-v="mix">같이 듣기</button>
        <button class="${s.soundMix === 'solo' ? 'on' : ''}" data-action="sound-mix" data-v="solo">멈추고 울리기</button>
      </div>
      <p class="hint left">${s.soundMix === 'solo' ? '음악을 멈추고 울려요. 무음 스위치를 켜도 들려요.' : '음악은 그대로 두고 알림음만 겹쳐서 울려요. 아이폰 무음 스위치를 켜면 알림음이 안 들려요.'}</p>` : ''}
      <label class="toggle"><span>화면 깜빡임</span><input type="checkbox" data-toggle="flash" ${s.flash ? 'checked' : ''}><i></i></label>
      <div class="row-label" style="margin-top:8px">끝날 때 소리</div>
      <div class="sound-list">${Object.entries(SOUND_PRESETS).map(([k, v]) => `
        <div class="sound-row ${s.soundPreset === k ? 'on' : ''}">
          <button class="sound-pick" data-action="sound-preset" data-v="${k}"><i></i>${esc(v)}</button>
          <button class="mini" data-action="sound-play" data-v="${k}">▶ 듣기</button>
        </div>`).join('')}</div>
      <div class="row-label" style="margin-top:12px">미리 알림 (끝나기 전 짧은 예고음)</div>
      <div class="seg">${[0, 5, 10, 15, 30].map((n) => `<button class="${Number(s.preAlert) === n ? 'on' : ''}" data-action="pre-alert" data-v="${n}">${n ? n + '초 전' : '끄기'}</button>`).join('')}</div>
      <button class="btn soft" data-action="pre-play">▶ 예고음 듣기</button>
      <button class="btn soft" data-action="test-alarm">전체 알림 미리 보기</button>
      <p class="hint left">아이폰은 화면이 켜져 있고 이 페이지가 열려 있을 때만 알림이 울려요. 무음 모드에서는 소리가 안 날 수 있어요.</p>
    </section>

    <section class="card">
      <div class="card-title">화면이 꺼져 있을 때 알림</div>
      <p class="hint left">앱 안의 소리는 화면이 켜져 있을 때만 울려요. 잠금 화면이나 다른 앱을 쓸 때도 알고 싶다면 아래 방법을 켜세요.</p>

      <label class="toggle"><span>아이폰 단축어로 알림</span><input type="checkbox" data-toggle="iosTimer" ${s.iosTimer ? 'checked' : ''}><i></i></label>
      <p class="hint left">세트를 체크하면 단축어를 실행해서 휴식 끝을 알려줘요. 단축어는 한 번만 추가하면 돼요.</p>
      ${s.iosTimer ? `
        <div class="seg">
          <button class="${s.iosMode !== 'notify' ? 'on' : ''}" data-action="ios-mode" data-v="timer">시계 타이머</button>
          <button class="${s.iosMode === 'notify' ? 'on' : ''}" data-action="ios-mode" data-v="notify">알림 2번 (실험)</button>
        </div>
        <p class="hint left">${s.iosMode === 'notify'
          ? `${Number(s.preAlert) ? `끝나기 ${Number(s.preAlert)}초 전과 ` : ''}끝날 때 알림이 한 번씩 와요. 끌 필요가 없고, 듣던 음악도 안 멈춰요. 단축어가 뒤에서 끝까지 기다려주는지 테스트로 확인해주세요.`
          : '시계 앱 타이머가 휴식 시간만큼 켜지고, 앱 타이머는 소리 없이 남은 시간만 보여줘요. 아래 바의 −15·+30·건너뛰기를 누르면 아이폰 타이머도 다시 맞춰요. 단축어를 실행할 때마다 단축어 앱이 잠깐 열리는 건 아이폰 제한이라 피할 수 없어요. 왼쪽 위 ◀를 누르면 바로 돌아와요.'}</p>
        ${(() => {
          const mode = s.iosMode === 'notify' ? 'notify' : 'timer'; // 뒷면 탭도 시계 타이머 단축어 이름을 씀
          const nameKey = mode === 'notify' ? 'iosNotifyName' : 'iosTimerName';
          const linkKey = mode === 'notify' ? 'shortcutLinkNotify' : 'shortcutLinkTimer';
          const link = s[linkKey] || SHORTCUT_LINKS[mode];
          return `
            <label class="rest-row"><span>단축어 이름</span><span class="rest-ctl wide"><input data-text="${nameKey}" value="${esc(s[nameKey] || (mode === 'notify' ? '휴식알림' : '휴식타이머'))}" maxlength="30"></span></label>
            ${link ? `<a class="btn primary link-btn" href="${esc(link)}" target="_blank" rel="noopener">단축어 바로 추가하기</a>` : ''}
            <div class="two-btn">
              <button class="btn soft" data-action="ios-guide">${link ? '직접 만드는 법' : '단축어 만드는 법'}</button>
              <button class="btn soft" data-action="ios-test">10초 테스트</button>
            </div>
            <details class="adv"><summary>단축어 iCloud 링크 넣기 (배포용)</summary>
              <p class="hint left">단축어 앱에서 만든 단축어를 길게 눌러 공유 → iCloud 링크 복사 후 붙여넣으면, 이 앱에 '바로 추가' 버튼이 생겨요.</p>
              <input class="text-input" data-text-any="${linkKey}" value="${esc(s[linkKey] || '')}" placeholder="https://www.icloud.com/shortcuts/...">
            </details>`;
        })()}` : ''}

      <div class="row-label" style="margin-top:14px">잠금 화면 알림 (ntfy 앱)</div>
      ${(() => {
        const n = Ntfy.settingsOf(s);
        if (!n.on) return `<p class="hint left">화면을 잠그거나 다른 앱을 쓰면 앱이 멈춰서 소리를 낼 수 없어요. 무료 앱 <b>ntfy</b>를 설치하면 휴식이 끝날 때 알림이 한 번 와요. 음악은 안 끊기고 끌 필요도 없어요.</p>
          <button class="btn primary" data-action="ntfy-on">ntfy 알림 켜기</button>`;
        return `<p class="hint left">켜져 있어요. 휴식이 끝나면 ntfy 앱으로 알림이 와요. 앱을 보고 있으면 앱 소리로 대신 울려요.${s.iosTimer ? ' <b>지금은 아이폰 단축어 알림이 켜져 있어서 그쪽이 먼저예요.</b> 단축어 알림을 끄면 ntfy로 와요.' : ''}</p>
          <div class="row-label">알림 앞당기기</div>
          <div class="seg">${[0, 3, 5, 7].map((k) => `<button class="${n.lead === k ? 'on' : ''}" data-action="ntfy-lead" data-v="${k}">${k ? k + '초' : '안 함'}</button>`).join('')}</div>
          <p class="hint left tiny">ntfy 서버는 예약 알림을 10초마다 한 번씩 보내서 0~10초 늦게 와요. 앞당긴 만큼 일찍 보내서 제시간 근처에 오게 해요. 늦으면 늘리고, 너무 이르면 줄여요.</p>
          <div class="two-btn"><button class="btn soft" data-action="ntfy-guide">설정 방법</button><button class="btn soft" data-action="ntfy-test">15초 테스트</button></div>
          <button class="btn text small" data-action="ntfy-off">ntfy 알림 끄기</button>`;
      })()}
      ${Push.configured() ? `
      <div class="row-label" style="margin-top:14px">잠금 화면 알림</div>
      ${!Push.supported() || !Push.installed()
        ? '<p class="hint left">홈 화면에 추가한 앱에서 켤 수 있어요. 사파리 공유 → 홈 화면에 추가 후, 홈 화면 아이콘으로 열어주세요.</p>'
        : Push.enabled()
          ? `<p class="hint left">켜져 있어요. 화면을 잠그거나 다른 앱을 써도 휴식이 끝나면 알림이 와요. 알림음은 음악을 멈추지 않아요.</p>
             <div class="two-btn"><button class="btn soft" data-action="push-test">10초 테스트</button><button class="btn soft" data-action="push-off">끄기</button></div>
             <p class="hint left tiny">테스트를 누르고 바로 화면을 잠가보세요. 아이폰 집중 모드가 켜져 있으면 알림이 안 울릴 수 있어요.</p>`
          : `<p class="hint left">화면을 잠그거나 다른 앱을 쓰면 앱이 멈춰서 소리를 낼 수 없어요. 대신 휴식이 끝날 때 알림을 받아요.</p>
             <button class="btn primary" data-action="push-on">잠금 화면 알림 켜기</button>`}` : ''}
      <label class="toggle" style="margin-top:10px"><span>휴식 소리 트랙 (실험)</span><input type="checkbox" data-toggle="bgSound" ${s.bgSound ? 'checked' : ''}><i></i></label>
      <p class="hint left">휴식 시간만큼 긴 '무음 + 예고음 + 종료음' 오디오를 재생해요. 화면을 잠그거나 다른 앱을 써도 정확하게 울리고 끌 필요가 없어요. 대신 <b>듣던 음악이 멈춰요.</b> 잠금 화면에서 계속 재생하려면 아이폰이 음악을 멈추는 방식만 허락하기 때문이에요. 음악을 안 들을 때 추천해요.</p>
      ${s.bgSound ? `
        <div class="two-btn">
          <button class="btn soft" data-action="bg-test">30초 테스트</button>
          <button class="btn soft" data-action="bg-stop">테스트 멈추기</button>
        </div>
        <p class="hint left">테스트를 누르고 바로 화면을 잠가보세요. ${Number(s.preAlert) ? `${Number(s.preAlert)}초 전 예고음과` : ''} 30초 뒤 종료음이 들리면 성공이에요.</p>` : ''}
    </section>

    <section class="card">
      <div class="card-title">원판 · 봉</div>
      <label class="rest-row"><span>봉 무게</span><span class="rest-ctl"><input inputmode="decimal" data-num="barWeight" value="${fmtKg(s.barWeight)}"><em>kg</em></span></label>
      <div class="row-label">헬스장 최소 원판</div>
      <div class="seg">
        <button class="${Number(s.minPlate) === 2.5 ? 'on' : ''}" data-action="min-plate" data-v="2.5">2.5kg (양쪽 +5kg)</button>
        <button class="${Number(s.minPlate) === 1.25 ? 'on' : ''}" data-action="min-plate" data-v="1.25">1.25kg (양쪽 +2.5kg)</button>
      </div>
    </section>

    <section class="card">
      <div class="card-title">데이터</div>
      <p class="hint left">${esc(modeText)}</p>
      <button class="btn soft" data-action="export-csv">엑셀용 CSV 내보내기</button>
      <button class="btn soft" data-action="export-json">전체 백업 (JSON)</button>
      <label class="btn soft file-btn">백업 불러오기<input type="file" accept="application/json,.json" data-import-backup hidden></label>
      <p class="hint left tiny">다른 폰이나 claude.ai 버전에서 만든 백업 파일을 불러오면 기록이 합쳐져요. 같은 운동 기록은 백업 쪽으로 덮어써요.</p>
    </section>

    <button class="btn soft" data-action="tut-open">사용법 다시 보기</button>

    <section class="card">
      <div class="card-title">아이폰에서 앱처럼 쓰기</div>
      <ol class="tips">
        <li>${STANDALONE ? '사파리에서 이 주소를 열어요.' : '사파리에서 이 페이지를 열어요 (claude.ai 로그인 상태).'}</li>
        <li>아래 공유 버튼 → <b>홈 화면에 추가</b>를 눌러요.</li>
        <li>운동할 때는 설정 → 디스플레이 → 자동 잠금을 길게 해두면 타이머 알림을 놓치지 않아요.</li>
      </ol>
    </section>
    <p class="hint">${esc(ctx.routine().days.map((d) => d.key).join(' → '))} 순환 · 루틴은 루틴 탭에서 편집</p>
  `;
}

function toCSV(ctx) {
  const rows = [['날짜', '시작', '순서', '날짜 이름', '헬스장', '종목', '세부 타겟', '세트', '무게(kg)', '횟수']];
  const sessions = Object.values(ctx.state.sessions).filter((s) => s.status === 'done').sort((a, b) => a.startedAt - b.startedAt);
  for (const s of sessions) {
    const d = new Date(s.startedAt);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    for (const e of Object.values(s.entries)) {
      doneSets(e).forEach((x, i) => {
        rows.push([date, time, s.dayKey, s.dayTitle || '', ctx.gymName(s.gymId), getExercise(e.ex).name, e.detail || '', i + 1, x.w, x.r]);
      });
    }
  }
  const q = (v) => {
    const t = String(v ?? '');
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return '﻿' + rows.map((r) => r.map(q).join(',')).join('\n');
}

async function offerFile(ctx, filename, data) {
  const dl = await ctx.downloads();
  if (dl) {
    try {
      await dl.save({ filename, data });
      ctx.toast('파일을 저장했어요');
      return;
    } catch (e) {
      if (e && e.code === 'declined') return;
    }
  }
  // claude.ai 밖(배포한 앱)에서는 일반 파일 내려받기
  if (!window.claude) {
    try {
      const type = filename.endsWith('.csv') ? 'text/csv' : 'application/json';
      const url = URL.createObjectURL(new Blob([data], { type: `${type};charset=utf-8` }));
      const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      ctx.toast('파일을 내려받았어요. 파일 앱에서 확인하세요');
      return;
    } catch (e) { /* 아래 복사로 */ }
  }
  // 내려받기를 쓸 수 없으면 복사로 대신
  ctx.openModal(`
    <div class="modal-title">복사해서 보관하기</div>
    <p class="modal-sub">이 화면에서는 파일 저장을 쓸 수 없어요. 아래 내용을 복사해 메모나 파일에 붙여넣어 주세요.</p>
    <textarea class="dump" readonly>${esc(data)}</textarea>
    <button class="btn primary" data-action="copy-dump">복사</button>
    <button class="btn text" data-action="close-modal">닫기</button>`);
}

export const actions = {
  'gym-rename'(el, ctx) {
    const g = ctx.gymById(el.dataset.id);
    ctx.openModal(`
      <div class="modal-title">헬스장 이름</div>
      <input class="text-input" id="gym-name-input" maxlength="30" value="${esc(g ? g.name : '')}">
      <button class="btn primary" data-action="gym-rename-confirm" data-id="${esc(el.dataset.id)}">저장</button>
      <button class="btn text" data-action="close-modal">닫기</button>`);
  },
  'gym-rename-confirm'(el, ctx) {
    const name = (document.getElementById('gym-name-input')?.value || '').trim();
    if (!name) return;
    const g = ctx.gymById(el.dataset.id) || { id: el.dataset.id, notes: {}, createdAt: Date.now() };
    const { virtual, ...rest } = g;
    ctx.store.saveGym({ ...rest, name });
    ctx.closeModal();
  },
  'gym-delete'(el, ctx) {
    const g = ctx.gymById(el.dataset.id);
    ctx.openModal(`
      <div class="modal-title">${esc(g ? g.name : '')} 삭제</div>
      <p class="modal-sub">헬스장과 머신 메모가 지워져요. 운동 기록은 남지만 헬스장 이름이 '알 수 없음'으로 보여요.</p>
      <button class="btn danger" data-action="gym-delete-confirm" data-id="${esc(el.dataset.id)}">삭제</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  },
  'gym-delete-confirm'(el, ctx) {
    ctx.store.deleteGym(el.dataset.id);
    if (ctx.state.settings.gymId === el.dataset.id) ctx.store.saveSettings({ gymId: '' });
    ctx.closeModal();
  },
  'test-alarm'(el, ctx) {
    unlockAudio();
    if (ctx.state.settings.sound) playTestChime(ctx.state.settings.soundPreset);
    if (ctx.state.settings.flash) ctx.flash('알림 테스트', '휴식이 끝나면 이렇게 알려줘요');
  },
  'sound-preset'(el, ctx) { ctx.store.saveSettings({ soundPreset: el.dataset.v }); unlockAudio(); playTestChime(el.dataset.v); },
  'sound-play'(el) { playTestChime(el.dataset.v); },
  'pre-alert'(el, ctx) { ctx.store.saveSettings({ preAlert: Number(el.dataset.v) }); },
  'pre-play'() { playTestPreAlert(); },
  'ios-mode'(el, ctx) { ctx.store.saveSettings({ iosMode: el.dataset.v }); },
  'ios-test'(el, ctx) {
    const ok = runRestShortcut(ctx.state.settings, 10);
    ctx.toast(ok ? '단축어 앱으로 넘어가요. 안 넘어가면 홈 화면 앱에서 다시 시도해주세요' : '이 화면에서는 단축어를 열 수 없어요');
  },
  'ios-guide'(el, ctx) {
    const s = ctx.state.settings;
    const notify = s.iosMode === 'notify';
    const name = notify ? (s.iosNotifyName || '휴식알림') : (s.iosTimerName || '휴식타이머');
    const steps = notify ? `
        <li>아이폰 <b>단축어</b> 앱 → 오른쪽 위 <b>+</b> → 맨 위 이름을 <b>${esc(name)}</b>로 바꿔요.</li>
        <li><b>입력에서 숫자 가져오기</b> 동작을 추가하고, 입력을 <b>단축어 입력</b>으로 둬요. (앱이 "165/15"처럼 두 숫자를 보내요)</li>
        <li><b>목록에서 항목 가져오기</b> → <b>첫 번째 항목</b>을 추가해요.</li>
        <li><b>대기</b> 동작을 추가하고, 시간에 방금 가져온 <b>목록의 항목</b>을 넣어요. (단위: 초)</li>
        <li><b>알림 표시</b> 동작을 추가해요. 내용: "곧 시작해요", 소리 켜기.</li>
        <li>다시 <b>목록에서 항목 가져오기</b> → <b>마지막 항목</b> (입력은 1번의 숫자들) → <b>대기</b>(그 항목, 초) → <b>알림 표시</b> "세트 시작!"을 추가해요.</li>
        <li><b>완료</b> 후 여기로 돌아와 <b>10초 테스트</b>를 누르고, 바로 다른 앱으로 넘어가 보세요. 알림이 오면 성공이에요.</li>` : `
        <li>아이폰 <b>단축어</b> 앱을 열고 오른쪽 위 <b>+</b>를 눌러요.</li>
        <li>맨 위 이름을 눌러 <b>${esc(name)}</b>로 바꿔요. 띄어쓰기까지 똑같아야 해요.</li>
        <li><b>동작 추가</b> → 검색창에 <b>타이머</b> → 시계 앱의 <b>타이머 취소</b>를 넣어요. (−15·+30·건너뛰기 때 이전 타이머를 지우는 용도)</li>
        <li><b>만약</b> 동작을 넣고 조건을 <b>단축어 입력</b> · <b>다음보다 큼</b> · <b>0</b>으로 해요.</li>
        <li>만약 안쪽에 <b>타이머 시작</b>을 넣고, 시간 숫자를 눌러 <b>단축어 입력</b>을 고른 뒤 단위를 <b>초</b>로 바꿔요.</li>
        <li><b>완료</b>를 누르면 끝이에요. 여기로 돌아와 <b>10초 테스트</b>를 눌러보세요.</li>`;
    ctx.openModal(`
      <div class="modal-title">'${esc(name)}' 단축어 만들기</div>
      <ol class="tips">${steps}</ol>
      ${notify ? '' : '<p class="hint left">타이머가 안 켜지면 타이머 동작 앞에 <b>입력에서 숫자 가져오기</b>를 넣고, 그 결과를 타이머 시간으로 고르세요.</p>'}
      <p class="hint left">다 만든 단축어를 길게 눌러 <b>공유 → iCloud 링크 복사</b>를 하고 설정의 '단축어 iCloud 링크 넣기'에 붙여넣으면, 지인은 버튼 한 번으로 추가할 수 있어요.</p>
      <p class="hint left">claude.ai 안에서는 단축어 열기가 막힐 수 있어요. 홈 화면에 추가한 앱이나 일반 사파리 주소에서 동작해요.</p>
      <button class="btn text" data-action="close-modal">닫기</button>`);
  },
  'bg-test'(el, ctx) {
    const ok = testRestTrack(ctx.state.settings, 30);
    ctx.toast(ok ? '30초 테스트 시작! 지금 화면을 잠가보세요' : '소리를 준비하는 중이에요. 잠시 후 다시 눌러주세요');
  },
  'bg-stop'(el, ctx) { stopRestTrack(); ctx.toast('테스트를 멈췄어요'); },
  theme(el, ctx) { ctx.store.saveSettings({ theme: el.dataset.v }); },
  'ntfy-on'(el, ctx) {
    const cur = Ntfy.settingsOf(ctx.state.settings);
    ctx.store.saveSettings({ ntfy: { on: true, topic: cur.topic || Ntfy.newTopic(), server: cur.server, lead: cur.lead } });
    setTimeout(() => actions['ntfy-guide'](el, ctx), 50);
  },
  'ntfy-off'(el, ctx) {
    Ntfy.cancel(ctx.state.settings);
    const cur = Ntfy.settingsOf(ctx.state.settings);
    ctx.store.saveSettings({ ntfy: { on: false, topic: cur.topic, server: cur.server, lead: cur.lead } });
    ctx.toast('ntfy 알림을 껐어요');
  },
  'ntfy-lead'(el, ctx) {
    const cur = Ntfy.settingsOf(ctx.state.settings);
    ctx.store.saveSettings({ ntfy: { on: cur.on, topic: cur.topic, server: cur.server, lead: Number(el.dataset.v) } });
  },
  'ntfy-guide'(el, ctx) {
    const n = Ntfy.settingsOf(ctx.state.settings);
    ctx.openModal(`
      <div class="modal-title">ntfy 알림 설정</div>
      <ol class="tips">
        <li>App Store에서 <b>ntfy</b>를 검색해 설치하고 열어요.</li>
        <li>오른쪽 위 <b>+</b>를 누르고, Topic name에 아래 <b>내 채널 이름</b>을 붙여넣어요. 서버는 기본(ntfy.sh) 그대로 두고 <b>Subscribe</b>를 눌러요.</li>
        <li>알림 허용을 물으면 <b>허용</b>을 눌러요.</li>
        <li>여기로 돌아와 <b>15초 테스트</b>를 누르고 바로 화면을 잠가보세요. 알림이 오면 끝이에요.</li>
      </ol>
      <div class="row-label">내 채널 이름</div>
      <div class="inline-add"><input class="text-input mono" readonly value="${esc(n.topic)}" id="ntfy-topic"><button class="btn soft small" data-action="ntfy-copy">복사</button></div>
      <p class="hint left tiny">이 이름을 아는 사람은 내 알림을 볼 수 있어요. 알림에는 "휴식 끝"과 다음 종목 이름만 담겨요. 다른 사람에게 알려주지 마세요.</p>
      <button class="btn primary" data-action="ntfy-test">15초 테스트</button>
      <button class="btn text" data-action="close-modal">닫기</button>`);
  },
  async 'ntfy-copy'(el, ctx) {
    const v = Ntfy.settingsOf(ctx.state.settings).topic;
    try { await navigator.clipboard.writeText(v); ctx.toast('복사했어요'); }
    catch (e) { const i = document.getElementById('ntfy-topic'); if (i) i.select(); ctx.toast('길게 눌러 복사해주세요'); }
  },
  async 'ntfy-test'(el, ctx) {
    const ok = await Ntfy.test(ctx.state.settings);
    ctx.toast(ok ? '15초 뒤쯤 알림이 와요. 지금 화면을 잠가보세요' : 'ntfy 서버에 연결하지 못했어요', 4000);
  },
  async 'push-on'(el, ctx) {
    const r = await Push.enable();
    ctx.toast(r.ok ? '잠금 화면 알림을 켰어요' : r.why, 4000);
    ctx.rerender();
  },
  async 'push-off'(el, ctx) { await Push.disable(); ctx.toast('잠금 화면 알림을 껐어요'); ctx.rerender(); },
  async 'push-test'(el, ctx) {
    const ok = await Push.test(10);
    ctx.toast(ok ? '10초 뒤 알림이 와요. 지금 화면을 잠가보세요' : '서버에 연결하지 못했어요', 4000);
  },
  'sound-mix'(el, ctx) { ctx.store.saveSettings({ soundMix: el.dataset.v }); setMixMode(el.dataset.v, { media: !!ctx.state.settings.bgSound }); unlockAudio(); playTestChime(ctx.state.settings.soundPreset || 'melody'); },
  'min-plate'(el, ctx) { ctx.store.saveSettings({ minPlate: Number(el.dataset.v) }); },
  'export-csv'(el, ctx) {
    const d = new Date();
    offerFile(ctx, `운동기록_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.csv`, toCSV(ctx));
  },
  'export-json'(el, ctx) {
    const d = new Date();
    offerFile(ctx, `운동기록_백업_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`, JSON.stringify({ exportedAt: Date.now(), ...ctx.store.dump() }, null, 2));
  },
  'import-confirm'(el, ctx) {
    const d = ctx.ui.pendingImport;
    if (!d) return ctx.closeModal();
    const st = ctx.store;
    for (const [id, g] of Object.entries(d.gyms || {})) st.saveGym({ ...g, id });
    for (const [id, s] of Object.entries(d.sessions || {})) if (s && s.status !== 'active') st.saveSession({ ...s, id });
    if (d.routine) st.saveRoutine(d.routine);
    if (d.library) st.saveLibrary(d.library);
    if (d.exercises) st.saveExercises(d.exercises);
    if (d.settings) { const { gymId, ...rest } = d.settings; st.saveSettings({ ...rest, ...(gymId ? { gymId } : {}) }); }
    ctx.ui.pendingImport = null;
    ctx.closeModal();
    ctx.toast('백업을 불러왔어요');
    ctx.rerender();
  },
  async 'copy-dump'(el, ctx) {
    const ta = document.querySelector('textarea.dump');
    try { await navigator.clipboard.writeText(ta.value); ctx.toast('복사했어요'); }
    catch (e) { ta.select(); ctx.toast('길게 눌러 복사해주세요'); }
  },
};

// 백업 불러오기: 파일을 읽어 확인 창 → 합치기
function readBackup(file, ctx) {
  const r = new FileReader();
  r.onload = () => {
    let d;
    try { d = JSON.parse(String(r.result || '')); } catch (e) { ctx.toast('백업 파일을 읽지 못했어요'); return; }
    if (!d || typeof d !== 'object' || (!d.sessions && !d.routine)) { ctx.toast('Sculpt 백업 파일이 아니에요'); return; }
    ctx.ui.pendingImport = d;
    const n = d.sessions ? Object.keys(d.sessions).length : 0;
    const g = d.gyms ? Object.keys(d.gyms).length : 0;
    ctx.openModal(`
      <div class="modal-title">백업 불러오기</div>
      <p class="modal-sub">운동 기록 ${n}개 · 헬스장 ${g}곳${d.exportedAt ? ` · ${new Date(d.exportedAt).toLocaleDateString('ko-KR')} 백업` : ''}</p>
      <p class="hint left">지금 기록은 그대로 두고 합쳐요. 루틴·설정·종목 설정은 백업 쪽으로 바뀌어요.</p>
      <button class="btn primary" data-action="import-confirm">불러오기</button>
      <button class="btn text" data-action="close-modal">취소</button>`);
  };
  r.readAsText(file);
}

export function onChange(el, ctx) {
  if (el.matches && el.matches('[data-import-backup]')) { const f = el.files && el.files[0]; if (f) readBackup(f, ctx); el.value = ''; return; }
  const s = ctx.state.settings;
  if (el.dataset.rest) {
    const v = Math.max(10, Math.min(900, Math.round(Number(el.value) || 0)));
    ctx.store.saveSettings({ rest: { ...s.rest, [el.dataset.rest]: v } });
  } else if (el.dataset.toggle) {
    ctx.store.saveSettings({ [el.dataset.toggle]: el.checked });
  } else if (el.dataset.text) {
    const v = String(el.value).trim();
    if (v) ctx.store.saveSettings({ [el.dataset.text]: v });
  } else if (el.dataset.textAny) {
    const v = String(el.value).trim();
    if (!v || /^https:\/\/(www\.)?icloud\.com\/shortcuts\//.test(v)) ctx.store.saveSettings({ [el.dataset.textAny]: v });
    else ctx.toast('iCloud 단축어 링크(https://www.icloud.com/shortcuts/…)만 넣을 수 있어요');
  } else if (el.dataset.num) {
    const raw = String(el.value).replace(',', '.').trim();
    const v = Number(raw);
    if (el.dataset.num === 'bodyweight' && (raw === '' || v === 0)) ctx.store.saveSettings({ bodyweight: 0 });
    else if (v > 0) ctx.store.saveSettings({ [el.dataset.num]: v });
  }
}
