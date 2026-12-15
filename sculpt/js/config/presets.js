// =============================================================
// 루틴 세트 (갈아끼우기용 추천 루틴)
// 공통 원칙
//  1) 블록마다 역할 하나 + 메인 리프트 하나(가장 먼저, 4~6회대, 1~2회 남기고)
//  2) 메인 리프트(벤치·스쿼트·데드·오버헤드·턱걸이)는 순환마다 빠짐없이
//  3) 블록당 15~19세트 → 1시간 안 (실제 기록 기준 세트당 약 3분)
//  4) 보조 종목은 8~15회, 고립 종목은 12~20회 → 세트별 목표(1회 더 → 상단 달성 시 증량)
//  5) 우선 부위(광배 하부·어깨·복근, 대퇴사두 상부·둔근 상부)는 전용 종목으로
//  6) 4~5주 쌓고 1주 디로딩(세트 절반)
// =============================================================

const S = (ex, sets, lo, hi, alts = [], memo = '') => ({ ex, sets, lo, hi, alts, memo });

export const ROUTINE_PRESETS = [
  {
    id: 'bb5',
    name: '보디빌딩 원리 (5블록)',
    short: '보디빌딩 원리',
    fit: '주 4~5회 · 부위마다 순환 1번에 2~3번, 늘어난 자세 위주',
    principle: '세트 수만 나눈 게 아니라 근비대 원리 7가지로 종목·순서·강도를 정했어요.',
    rules: [
      '빈도: 모든 부위를 순환 1번에 2~3번 (48~72시간 회복 후 다시 자극)',
      '우선순위: 키우고 싶은 부위(광배 하부·어깨)를 힘이 남은 블록 앞쪽에',
      '늘어난 자세: 근육이 길게 늘어난 구간에 부하가 큰 종목 위주 (인클라인 컬, 오버헤드 익스텐션, 시티드 레그컬 등)',
      '근섬유 방향: 광배 하부는 팔꿈치를 엉덩이 쪽으로, 대퇴직근은 등받이를 눕혀서, 둔근 상부는 다리를 옆으로',
      '강도: 메인 리프트 1~2회 남기고, 고립 종목 마지막 세트는 실패 직전까지',
      '안정성: 보조·고립은 머신·케이블로 실패 가까이까지 안전하게, 메인은 바벨로 근력 진도',
      '피로 관리: 스쿼트와 데드는 다른 블록, 서로 반대 부위끼리 슈퍼세트로 시간 절약',
    ],
    days: [
      { key: 'A', title: '상체 1', sub: '등 우선 · 턱걸이', groups: [
        [S('pullup_w', 3, 5, 8, ['neutral_pu', 'lat_pd'], '메인 · 1~2회 남기기 · 가슴을 바에')],
        [S('hk_oa_pd', 3, 8, 12, ['crossbody_pd', 'oa_machine_pd'], '팔꿈치를 엉덩이 쪽으로 → 광배 하부'), S('incline_db', 3, 8, 12, ['incline_machine'], '바닥에서 가슴을 충분히 늘리기')],
        [S('cs_row', 3, 8, 12, ['machine_row', 'seated_row'], '가슴을 패드에 고정 → 등만 쓰기'), S('cable_lat_raise', 3, 12, 20, ['machine_lat_raise', 'lying_lat_raise'], '몸 뒤에서 시작 → 늘어난 자세 부하')],
        [S('incline_curl', 2, 10, 15, ['preacher_curl'], '어깨를 뒤로 → 이두 장두가 늘어남')],
      ] },
      { key: 'B', title: '하체 1', sub: '대퇴사두 · 스쿼트', groups: [
        [S('squat', 3, 4, 6, ['hack_squat'], '메인 · 1~2회 남기기')],
        [S('leg_ext', 3, 10, 15, ['sissy', 'rev_nordic'], '등받이를 뒤로 눕히기 → 대퇴직근(위쪽)')],
        [S('seated_curl', 2, 10, 15, ['lying_curl'], '앉아서 하면 햄이 더 늘어나 유리'), S('hip_abd', 3, 12, 20, ['cable_abd'], '상체를 앞으로 숙이기 → 둔근 상부')],
        [S('hlr', 3, 8, 15, ['captain'], '골반을 말아 올리기 → 하복부')],
      ] },
      { key: 'C', title: '상체 2', sub: '가슴 · 벤치', groups: [
        [S('bench', 3, 4, 6, [], '메인 · 1~2회 남기기')],
        [S('dips', 3, 6, 10, ['pec_deck'], '상체를 숙이고 깊게 → 가슴이 늘어남'), S('oa_db_row', 3, 8, 12, ['meadows', 'seal_row'], '뒤로 호를 그리며 엉덩이 쪽으로 → 광배 하부')],
        [S('neutral_pd', 3, 8, 12, ['lat_pd'], '맨 위에서 어깨까지 늘린 뒤 당기기'), S('rear_fly', 3, 12, 20, ['rev_pecdeck', 'face_pull'], '마지막 세트는 실패 직전까지')],
        [S('oh_ext', 2, 10, 15, ['db_oh_ext'], '머리 위 → 삼두 장두가 늘어남')],
      ] },
      { key: 'D', title: '하체 2', sub: '엉덩이 · 데드', groups: [
        [S('deadlift', 3, 3, 5, ['rdl'], '메인 · 1~2회 남기기')],
        [S('bulgarian', 3, 8, 12, ['rev_lunge', 'step_up'], '상체를 숙이고 깊게 → 둔근이 늘어남'), S('cable_crunch', 3, 10, 15, ['machine_crunch'], '척추를 말기 → 상복부')],
        [S('leg_ext', 2, 10, 15, ['sissy'], '등받이를 뒤로 → 대퇴직근'), S('cable_abd', 2, 12, 20, ['hip_abd'], '다리를 옆·약간 뒤로 → 둔근 상부')],
      ] },
      { key: 'E', title: '상체 3', sub: '어깨 우선 · 오버헤드', groups: [
        [S('ohp', 3, 6, 10, ['db_ohp', 'machine_ohp'], '메인 · 1~2회 남기기')],
        [S('lat_raise', 3, 12, 20, ['cable_lat_raise', 'lying_lat_raise'], '마지막 세트는 실패 직전까지'), S('straight_pd', 3, 10, 15, ['cable_pullover', 'db_pullover'], '팔을 편 채 골반까지 → 광배 수축')],
        [S('face_pull', 3, 12, 20, ['rear_fly'], '팔꿈치를 높게 → 후면 어깨'), S('ab_rollout', 3, 8, 12, ['dead_bug'], '허리가 꺾이기 전까지만')],
      ] },
    ],
  },
  {
    id: 'pplul5',
    name: '밀기·당기기·하체·상체·하체 (5블록)',
    short: 'PPLUL',
    fit: '주 5회 · 등·어깨 목표 세트를 채우는 기본형',
    principle: '부위별로 블록 역할을 나누고, 등은 당기기+상체 블록에서 주당 약 19세트, 어깨는 4개 블록에 나눠 약 16세트를 채워요. 메인 리프트 5개가 각자 블록의 첫 종목이에요.',
    days: [
      { key: 'A', title: '밀기', sub: '벤치 + 측면 어깨', groups: [
        [S('bench', 4, 4, 6)],
        [S('incline_db', 3, 8, 12, ['incline_bb', 'incline_machine']), S('cable_lat_raise', 3, 12, 20, ['lat_raise', 'machine_lat_raise'])],
        [S('dips', 2, 6, 10, ['pec_deck']), S('pushdown', 2, 10, 15, ['oa_cable_ext'])],
        [S('cable_crunch', 3, 10, 15, ['machine_crunch'])],
      ] },
      { key: 'B', title: '당기기', sub: '턱걸이 + 광배 하부', groups: [
        [S('pullup_w', 4, 5, 8, ['neutral_pu', 'lat_pd'], '가슴을 바에 붙인다는 느낌, 팔꿈치는 옆구리로')],
        [S('hk_oa_pd', 3, 8, 12, ['crossbody_pd', 'oa_machine_pd'], '팔꿈치를 엉덩이 쪽으로 → 광배 하부'), S('rear_fly', 3, 12, 20, ['face_pull', 'rev_pecdeck'])],
        [S('cs_row', 3, 8, 12, ['seated_row', 'tbar_row']), S('incline_curl', 2, 10, 15, ['preacher_curl', 'hammer'])],
        [S('straight_pd', 3, 10, 15, ['cable_pullover', 'db_pullover'])],
      ] },
      { key: 'C', title: '하체 1', sub: '스쿼트 + 대퇴사두', groups: [
        [S('squat', 4, 4, 6, ['hack_squat'])],
        [S('leg_ext', 3, 10, 15, ['sissy', 'rev_nordic'], '대퇴직근(위쪽) → 등받이를 뒤로 눕히기'), S('seated_curl', 3, 10, 15, ['lying_curl'])],
        [S('hip_abd', 3, 12, 20, ['cable_abd'], '상체를 앞으로 숙이면 → 둔근 상부'), S('hlr', 3, 8, 15, ['captain', 'rev_crunch'])],
      ] },
      { key: 'D', title: '상체', sub: '오버헤드 + 등', groups: [
        [S('ohp', 4, 5, 8, ['db_ohp', 'machine_ohp'])],
        [S('neutral_pd', 3, 8, 12, ['lat_pd', 'machine_pd']), S('lat_raise', 3, 12, 20, ['cable_lat_raise', 'lying_lat_raise'])],
        [S('oa_db_row', 3, 8, 12, ['meadows', 'seal_row'], '뒤로 호를 그리며 엉덩이 쪽으로 → 광배 하부'), S('face_pull', 3, 12, 20, ['rear_fly'])],
      ] },
      { key: 'E', title: '하체 2', sub: '데드 + 둔근', groups: [
        [S('deadlift', 3, 3, 5, ['rdl'])],
        [S('bulgarian', 3, 8, 12, ['rev_lunge', 'step_up'], '상체를 살짝 앞으로 → 둔근'), S('ab_rollout', 3, 8, 12, ['body_saw', 'dead_bug'])],
        [S('hip_thrust', 3, 8, 12, ['back_ext']), S('lying_curl', 3, 10, 15, ['seated_curl', 'nordic'])],
      ] },
    ],
  },
  {
    id: 'backdelt4',
    name: '등·어깨 집중 (4블록)',
    short: '등·어깨 집중',
    fit: '주 4회 · 4~6주 동안 등·어깨를 우선 키우는 집중기',
    principle: '등 블록 2개(광배 하부 / 두께+데드)와 가슴·어깨 블록, 유지용 하체 블록으로 나눠요. 순환 1번에 등 약 21세트, 어깨 약 21세트이고 하체는 키우기보다 유지예요.',
    days: [
      { key: 'A', title: '등 A', sub: '턱걸이 + 광배 하부', groups: [
        [S('pullup_w', 4, 5, 8, ['neutral_pu', 'lat_pd'], '가슴을 바에 붙인다는 느낌, 팔꿈치는 옆구리로')],
        [S('hk_oa_pd', 3, 8, 12, ['crossbody_pd', 'oa_machine_pd'], '팔꿈치를 엉덩이 쪽으로 → 광배 하부'), S('lat_raise', 3, 12, 20, ['cable_lat_raise'])],
        [S('cs_row', 3, 8, 12, ['seated_row', 'machine_row']), S('rear_fly', 3, 12, 20, ['face_pull'])],
        [S('straight_pd', 3, 10, 15, ['cable_pullover'])],
      ] },
      { key: 'B', title: '하체', sub: '스쿼트 · 유지', groups: [
        [S('squat', 4, 4, 6, ['hack_squat'])],
        [S('rdl', 3, 6, 10, ['seated_curl'])],
        [S('leg_ext', 3, 10, 15, ['sissy'], '대퇴직근(위쪽) → 등받이를 뒤로 눕히기'), S('hip_abd', 3, 12, 20, ['cable_abd'], '상체를 앞으로 숙이면 → 둔근 상부')],
        [S('hlr', 2, 8, 15, ['captain'])],
      ] },
      { key: 'C', title: '가슴·어깨', sub: '벤치 + 오버헤드', groups: [
        [S('bench', 4, 4, 6)],
        [S('ohp', 3, 6, 10, ['db_ohp', 'machine_ohp']), S('cable_lat_raise', 3, 12, 20, ['machine_lat_raise'])],
        [S('incline_db', 3, 8, 12, ['incline_machine']), S('face_pull', 3, 12, 20, ['rev_pecdeck'])],
        [S('cable_crunch', 3, 10, 15, ['machine_crunch'])],
      ] },
      { key: 'D', title: '등 B', sub: '데드 + 등 두께', groups: [
        [S('deadlift', 3, 3, 5, ['rdl'])],
        [S('neutral_pd', 3, 8, 12, ['lat_pd', 'oa_cable_pd']), S('machine_lat_raise', 3, 12, 20, ['lat_raise'])],
        [S('oa_db_row', 3, 8, 12, ['meadows', 'seal_row'], '뒤로 호를 그리며 엉덩이 쪽으로 → 광배 하부'), S('rev_pecdeck', 3, 12, 20, ['rear_fly'])],
        [S('db_pullover', 2, 10, 15, ['cable_pullover']), S('incline_curl', 2, 10, 15, ['hammer'])],
      ] },
    ],
  },
  {
    id: 'ul4',
    name: '상체·하체 균형 (4블록)',
    short: '상하체 균형',
    fit: '주 4회 · 부위를 고르게, 메인 리프트 위주',
    principle: '상체 2개·하체 2개를 번갈아 하고, 하체 날에는 등 종목을 넣지 않아요. 등은 순환 1번에 약 12세트로 적은 대신 4대 리프트 진도에 집중하는 구성이에요.',
    days: [
      { key: 'A', title: '상체 1', sub: '벤치 + 턱걸이', groups: [
        [S('bench', 4, 4, 6)],
        [S('pullup_w', 3, 5, 8, ['neutral_pu', 'lat_pd']), S('incline_db', 3, 8, 12, ['incline_machine'])],
        [S('cs_row', 3, 8, 12, ['seated_row', 'bb_row']), S('lat_raise', 3, 12, 20, ['cable_lat_raise'])],
        [S('cable_crunch', 2, 10, 15, ['machine_crunch'])],
      ] },
      { key: 'B', title: '하체 1', sub: '스쿼트', groups: [
        [S('squat', 4, 4, 6, ['hack_squat'])],
        [S('rdl', 3, 6, 10, ['seated_curl'])],
        [S('leg_ext', 3, 10, 15, ['sissy'], '대퇴직근(위쪽) → 등받이를 뒤로 눕히기'), S('seated_curl', 3, 10, 15, ['lying_curl'])],
        [S('hip_abd', 2, 12, 20, ['cable_abd']), S('hlr', 2, 8, 15, ['captain'])],
      ] },
      { key: 'C', title: '상체 2', sub: '오버헤드 + 광배', groups: [
        [S('ohp', 3, 5, 8, ['db_ohp', 'machine_ohp'])],
        [S('hk_oa_pd', 3, 8, 12, ['crossbody_pd'], '팔꿈치를 엉덩이 쪽으로 → 광배 하부'), S('dips', 3, 6, 10, ['pec_deck'])],
        [S('straight_pd', 3, 10, 15, ['cable_pullover']), S('cable_lat_raise', 3, 12, 20, ['lat_raise'])],
        [S('rear_fly', 2, 12, 20, ['face_pull']), S('incline_curl', 2, 10, 15, ['hammer'])],
      ] },
      { key: 'D', title: '하체 2', sub: '데드 + 둔근', groups: [
        [S('deadlift', 3, 3, 5, ['rdl'])],
        [S('bulgarian', 3, 8, 12, ['rev_lunge', 'step_up'], '상체를 살짝 앞으로 → 둔근')],
        [S('hip_thrust', 3, 8, 12, ['back_ext']), S('ab_rollout', 3, 8, 12, ['dead_bug'])],
        [S('leg_ext', 2, 10, 15, ['sissy']), S('lying_curl', 2, 10, 15, ['seated_curl'])],
      ] },
    ],
  },
  {
    id: 'full3',
    name: '전신 (3블록)',
    short: '전신',
    fit: '주 3회 이하로 바쁜 시기 · 한 번 빠져도 부위가 비지 않음',
    principle: '매 블록이 하체·밀기·당기기를 모두 조금씩 해요. 주 3회만 해도 모든 부위를 2~3번 자극하고, A·B 블록은 메인 리프트 2개씩 3세트, C 블록은 우선 부위 볼륨이에요.',
    days: [
      { key: 'A', title: '전신 A', sub: '스쿼트 + 벤치', groups: [
        [S('squat', 3, 4, 6, ['hack_squat'])],
        [S('bench', 3, 4, 6)],
        [S('pullup_w', 3, 5, 8, ['lat_pd']), S('lat_raise', 3, 12, 20, ['cable_lat_raise'])],
        [S('cable_crunch', 2, 10, 15, ['machine_crunch'])],
      ] },
      { key: 'B', title: '전신 B', sub: '데드 + 오버헤드', groups: [
        [S('deadlift', 3, 3, 5, ['rdl'])],
        [S('ohp', 3, 5, 8, ['db_ohp'])],
        [S('hk_oa_pd', 3, 8, 12, ['crossbody_pd'], '팔꿈치를 엉덩이 쪽으로 → 광배 하부'), S('rear_fly', 3, 12, 20, ['face_pull'])],
        [S('hip_abd', 2, 12, 20, ['cable_abd']), S('hlr', 2, 8, 15, ['captain'])],
      ] },
      { key: 'C', title: '전신 C', sub: '볼륨 · 우선 부위', groups: [
        [S('incline_db', 3, 8, 12, ['incline_machine']), S('cs_row', 3, 8, 12, ['seated_row'])],
        [S('leg_ext', 3, 10, 15, ['sissy']), S('straight_pd', 3, 10, 15, ['cable_pullover'])],
        [S('cable_lat_raise', 2, 12, 20, ['machine_lat_raise']), S('seated_curl', 2, 10, 15, ['lying_curl'])],
        [S('ab_rollout', 2, 8, 12, ['dead_bug'])],
      ] },
    ],
  },
];

export function presetById(id) {
  return ROUTINE_PRESETS.find((p) => p.id === id) || null;
}
