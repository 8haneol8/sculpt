// =============================================================
// 기본 설정 데이터
// - EXERCISES: 기본 종목 목록 (나만의 종목은 루틴 편집에서 추가 → 계정에 저장)
// - DEFAULT_ROUTINE: 처음 시작할 때의 루틴 (루틴 편집에서 바꾸면 계정에 저장된 루틴이 우선)
// =============================================================

export const SCHEMA_VERSION = 2;

// 부위 그룹 (주간 세트 수 집계용)과 주간 목표 세트
export const MUSCLE_GROUPS = {
  back: { label: '등', target: 20 },
  shoulder: { label: '어깨', target: 12 },
  chest: { label: '가슴', target: 10 },
  legs: { label: '하체', target: 15 },
  core: { label: '코어', target: 12 },
  arms: { label: '팔', target: 8 },
  full: { label: '전신', target: null },
  athletic: { label: '운동능력', target: null },
  cardio: { label: '유산소', target: null },
  mobility: { label: '가동성·스트레칭', target: null },
  etc: { label: '기타', target: null },
};

// machine·cable은 헬스장마다 무게 감이 달라서 기록을 헬스장별로 나눔
export const GYM_SPECIFIC_EQUIP = ['machine', 'cable', 'smith', 'cardio'];

export const EQUIP_LABEL = {
  barbell: '바벨', dumbbell: '덤벨', machine: '머신', cable: '케이블', bodyweight: '맨몸(+중량)', ball: '메디신볼', smith: '스미스 머신', kettlebell: '케틀벨', band: '밴드', cardio: '유산소 기구', other: '기타 기구',
};

// 세부 타겟 (메모용): 부위마다 고를 수 있는 값이 다름
// 종목에 details가 있으면 그 값만 (예: 오버헤드프레스 = 전면·측면)
// 없으면 '전체' + 부위 선택지, 종목 기본값(detail)부터 시작해 터치할 때마다 다음 값
export const REGIONS = {
  chest: { label: '가슴', options: ['상부', '중부', '하부'] },
  back: { label: '등', options: ['상부', '중부', '하부'] },
  shoulder: { label: '어깨', options: ['전면', '측면', '후면'] },
  glute: { label: '둔근', options: ['상부', '중부', '하부'] },
  quad: { label: '허벅지 앞', options: ['상부', '하부', '안쪽', '바깥쪽'] },
  ham: { label: '허벅지 뒤', options: ['상부', '하부'] },
  calf: { label: '종아리', options: ['안쪽', '바깥쪽'] },
  biceps: { label: '이두', options: ['장두', '단두'] },
  triceps: { label: '삼두', options: ['장두', '외측두', '내측두'] },
  core: { label: '코어', options: ['상복부', '하복부', '옆구리'] },
  none: { label: '나누지 않음', options: [] },
};

// 종목 목록
// fixed: 3대·7대 고정 종목(★) / iso: 고립 운동(휴식 짧게) / inc: 증량 단위(kg)
// region: 세부 타겟 종류 / details: 이 종목만의 선택지 / detail: 기본값 / tip: 자세 포인트
export const EXERCISES = {
  bench: { name: '벤치프레스', target: '가슴', equip: 'barbell', group: 'chest', fixed: true, inc: 5, region: 'chest', def: [3, 4, 6] },
  pullup_w: { name: '중량 턱걸이', target: '광배', equip: 'bodyweight', group: 'back', fixed: true, inc: 2.5, region: 'back', def: [3, 5, 8] },
  incline_db: { name: '인클라인 덤벨프레스', target: '윗가슴', equip: 'dumbbell', group: 'chest', inc: 2, region: 'chest', detail: '상부' },
  incline_bb: { name: '인클라인 바벨프레스', target: '윗가슴', equip: 'barbell', group: 'chest', inc: 5, region: 'chest', detail: '상부' },
  incline_machine: { name: '인클라인 머신프레스', target: '윗가슴', equip: 'machine', group: 'chest', inc: 5, region: 'chest', detail: '상부' },
  bb_row: { name: '바벨로우', target: '등 두께', equip: 'barbell', group: 'back', fixed: true, inc: 5, region: 'back', def: [3, 6, 10] },
  lat_raise: { name: '사이드 레터럴', target: '측면 어깨', equip: 'dumbbell', group: 'shoulder', iso: true, inc: 1, region: 'shoulder', details: ['측면'] },
  cable_lat_raise: { name: '케이블 사이드 레터럴', target: '측면 어깨', equip: 'cable', group: 'shoulder', iso: true, inc: 2.5, region: 'shoulder', details: ['측면'] },
  machine_lat_raise: { name: '머신 레터럴', target: '측면 어깨', equip: 'machine', group: 'shoulder', iso: true, inc: 2.5, region: 'shoulder', details: ['측면'] },
  lying_lat_raise: { name: '라잉 레터럴', target: '측면 어깨', equip: 'dumbbell', group: 'shoulder', iso: true, inc: 1, region: 'shoulder', details: ['측면'], uni: true },
  incline_curl: { name: '인클라인 덤벨컬', target: '이두', equip: 'dumbbell', group: 'arms', iso: true, inc: 1, region: 'biceps' },
  preacher_curl: { name: '프리처 컬', target: '이두', equip: 'barbell', group: 'arms', iso: true, inc: 2.5, region: 'biceps' },
  machine_curl: { name: '머신 컬', target: '이두', equip: 'machine', group: 'arms', iso: true, inc: 2.5, region: 'biceps' },
  pushdown: { name: '케이블 푸시다운', target: '삼두', equip: 'cable', group: 'arms', iso: true, inc: 2.5, region: 'triceps' },
  oa_cable_ext: { name: '원암 케이블 익스텐션', target: '삼두', equip: 'cable', group: 'arms', iso: true, inc: 2.5, region: 'triceps', uni: true },
  cable_crunch: { name: '케이블 크런치', target: '복근', equip: 'cable', group: 'core', iso: true, inc: 5, region: 'core' },
  machine_crunch: { name: '머신 크런치', target: '복근', equip: 'machine', group: 'core', iso: true, inc: 5, region: 'core' },
  decline_situp: { name: '디클라인 중량 싯업', target: '복근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '상복부' },

  squat: { name: '백스쿼트', target: '대퇴사두·둔근', equip: 'barbell', group: 'legs', fixed: true, inc: 5, region: 'quad', def: [3, 4, 6] },
  leg_press: { name: '레그프레스', target: '대퇴사두', equip: 'machine', group: 'legs', inc: 10, region: 'quad', def: [3, 8, 12] },
  hack_squat: { name: '핵스쿼트', target: '대퇴사두', equip: 'machine', group: 'legs', inc: 5, region: 'quad' },
  pendulum: { name: '펜듈럼 스쿼트', target: '대퇴사두', equip: 'machine', group: 'legs', inc: 5, region: 'quad' },
  leg_ext: { name: '레그 익스텐션', target: '대퇴직근(위쪽)', equip: 'machine', group: 'legs', iso: true, inc: 5, tip: '등받이를 뒤로 젖히거나 엉덩이를 앞으로 빼면 대퇴사두 위쪽↑', region: 'quad' },
  sissy: { name: '시시 스쿼트', target: '대퇴직근', equip: 'bodyweight', group: 'legs', iso: true, inc: 2.5, tip: '무릎을 앞으로 보내며 상체는 뒤로', region: 'quad' },
  rev_nordic: { name: '리버스 노르딕', target: '대퇴직근', equip: 'bodyweight', group: 'legs', iso: true, inc: 2.5, region: 'quad' },
  seated_curl: { name: '시티드 레그컬', target: '햄스트링', equip: 'machine', group: 'legs', iso: true, inc: 5, region: 'ham' },
  lying_curl: { name: '라잉 레그컬', target: '햄스트링', equip: 'machine', group: 'legs', iso: true, inc: 5, region: 'ham' },
  nordic: { name: '노르딕컬', target: '햄스트링', equip: 'bodyweight', group: 'legs', iso: true, inc: 2.5, region: 'ham' },
  rear_fly: { name: '리어델트 플라이', target: '후면 어깨', equip: 'machine', group: 'shoulder', iso: true, inc: 2.5, region: 'shoulder', details: ['후면'] },
  face_pull: { name: '페이스풀', target: '후면 어깨', equip: 'cable', group: 'shoulder', iso: true, inc: 2.5, region: 'shoulder', details: ['후면'] },
  rev_pecdeck: { name: '리버스 펙덱', target: '후면 어깨', equip: 'machine', group: 'shoulder', iso: true, inc: 2.5, region: 'shoulder', details: ['후면'] },
  hlr: { name: '행잉 레그레이즈', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부' },
  captain: { name: '캡틴스 체어', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부' },
  rev_crunch: { name: '리버스 크런치', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부' },
  hip_abd: { name: '힙 어브덕션 머신', target: '둔근 상부', equip: 'machine', group: 'legs', iso: true, inc: 5, tip: '상체를 앞으로 숙이고 바깥으로 밀기', region: 'glute', detail: '상부' },
  cable_abd: { name: '케이블 힙 어브덕션', target: '둔근 상부', equip: 'cable', group: 'legs', iso: true, inc: 2.5, tip: '상체를 살짝 숙이고 바깥으로', region: 'glute', detail: '상부', uni: true },
  step_up: { name: '스텝업', target: '둔근·대퇴사두', equip: 'dumbbell', group: 'legs', inc: 2, region: 'glute', uni: true },

  ohp: { name: '오버헤드프레스', target: '어깨 전면·측면', equip: 'barbell', group: 'shoulder', fixed: true, inc: 5, region: 'shoulder', details: ['전면', '측면'], detail: '전면', def: [3, 5, 8] },
  lat_pd: { name: '랫풀다운', target: '광배', equip: 'cable', group: 'back', inc: 5, region: 'back', def: [3, 8, 12] },
  oa_cable_pd: { name: '원암 케이블 풀다운', target: '광배', equip: 'cable', group: 'back', inc: 2.5, region: 'back', uni: true },
  machine_pd: { name: '머신 풀다운', target: '광배', equip: 'machine', group: 'back', inc: 5, region: 'back' },
  hk_oa_pd: { name: '하프닐링 원암 풀다운', target: '광배 하부', equip: 'cable', group: 'back', inc: 2.5, tip: '팔꿈치를 옆구리 지나 엉덩이 쪽으로', region: 'back', detail: '하부', uni: true },
  crossbody_pd: { name: '크로스바디 원암 풀다운', target: '광배 하부', equip: 'cable', group: 'back', inc: 2.5, tip: '팔꿈치를 엉덩이 쪽으로 대각선으로 당기기', region: 'back', detail: '하부', uni: true },
  oa_machine_pd: { name: '원암 머신 풀다운', target: '광배 하부', equip: 'machine', group: 'back', inc: 5, region: 'back', detail: '하부', uni: true },
  dips: { name: '딥스', target: '가슴 하부·삼두', equip: 'bodyweight', group: 'chest', fixed: true, inc: 2.5, region: 'chest', detail: '하부', def: [3, 6, 10] },
  seated_row: { name: '시티드 케이블로우', target: '등 두께', equip: 'cable', group: 'back', inc: 5, region: 'back' },
  machine_row: { name: '머신 로우', target: '등 두께', equip: 'machine', group: 'back', inc: 5, region: 'back' },
  tbar_row: { name: 'T바 로우', target: '등 두께', equip: 'machine', group: 'back', inc: 5, region: 'back' },
  cs_row: { name: '체스트서포티드 로우', target: '등 두께', equip: 'machine', group: 'back', inc: 5, region: 'back' },
  straight_pd: { name: '스트레이트암 풀다운', target: '광배 하부', equip: 'cable', group: 'back', iso: true, inc: 2.5, tip: '팔꿈치 거의 편 채로 허벅지까지', region: 'back', detail: '하부' },
  cable_pullover: { name: '케이블 풀오버', target: '광배 하부', equip: 'cable', group: 'back', iso: true, inc: 2.5, tip: '팔꿈치 고정, 팔을 허벅지 쪽으로', region: 'back', detail: '하부' },
  db_pullover: { name: '덤벨 풀오버', target: '광배 하부', equip: 'dumbbell', group: 'back', iso: true, inc: 2, region: 'back', detail: '하부' },
  hammer: { name: '해머컬', target: '이두·전완', equip: 'dumbbell', group: 'arms', iso: true, inc: 1, region: 'biceps' },
  rope_hammer: { name: '로프 해머컬', target: '이두·전완', equip: 'cable', group: 'arms', iso: true, inc: 2.5, region: 'biceps' },
  crossbody_curl: { name: '크로스바디 컬', target: '이두·전완', equip: 'dumbbell', group: 'arms', iso: true, inc: 1, region: 'biceps' },
  oh_ext: { name: '오버헤드 트라이셉스 익스텐션', target: '삼두', equip: 'cable', group: 'arms', iso: true, inc: 2.5, region: 'triceps' },
  db_oh_ext: { name: '덤벨 오버헤드 익스텐션', target: '삼두', equip: 'dumbbell', group: 'arms', iso: true, inc: 2, region: 'triceps' },
  ab_rollout: { name: '앱 롤아웃', target: '복근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core' },
  body_saw: { name: '바디쏘우', target: '복근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core' },
  dead_bug: { name: '데드버그', target: '복근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core' },
  // ---- 코어 추가 (timed: 횟수 대신 초, uni: 한쪽씩 번갈아) ----
  crunch: { name: '크런치', target: '상복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '상복부', def: [3, 12, 25] },
  bicycle_crunch: { name: '바이시클 크런치', target: '복사근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '옆구리', def: [3, 16, 30], tip: '양쪽 합쳐서 횟수 세기' },
  v_up: { name: '브이업', target: '복근 전체', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', def: [3, 8, 15] },
  toes_to_bar: { name: '토투바', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부', def: [3, 6, 12], tip: '반동 없이 골반을 말아 올리기' },
  hanging_knee: { name: '행잉 니레이즈', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부', def: [3, 10, 15] },
  lying_leg_raise: { name: '라잉 레그레이즈', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부', def: [3, 12, 20], tip: '허리가 바닥에서 뜨지 않는 범위까지만' },
  flutter_kick: { name: '플러터 킥', target: '하복부', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부', timed: true, def: [3, 20, 40] },
  oblique_crunch: { name: '사이드 크런치', target: '복사근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '옆구리', uni: true, def: [4, 12, 20] },
  russian_twist: { name: '러시안 트위스트', target: '복사근', equip: 'dumbbell', group: 'core', iso: true, inc: 2, region: 'core', detail: '옆구리', def: [3, 16, 30], tip: '양쪽 합쳐서 횟수 세기' },
  db_side_bend: { name: '덤벨 사이드 벤드', target: '복사근', equip: 'dumbbell', group: 'core', iso: true, inc: 2, region: 'core', detail: '옆구리', uni: true, def: [4, 12, 20] },


  // ===== 2026.12 종목 보강: 흔한 머신·프리웨이트·기능성·유산소·가동성 =====
  // ---- 가슴 ----
  chest_press: { name: '체스트 프레스 머신', target: '가슴 중부', equip: 'machine', group: 'chest', region: 'chest', inc: 5, def: [3, 8, 12] },
  incline_chest_press: { name: '인클라인 체스트 프레스 머신', target: '가슴 상부', equip: 'machine', group: 'chest', region: 'chest', inc: 5, detail: '상부', def: [3, 8, 12] },
  iso_chest_press: { name: '아이소래터럴 체스트 프레스', target: '가슴', equip: 'machine', group: 'chest', region: 'chest', inc: 5, def: [3, 8, 12] },
  db_bench: { name: '덤벨 벤치프레스', target: '가슴', equip: 'dumbbell', group: 'chest', region: 'chest', inc: 2, def: [3, 8, 12] },
  decline_bench: { name: '디클라인 벤치프레스', target: '가슴 하부', equip: 'barbell', group: 'chest', region: 'chest', inc: 5, detail: '하부', def: [3, 6, 10] },
  smith_bench: { name: '스미스 벤치프레스', target: '가슴', equip: 'smith', group: 'chest', region: 'chest', inc: 5, def: [3, 6, 10] },
  smith_incline: { name: '스미스 인클라인 프레스', target: '가슴 상부', equip: 'smith', group: 'chest', region: 'chest', inc: 5, detail: '상부', def: [3, 8, 12] },
  cable_fly: { name: '케이블 크로스오버', target: '가슴', equip: 'cable', group: 'chest', region: 'chest', iso: true, inc: 2.5, def: [3, 12, 15] },
  low_cable_fly: { name: '로우 케이블 플라이', target: '가슴 상부', equip: 'cable', group: 'chest', region: 'chest', iso: true, inc: 2.5, detail: '상부', def: [3, 12, 15] },
  db_fly: { name: '덤벨 플라이', target: '가슴', equip: 'dumbbell', group: 'chest', region: 'chest', iso: true, inc: 2, def: [3, 10, 15] },
  pushup: { name: '푸쉬업', target: '가슴·삼두', equip: 'bodyweight', group: 'chest', region: 'chest', inc: 2.5, def: [3, 10, 20] },
  dip_machine: { name: '시티드 딥스 머신', target: '삼두·가슴 하부', equip: 'machine', group: 'chest', region: 'chest', inc: 5, detail: '하부', def: [3, 8, 12] },
  // ---- 등 ----
  chinup: { name: '친업 (언더그립 턱걸이)', target: '광배·이두', equip: 'bodyweight', group: 'back', region: 'back', inc: 2.5, def: [3, 5, 10] },
  assist_pu: { name: '어시스트 풀업 머신', target: '광배', equip: 'machine', group: 'back', region: 'back', inc: 5, def: [3, 8, 12], tip: '무게 칸 = 도움받는 무게. 숫자가 줄어야 성장이에요' },
  pendlay_row: { name: '펜들레이 로우', target: '등 두께', equip: 'barbell', group: 'back', region: 'back', inc: 5, def: [3, 5, 8] },
  db_row: { name: '덤벨 로우 (양손)', target: '등 두께', equip: 'dumbbell', group: 'back', region: 'back', inc: 2, def: [3, 8, 12] },
  incline_db_row: { name: '인클라인 덤벨 로우', target: '등 두께', equip: 'dumbbell', group: 'back', region: 'back', inc: 2, def: [3, 8, 12] },
  iso_row: { name: '아이소래터럴 로우 머신', target: '등 두께', equip: 'machine', group: 'back', region: 'back', inc: 5, def: [3, 8, 12] },
  iso_pd: { name: '아이소래터럴 풀다운 머신', target: '광배', equip: 'machine', group: 'back', region: 'back', inc: 5, def: [3, 8, 12] },
  machine_pullover: { name: '풀오버 머신', target: '광배', equip: 'machine', group: 'back', region: 'back', iso: true, inc: 5, def: [3, 10, 15] },
  inverted_row: { name: '인버티드 로우', target: '등·후면 어깨', equip: 'bodyweight', group: 'back', region: 'back', inc: 2.5, def: [3, 8, 15] },
  rack_pull: { name: '랙풀', target: '등·둔근', equip: 'barbell', group: 'back', region: 'back', inc: 5, def: [3, 4, 8] },
  bb_shrug: { name: '바벨 슈러그', target: '승모', equip: 'barbell', group: 'back', region: 'none', iso: true, inc: 5, def: [3, 10, 15] },
  db_shrug: { name: '덤벨 슈러그', target: '승모', equip: 'dumbbell', group: 'back', region: 'none', iso: true, inc: 2, def: [3, 10, 15] },
  // ---- 어깨 ----
  arnold_press: { name: '아놀드 프레스', target: '어깨 전면·측면', equip: 'dumbbell', group: 'shoulder', region: 'shoulder', inc: 2, def: [3, 8, 12] },
  smith_ohp: { name: '스미스 숄더프레스', target: '어깨 전면', equip: 'smith', group: 'shoulder', region: 'shoulder', inc: 5, def: [3, 6, 10] },
  push_press: { name: '푸시프레스', target: '어깨·전신 파워', equip: 'barbell', group: 'shoulder', region: 'shoulder', inc: 5, def: [3, 3, 6] },
  landmine_press: { name: '랜드마인 프레스', target: '어깨 전면·가슴 상부', equip: 'barbell', group: 'shoulder', region: 'shoulder', uni: true, inc: 2.5, def: [4, 8, 12] },
  front_raise: { name: '프론트 레이즈', target: '어깨 전면', equip: 'dumbbell', group: 'shoulder', region: 'shoulder', iso: true, inc: 1, detail: '전면', def: [3, 10, 15] },
  upright_row: { name: '업라이트 로우', target: '측면 어깨·승모', equip: 'barbell', group: 'shoulder', region: 'shoulder', iso: true, inc: 2.5, detail: '측면', def: [3, 10, 15] },
  cable_y_raise: { name: '케이블 Y 레이즈', target: '측면·하부 승모', equip: 'cable', group: 'shoulder', region: 'shoulder', iso: true, inc: 1, detail: '측면', def: [3, 12, 20] },
  bent_rear_fly: { name: '벤트오버 덤벨 리어 플라이', target: '후면 어깨', equip: 'dumbbell', group: 'shoulder', region: 'shoulder', iso: true, inc: 1, detail: '후면', def: [3, 12, 20] },
  cable_rear_fly: { name: '케이블 리어 플라이', target: '후면 어깨', equip: 'cable', group: 'shoulder', region: 'shoulder', iso: true, inc: 1, detail: '후면', def: [3, 12, 20] },
  ext_rot: { name: '케이블 외회전', target: '회전근개', equip: 'cable', group: 'shoulder', region: 'none', iso: true, uni: true, inc: 1, def: [4, 12, 15] },
  band_pull_apart: { name: '밴드 풀어파트', target: '후면 어깨·상부 등', equip: 'band', group: 'shoulder', region: 'shoulder', iso: true, inc: 0, detail: '후면', def: [3, 15, 25] },
  // ---- 팔 ----
  bb_curl: { name: '바벨 컬', target: '이두', equip: 'barbell', group: 'arms', region: 'biceps', iso: true, inc: 2.5, def: [3, 8, 12] },
  ez_curl: { name: 'EZ바 컬', target: '이두', equip: 'barbell', group: 'arms', region: 'biceps', iso: true, inc: 2.5, def: [3, 8, 12] },
  db_curl: { name: '덤벨 컬', target: '이두', equip: 'dumbbell', group: 'arms', region: 'biceps', iso: true, inc: 1, def: [3, 10, 15] },
  cable_curl: { name: '케이블 컬', target: '이두', equip: 'cable', group: 'arms', region: 'biceps', iso: true, inc: 2.5, def: [3, 10, 15] },
  bayesian_curl: { name: '베이지안 컬', target: '이두 장두', equip: 'cable', group: 'arms', region: 'biceps', iso: true, uni: true, inc: 1, detail: '장두', def: [4, 10, 15] },
  concentration_curl: { name: '컨센트레이션 컬', target: '이두', equip: 'dumbbell', group: 'arms', region: 'biceps', iso: true, uni: true, inc: 1, def: [4, 10, 15] },
  spider_curl: { name: '스파이더 컬', target: '이두 단두', equip: 'dumbbell', group: 'arms', region: 'biceps', iso: true, inc: 1, detail: '단두', def: [3, 10, 15] },
  reverse_curl: { name: '리버스 컬', target: '전완·상완요골근', equip: 'barbell', group: 'arms', region: 'none', iso: true, inc: 2.5, def: [3, 10, 15] },
  wrist_curl: { name: '리스트 컬', target: '전완', equip: 'dumbbell', group: 'arms', region: 'none', iso: true, inc: 1, def: [3, 15, 20] },
  skull_crusher: { name: '라잉 트라이셉스 익스텐션', target: '삼두 장두', equip: 'barbell', group: 'arms', region: 'triceps', iso: true, inc: 2.5, detail: '장두', def: [3, 8, 12] },
  rope_pushdown: { name: '로프 푸시다운', target: '삼두 외측두', equip: 'cable', group: 'arms', region: 'triceps', iso: true, inc: 2.5, detail: '외측두', def: [3, 10, 15] },
  db_kickback: { name: '덤벨 킥백', target: '삼두', equip: 'dumbbell', group: 'arms', region: 'triceps', iso: true, uni: true, inc: 1, def: [4, 12, 15] },
  close_grip_bench: { name: '클로즈그립 벤치프레스', target: '삼두·가슴', equip: 'barbell', group: 'arms', region: 'triceps', inc: 5, def: [3, 6, 10] },
  bench_dip: { name: '벤치 딥스', target: '삼두', equip: 'bodyweight', group: 'arms', region: 'triceps', iso: true, inc: 2.5, def: [3, 10, 15] },
  machine_tri_ext: { name: '트라이셉스 익스텐션 머신', target: '삼두', equip: 'machine', group: 'arms', region: 'triceps', iso: true, inc: 5, def: [3, 10, 15] },
  // ---- 하체 ----
  front_squat: { name: '프론트 스쿼트', target: '대퇴사두', equip: 'barbell', group: 'legs', region: 'quad', inc: 5, def: [3, 5, 8] },
  goblet_squat: { name: '고블릿 스쿼트', target: '대퇴사두·둔근', equip: 'dumbbell', group: 'legs', region: 'quad', inc: 2, def: [3, 8, 15] },
  smith_squat: { name: '스미스 스쿼트', target: '대퇴사두', equip: 'smith', group: 'legs', region: 'quad', inc: 5, def: [3, 6, 10] },
  belt_squat: { name: '벨트 스쿼트', target: '대퇴사두·둔근', equip: 'machine', group: 'legs', region: 'quad', inc: 5, def: [3, 8, 12] },
  v_squat: { name: '브이 스쿼트 머신', target: '대퇴사두', equip: 'machine', group: 'legs', region: 'quad', inc: 5, def: [3, 8, 12] },
  split_squat: { name: '스플릿 스쿼트', target: '대퇴사두·둔근', equip: 'dumbbell', group: 'legs', region: 'quad', uni: true, inc: 2, def: [4, 8, 12] },
  lateral_lunge: { name: '사이드 런지', target: '내전근·둔근', equip: 'dumbbell', group: 'legs', region: 'glute', uni: true, inc: 2, def: [4, 8, 12] },
  sumo_dl: { name: '스모 데드리프트', target: '둔근·내전근', equip: 'barbell', group: 'legs', region: 'glute', inc: 5, def: [3, 3, 6] },
  trap_bar_dl: { name: '트랩바 데드리프트', target: '하체 전체', equip: 'barbell', group: 'legs', region: 'none', inc: 5, def: [3, 3, 6] },
  good_morning: { name: '굿모닝', target: '햄스트링·척추기립근', equip: 'barbell', group: 'legs', region: 'ham', inc: 5, def: [3, 8, 12] },
  db_rdl: { name: '덤벨 RDL', target: '햄스트링·둔근', equip: 'dumbbell', group: 'legs', region: 'ham', inc: 2, def: [3, 8, 12] },
  glute_bridge: { name: '글루트 브릿지', target: '둔근', equip: 'bodyweight', group: 'legs', region: 'glute', iso: true, inc: 2.5, def: [3, 12, 20] },
  hip_thrust_machine: { name: '힙 쓰러스트 머신', target: '둔근', equip: 'machine', group: 'legs', region: 'glute', inc: 5, def: [3, 8, 12] },
  cable_kickback: { name: '케이블 킥백', target: '둔근', equip: 'cable', group: 'legs', region: 'glute', iso: true, uni: true, inc: 2.5, def: [4, 12, 20] },
  glute_kickback_machine: { name: '글루트 킥백 머신', target: '둔근', equip: 'machine', group: 'legs', region: 'glute', iso: true, uni: true, inc: 5, def: [4, 12, 20] },
  hip_add: { name: '힙 어덕션', target: '내전근', equip: 'machine', group: 'legs', region: 'none', iso: true, inc: 5, def: [3, 12, 20] },
  ghr: { name: '글루트 햄 레이즈 (GHR)', target: '햄스트링', equip: 'bodyweight', group: 'legs', region: 'ham', iso: true, inc: 2.5, def: [3, 6, 10] },
  standing_leg_curl: { name: '스탠딩 레그컬', target: '햄스트링', equip: 'machine', group: 'legs', region: 'ham', iso: true, uni: true, inc: 2.5, def: [4, 10, 15] },
  calf_standing: { name: '스탠딩 카프레이즈', target: '종아리', equip: 'machine', group: 'legs', region: 'none', iso: true, inc: 5, def: [3, 10, 15] },
  calf_seated: { name: '시티드 카프레이즈', target: '종아리 (가자미근)', equip: 'machine', group: 'legs', region: 'none', iso: true, inc: 5, def: [3, 12, 20] },
  calf_lp: { name: '레그프레스 카프레이즈', target: '종아리', equip: 'machine', group: 'legs', region: 'none', iso: true, inc: 10, def: [3, 12, 20] },
  tib_raise: { name: '티비알리스 레이즈', target: '정강이 앞', equip: 'bodyweight', group: 'legs', region: 'none', iso: true, inc: 2.5, def: [2, 15, 25] },
  // ---- 코어 ----
  sit_up: { name: '싯업', target: '복근', equip: 'bodyweight', group: 'core', region: 'core', iso: true, inc: 2.5, def: [3, 12, 20] },
  landmine_rot: { name: '랜드마인 로테이션', target: '옆구리·회전', equip: 'barbell', group: 'core', region: 'core', iso: true, inc: 2.5, detail: '옆구리', def: [3, 8, 12] },
  ab_crunch_machine: { name: '앱 크런치 머신', target: '복근', equip: 'machine', group: 'core', region: 'core', iso: true, inc: 5, def: [3, 10, 15] },
  // ---- 전신·기능 ----
  burpee: { name: '버피', target: '전신·심폐', equip: 'bodyweight', group: 'full', region: 'none', inc: 0, def: [3, 8, 15] },
  thruster: { name: '쓰러스터', target: '전신', equip: 'barbell', group: 'full', region: 'none', inc: 2.5, def: [3, 6, 10] },
  power_clean: { name: '파워 클린', target: '전신 파워', equip: 'barbell', group: 'full', region: 'none', power: true, inc: 5, def: [5, 2, 3] },
  kb_goblet: { name: '케틀벨 고블릿 스쿼트', target: '하체', equip: 'kettlebell', group: 'full', region: 'none', inc: 4, def: [3, 10, 15] },
  kb_clean: { name: '케틀벨 클린', target: '전신 파워', equip: 'kettlebell', group: 'full', region: 'none', uni: true, power: true, inc: 4, def: [6, 5, 8] },
  kb_snatch: { name: '케틀벨 스내치', target: '전신 파워', equip: 'kettlebell', group: 'full', region: 'none', uni: true, power: true, inc: 4, def: [6, 5, 8] },
  kb_windmill: { name: '케틀벨 윈드밀', target: '옆구리·어깨 안정', equip: 'kettlebell', group: 'full', region: 'none', uni: true, inc: 4, def: [4, 5, 8] },
  battle_rope: { name: '배틀 로프', target: '전신·심폐', equip: 'other', group: 'full', region: 'none', timed: true, iso: true, inc: 0, def: [4, 20, 30] },
  sled_push: { name: '썰매 밀기 (슬레드)', target: '하체·심폐', equip: 'other', group: 'full', region: 'none', inc: 10, def: [4, 1, 2], tip: '회 = 왕복 횟수, 무게 = 얹은 원판' },
  sled_pull: { name: '썰매 끌기', target: '후면 사슬·심폐', equip: 'other', group: 'full', region: 'none', inc: 10, def: [4, 1, 2], tip: '회 = 왕복 횟수, 무게 = 얹은 원판' },
  wall_ball: { name: '월볼', target: '하체·심폐', equip: 'ball', group: 'full', region: 'none', inc: 1, def: [3, 10, 15] },
  trx_row: { name: 'TRX 로우', target: '등', equip: 'bodyweight', group: 'full', region: 'back', inc: 0, def: [3, 10, 15] },
  // ---- 유산소 (분 단위) ----
  treadmill: { name: '러닝머신 달리기', target: '심폐', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 0.5, def: [1, 20, 30], tip: '무게 칸 = 속도(km/h)' },
  incline_walk: { name: '경사 걷기 (러닝머신)', target: '심폐·둔근', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 20, 30], tip: '무게 칸 = 경사(%). 손잡이를 잡지 않기' },
  bike: { name: '실내 자전거', target: '심폐', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 20, 30], tip: '무게 칸 = 레벨' },
  rowing: { name: '로잉 머신', target: '심폐·등', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 10, 20], tip: '무게 칸 = 저항 레벨' },
  stairmaster: { name: '천국의 계단 (스텝밀)', target: '심폐·하체', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 10, 20], tip: '무게 칸 = 레벨' },
  elliptical: { name: '일립티컬', target: '심폐', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 20, 30], tip: '무게 칸 = 레벨' },
  assault_bike: { name: '에어바이크', target: '심폐·전신', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 5, 15], tip: '인터벌: 20초 전력 / 40초 천천히' },
  ski_erg: { name: '스키에르그', target: '심폐·상체', equip: 'cardio', group: 'cardio', region: 'none', cardio: true, iso: true, inc: 1, def: [1, 5, 15], tip: '무게 칸 = 저항 레벨' },
  // ---- 가동성·스트레칭 (초 단위) ----
  wgs: { name: '월드 그레이티스트 스트레치', target: '고관절·흉추', equip: 'bodyweight', group: 'mobility', region: 'none', uni: true, inc: 0, def: [2, 4, 6] },
  hip_9090: { name: '90/90 고관절 스트레치', target: '고관절 회전', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, uni: true, inc: 0, def: [2, 30, 45] },
  couch_stretch: { name: '카우치 스트레치', target: '고관절 앞쪽·대퇴직근', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, uni: true, inc: 0, def: [2, 30, 60] },
  pigeon: { name: '피전 스트레치', target: '둔근', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, uni: true, inc: 0, def: [2, 30, 60] },
  ham_stretch: { name: '햄스트링 스트레칭', target: '햄스트링', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, uni: true, inc: 0, def: [2, 30, 45] },
  pec_stretch: { name: '가슴 스트레칭 (문틀)', target: '가슴·어깨 앞', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, uni: true, inc: 0, def: [2, 30, 45] },
  lat_stretch: { name: '광배 스트레칭', target: '광배', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, uni: true, inc: 0, def: [2, 30, 45] },
  open_book: { name: '흉추 회전 (오픈북)', target: '흉추', equip: 'bodyweight', group: 'mobility', region: 'none', uni: true, iso: true, inc: 0, def: [2, 8, 10] },
  cat_cow: { name: '캣카우', target: '척추 가동성', equip: 'bodyweight', group: 'mobility', region: 'none', iso: true, inc: 0, def: [2, 8, 12] },
  cossack: { name: '코사크 스쿼트', target: '고관절·내전근', equip: 'bodyweight', group: 'mobility', region: 'none', iso: true, inc: 2, def: [2, 6, 10] },
  shoulder_dislocate: { name: '숄더 디스로케이트', target: '어깨 가동성', equip: 'band', group: 'mobility', region: 'none', iso: true, inc: 0, def: [2, 10, 15] },
  ankle_mob: { name: '발목 가동성 (무릎 벽 대기)', target: '발목', equip: 'bodyweight', group: 'mobility', region: 'none', uni: true, iso: true, inc: 0, def: [2, 10, 15] },
  deep_squat_hold: { name: '딥 스쿼트 홀드', target: '고관절·발목', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, inc: 0, def: [2, 30, 60] },
  dead_hang: { name: '데드행 (매달리기)', target: '어깨·악력', equip: 'bodyweight', group: 'mobility', region: 'none', timed: true, iso: true, inc: 0, def: [2, 30, 45] },
  foam_roll: { name: '폼롤러', target: '근막 이완', equip: 'other', group: 'mobility', region: 'none', timed: true, iso: true, inc: 0, def: [1, 60, 120] },
  // ---- 운동능력 (파워 블록용): 증량 제안 없음, 속도가 목적 ----
  dyn_warmup: { name: '동적 워밍업', target: '관절·체온 올리기', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, cue: '가볍게 시작해 점점 크게 · 몸에 열이 오르면 끝', def: [1, 180, 240], tip: '제자리 가볍게 뛰기 → 스쿼트 → 런지 → 고관절·팔 돌리기. 점프 전에 꼭' },
  box_jump: { name: '박스 점프', target: '수직 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 3, 3], tip: '무릎이 살짝 굽는 정도로 조용히 착지, 내려올 땐 걸어서' },
  tuck_jump: { name: '무릎 당겨 점프', target: '수직 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 3, 5], tip: '제자리에서 높이 뛰며 무릎을 가슴으로, 착지는 부드럽게' },
  jump_squat: { name: '점프 스쿼트', target: '수직 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 3, 5], tip: '맨몸 또는 가벼운 덤벨, 매번 최대 높이' },
  broad_jump: { name: '제자리 멀리뛰기', target: '수평 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 3, 3], tip: '팔을 크게 휘두르고, 착지 후 2초 버티기' },
  sl_broad_jump: { name: '한발 멀리뛰기', target: '수평 파워·균형', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, uni: true, def: [4, 3, 3], tip: '한발로 뛰고 같은 발로 착지해 2초 멈춤' },
  lateral_bound: { name: '래터럴 바운드', target: '측면 파워·균형', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, uni: true, def: [6, 3, 4], tip: '옆으로 멀리 뛰어 한발로 착지, 1~2초 버티기' },
  sl_hop_stick: { name: '한발 홉 & 버티기', target: '착지 안정·균형', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, uni: true, def: [4, 3, 4], tip: '한발로 앞으로 뛰어 착지, 무릎이 안으로 안 모이게 2초 멈춤' },
  split_jump: { name: '스플릿 점프', target: '다리 교차 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 6, 8], tip: '런지 자세에서 뛰어 공중에서 다리 바꾸기, 좌우 합쳐 세기' },
  kb_swing: { name: '케틀벨 스윙', target: '힙 힌지 파워', equip: 'kettlebell', group: 'athletic', region: 'none', power: true, inc: 4, def: [3, 8, 12], tip: '팔이 아니라 엉덩이를 튕겨서, 덤벨로도 가능' },
  plyo_pushup: { name: '플라이오 푸쉬업', target: '상체 밀기 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 3, 5], tip: '손이 바닥에서 뜰 만큼 빠르게, 팔꿈치 살짝 굽혀 착지' },
  plyo_pushup_incline: { name: '플라이오 푸쉬업 (벤치 짚고)', target: '상체 밀기 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 4, 6], tip: '손을 벤치에 짚어 쉬운 버전, 바닥 버전 전 단계' },
  mb_chest_pass: { name: '메디신볼 체스트 패스', target: '상체 밀기 파워', equip: 'ball', group: 'athletic', region: 'none', power: true, inc: 1, def: [3, 5, 5], tip: '벽에 가슴 앞에서 최대 속도로 밀어 던지기' },
  mb_slam: { name: '메디신볼 슬램', target: '전신 당겨 내리기', equip: 'ball', group: 'athletic', region: 'none', power: true, inc: 2, def: [3, 5, 5], tip: '튀지 않는 공, 머리 위로 뻗었다 몸 전체로 내리꽂기' },
  mb_overhead_throw: { name: '메디신볼 오버헤드 던지기', target: '후면 사슬 파워', equip: 'ball', group: 'athletic', region: 'none', power: true, inc: 1, def: [3, 4, 5], tip: '스쿼트 자세에서 엉덩이를 펴며 뒤로 높이 던지기' },
  mb_rot_throw: { name: '메디신볼 회전 던지기', target: '회전 파워', equip: 'ball', group: 'athletic', region: 'none', power: true, inc: 1, uni: true, def: [6, 4, 5], tip: '골반 → 몸통 → 팔 순서로 벽에 던지기. 펀치와 같은 순서' },
  landmine_punch: { name: '랜드마인 펀치', target: '회전·밀기 파워', equip: 'barbell', group: 'athletic', region: 'none', power: true, inc: 2.5, uni: true, def: [6, 4, 6], tip: '뒷발을 돌리며 바를 앞으로 밀기, 가벼운 무게' },
  explosive_inv_row: { name: '폭발 인버티드 로우', target: '상체 당기기 파워', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 4, 6], tip: '낮은 바 아래에서 가슴을 순간적으로 바에 당기기' },
  sprint: { name: '짧은 스프린트 (10~20m)', target: '가속·스피드', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 2, 2], tip: '회 = 달린 횟수. 매번 전력, 돌아올 땐 걸어서' },
  shuttle: { name: '셔틀런 (5-10-5)', target: '방향 전환·민첩', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, def: [3, 2, 2], tip: '회 = 달린 횟수. 옆 5m → 반대 10m → 5m, 꺾을 때 낮게' },
  side_shuffle: { name: '사이드 셔플', target: '좌우 민첩', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, def: [3, 10, 15], tip: '낮은 자세로 좌우 빠르게, 발이 붙지 않게' },
  line_hops: { name: '라인 홉 (앞뒤·좌우)', target: '발 빠르기·협응', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, def: [3, 15, 20], tip: '바닥 선을 두고 앞뒤 → 좌우 → 한발로, 최대한 빠르게' },
  reaction_ball: { name: '벽 공 튕겨 잡기', target: '반응속도·눈손 협응', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, def: [3, 30, 30], tip: '테니스공을 벽에 던져 반대손으로 받기, 거리를 점점 좁히기' },
  bear_crawl: { name: '베어 크롤', target: '반대 손발 협응', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, def: [3, 20, 30], tip: '무릎은 바닥에서 한 뼘, 반대 손발을 같이 움직이기' },
  jump_rope: { name: '줄넘기', target: '리듬·협응·심폐', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, def: [3, 45, 60], tip: '손목으로 돌리고 발끝으로 가볍게' },
  shadow_box: { name: '섀도복싱', target: '협응·풋워크', equip: 'bodyweight', group: 'athletic', region: 'none', power: true, inc: 2.5, timed: true, iso: true, def: [2, 90, 120], tip: '가드 유지, 콤비네이션 후 반드시 빠지거나 각도 틀기' },
  sl_rdl: { name: '한발 RDL', target: '균형·햄스트링', equip: 'dumbbell', group: 'athletic', region: 'none', power: true, inc: 2, uni: true, def: [4, 6, 8], tip: '골반이 돌아가지 않게 수평, 가벼운 무게로' },
  tgu: { name: '터키시 겟업', target: '전신 안정·협응', equip: 'dumbbell', group: 'athletic', region: 'none', power: true, inc: 2, uni: true, def: [4, 1, 2], tip: '팔을 끝까지 하늘로 고정하고 천천히 일어나기' },
  plank: { name: '플랭크', target: '복근 전체', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', timed: true, def: [3, 30, 60], tip: '엉덩이에 힘을 주고 갈비뼈를 내리기' },
  side_plank: { name: '사이드 플랭크', target: '복사근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '옆구리', timed: true, uni: true, def: [4, 20, 45] },
  hollow_hold: { name: '할로우 홀드', target: '복근 전체', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', timed: true, def: [3, 20, 40], tip: '허리를 바닥에 붙인 채 팔다리를 뻗기' },
  l_sit: { name: 'L-싯', target: '복근·고관절 굴곡근', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '하복부', timed: true, def: [3, 10, 30] },
  bird_dog: { name: '버드독', target: '코어 안정', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', uni: true, def: [4, 8, 12], tip: '골반이 돌아가지 않게 천천히' },
  mountain_climber: { name: '마운틴 클라이머', target: '복근·심폐', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', timed: true, def: [3, 20, 40] },
  dragon_flag: { name: '드래곤 플래그', target: '복근 전체', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', def: [3, 4, 8], tip: '내려갈 때 천천히(편심)부터 연습' },
  stir_pot: { name: '스터 더 팟', target: '코어 안정', equip: 'bodyweight', group: 'core', iso: true, inc: 2.5, region: 'core', def: [3, 8, 12], tip: '양 방향 합쳐서 횟수 세기' },
  pallof: { name: '팔로프 프레스', target: '회전 버티기', equip: 'cable', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '옆구리', uni: true, def: [4, 10, 15], tip: '몸통이 케이블 쪽으로 돌아가지 않게 버티기' },
  woodchop: { name: '케이블 우드찹', target: '복사근', equip: 'cable', group: 'core', iso: true, inc: 2.5, region: 'core', detail: '옆구리', uni: true, def: [4, 10, 15] },
  suitcase_carry: { name: '수트케이스 캐리', target: '옆구리 버티기·악력', equip: 'dumbbell', group: 'core', iso: true, inc: 2, region: 'core', detail: '옆구리', timed: true, uni: true, def: [4, 20, 40], tip: '한 손에 들고 몸이 기울지 않게 걷기' },
  farmer_carry: { name: '파머스 워크', target: '악력·코어', equip: 'dumbbell', group: 'core', iso: true, inc: 2, region: 'core', timed: true, def: [3, 30, 45], tip: '어깨를 내리고 짧은 보폭으로 걷기' },

  deadlift: { name: '데드리프트', target: '둔근·햄·기립근', equip: 'barbell', group: 'legs', fixed: true, inc: 5, tip: '스트랩 권장', region: 'glute', def: [3, 3, 5] },
  bulgarian: { name: '불가리안 스플릿 스쿼트', target: '대퇴사두·둔근', equip: 'dumbbell', group: 'legs', inc: 2, region: 'glute', uni: true },
  rev_lunge: { name: '리버스 런지', target: '대퇴사두·둔근', equip: 'dumbbell', group: 'legs', inc: 2, region: 'glute' },
  walk_lunge: { name: '워킹 런지', target: '대퇴사두·둔근', equip: 'dumbbell', group: 'legs', inc: 2, region: 'glute' },
  neutral_pu: { name: '뉴트럴그립 턱걸이', target: '광배', equip: 'bodyweight', group: 'back', inc: 2.5, region: 'back', def: [3, 6, 10] },
  neutral_pd: { name: '뉴트럴그립 랫풀다운', target: '광배', equip: 'cable', group: 'back', inc: 5, region: 'back' },
  oa_db_row: { name: '원암 덤벨로우', target: '광배', equip: 'dumbbell', group: 'back', inc: 2, region: 'back', uni: true },
  meadows: { name: '메도우스 로우', target: '광배', equip: 'barbell', group: 'back', inc: 2.5, region: 'back', uni: true },
  seal_row: { name: '실 로우', target: '등 두께', equip: 'barbell', group: 'back', inc: 5, region: 'back' },
  rdl: { name: '루마니안 데드리프트', target: '햄스트링·둔근', equip: 'barbell', group: 'legs', inc: 5, region: 'ham', tip: '무릎은 살짝만 굽히고 엉덩이를 뒤로 빼며 내리기', def: [3, 6, 10] },
  hip_thrust: { name: '힙 쓰러스트', target: '둔근', equip: 'barbell', group: 'legs', inc: 5, region: 'glute', tip: '턱 당기고 갈비뼈 내린 채 엉덩이로 밀어 올리기', def: [3, 8, 12] },
  back_ext: { name: '45° 백익스텐션', target: '둔근·햄', equip: 'bodyweight', group: 'legs', inc: 5, region: 'glute', detail: '상부', tip: '등을 살짝 말고 발끝을 바깥으로 → 둔근' },
  db_ohp: { name: '덤벨 숄더프레스', target: '어깨 전면·측면', equip: 'dumbbell', group: 'shoulder', inc: 2, region: 'shoulder', details: ['전면', '측면'], detail: '전면' },
  machine_ohp: { name: '머신 숄더프레스', target: '어깨 전면·측면', equip: 'machine', group: 'shoulder', inc: 5, region: 'shoulder', details: ['전면', '측면'], detail: '전면' },
  pec_deck: { name: '펙덱 플라이', target: '가슴', equip: 'machine', group: 'chest', iso: true, inc: 5, region: 'chest' },
};

// 기본 루틴 (한 그룹에 종목이 2개 이상이면 슈퍼세트 = 번갈아)
// alts: 종목 변경에서 고를 수 있는 대체 종목 / memo: 이 칸의 메모
export const DEFAULT_ROUTINE = {
  version: 2,
  days: [
    {
      key: 'A', title: '상체 1', sub: '벤치 + 등',
      groups: [
        [{ id: 'A1', ex: 'bench', sets: 4, lo: 4, hi: 8 }],
        [
          { id: 'A2', ex: 'pullup_w', sets: 3, lo: 5, hi: 8, alts: ['neutral_pu', 'lat_pd'], memo: '가슴을 바에 붙인다는 느낌, 팔꿈치는 옆구리로' },
          { id: 'A3', ex: 'incline_db', sets: 3, lo: 8, hi: 12, alts: ['incline_bb', 'incline_machine'] },
        ],
        [
          { id: 'A4', ex: 'bb_row', sets: 3, lo: 6, hi: 10, alts: ['cs_row', 'tbar_row', 'seal_row'], memo: '팔꿈치 붙여 배꼽 아래로 → 광배 하부 · 45° 벌리면 → 후면 어깨' },
          { id: 'A5', ex: 'lat_raise', sets: 3, lo: 12, hi: 20, alts: ['cable_lat_raise', 'machine_lat_raise', 'lying_lat_raise'] },
        ],
        [
          { id: 'A6', ex: 'incline_curl', sets: 2, lo: 10, hi: 15, alts: ['preacher_curl', 'machine_curl'] },
          { id: 'A7', ex: 'pushdown', sets: 2, lo: 10, hi: 15, alts: ['oa_cable_ext'] },
        ],
        [{ id: 'A8', ex: 'cable_crunch', sets: 3, lo: 10, hi: 15, alts: ['machine_crunch', 'decline_situp'] }],
      ],
    },
    {
      key: 'B', title: '하체 1', sub: '스쿼트',
      groups: [
        [{ id: 'B1', ex: 'squat', sets: 4, lo: 4, hi: 6 }],
        [{ id: 'B2', ex: 'leg_press', sets: 3, lo: 8, hi: 12, alts: ['leg_ext', 'hack_squat', 'pendulum', 'sissy', 'rev_nordic'], memo: '대퇴사두 위쪽 집중 → 레그 익스텐션으로 변경' }],
        [
          { id: 'B3', ex: 'seated_curl', sets: 3, lo: 10, hi: 15, alts: ['lying_curl', 'nordic'] },
          { id: 'B4', ex: 'rear_fly', sets: 3, lo: 12, hi: 20, alts: ['face_pull', 'rev_pecdeck', 'lat_raise'], badge: 'change', memo: '원래 사이드 레터럴 3×12~20 · 종목 변경에서 되돌리기 가능' },
        ],
        [
          { id: 'B5', ex: 'hlr', sets: 3, lo: 8, hi: 15, alts: ['captain', 'rev_crunch'] },
          { id: 'B6', ex: 'hip_abd', sets: 3, lo: 12, hi: 20, alts: ['cable_abd', 'step_up'] },
        ],
      ],
    },
    {
      key: 'C', title: '상체 2', sub: '어깨 + 등',
      groups: [
        [{ id: 'C1', ex: 'ohp', sets: 4, lo: 5, hi: 10 }],
        [
          { id: 'C2', ex: 'lat_pd', sets: 3, lo: 8, hi: 12, alts: ['hk_oa_pd', 'crossbody_pd', 'oa_cable_pd', 'machine_pd', 'oa_machine_pd'], memo: '광배 하부 집중 → 하프닐링 원암 풀다운으로 변경' },
          { id: 'C3', ex: 'dips', sets: 3, lo: 6, hi: 10, alts: ['incline_machine'] },
        ],
        [
          { id: 'C4', ex: 'seated_row', sets: 3, lo: 8, hi: 12, alts: ['straight_pd', 'cable_pullover', 'db_pullover', 'machine_row', 'tbar_row', 'cs_row'], memo: '광배 하부 집중 → 스트레이트암 풀다운으로 변경' },
          { id: 'C5', ex: 'cable_lat_raise', sets: 3, lo: 12, hi: 20, alts: ['lat_raise', 'machine_lat_raise', 'lying_lat_raise'] },
        ],
        [
          { id: 'C6', ex: 'hammer', sets: 2, lo: 10, hi: 15, alts: ['rope_hammer', 'crossbody_curl'] },
          { id: 'C7', ex: 'oh_ext', sets: 2, lo: 10, hi: 15, alts: ['db_oh_ext'] },
        ],
        [{ id: 'C8', ex: 'ab_rollout', sets: 3, lo: 8, hi: 12, alts: ['body_saw', 'dead_bug'] }],
      ],
    },
    {
      key: 'D', title: '하체 2', sub: '데드리프트 + 등',
      groups: [
        [{ id: 'D1', ex: 'deadlift', sets: 3, lo: 3, hi: 5 }],
        [{ id: 'D2', ex: 'bulgarian', sets: 3, lo: 8, hi: 12, alts: ['rev_lunge', 'walk_lunge', 'step_up'], memo: '상체를 살짝 앞으로 숙이면 → 둔근 자극↑' }],
        [
          { id: 'D3', ex: 'neutral_pu', sets: 3, lo: 8, hi: 12, alts: ['neutral_pd', 'hk_oa_pd'] },
          { id: 'D4', ex: 'rear_fly', sets: 3, lo: 12, hi: 20, alts: ['face_pull', 'rev_pecdeck'] },
        ],
        [
          { id: 'D5', ex: 'oa_db_row', sets: 3, lo: 8, hi: 12, alts: ['meadows', 'seal_row'], memo: '위로 말고 뒤로 호를 그리며 엉덩이 쪽으로 → 광배 하부' },
          { id: 'D6', ex: 'cable_crunch', sets: 3, lo: 10, hi: 15, alts: ['machine_crunch', 'decline_situp'] },
        ],
      ],
    },
  ],
  customExercises: {},
};

// 처음 실행할 때 쓰는 기본 설정 (저장된 설정이 있으면 그 값이 우선)
export const DEFAULT_SETTINGS = {
  schemaVersion: SCHEMA_VERSION,
  nextDay: 'A',
  week: null,            // 이번 주차 계획 { no, startedAt, items: [{ u, key, done }] }
  gymId: '',
  rest: { main: 180, normal: 120, iso: 90, superset: 75 },
  sound: true,
  soundPreset: 'melody', // melody | bell | bright
  preAlert: 10,          // 휴식 끝 몇 초 전에 예고음 (0 = 끄기)
  flash: true,
  autoAdjust: true,     // 목표 횟수 미달/초과 시 다음 세트 무게 자동 조절
  iosTimer: false,       // 세트 체크 때 아이폰 단축어 실행
  iosMode: 'timer',      // timer: 시계 타이머 / notify: 대기 후 알림 2번 (실험)
  iosTimerName: '휴식타이머',
  iosNotifyName: '휴식알림',
  shortcutLinkTimer: '', // 단축어 iCloud 링크 (설정에서 붙여넣기, 비우면 아래 SHORTCUT_LINKS 사용)
  shortcutLinkNotify: '',
  bgSound: false,        // 휴식 소리 트랙 (잠금 화면에서도 울리게, 실험)
  bgMix: false,          // 다른 음악과 섞어서 재생 시도
  soundMix: 'mix',       // 알림음과 음악: mix(같이) · duck(잠깐 줄이기) · solo(멈추기)
  theme: 'auto',         // auto(폰 설정 따라) | light | dark
  bodyweight: 0,         // 체중(kg): 맨몸 종목 1RM 계산용, 0이면 사용 안 함
  barWeight: 20,
  minPlate: 2.5,
};

// 배포용 단축어 iCloud 링크: 여기에 넣어두면 모든 사용자에게 '단축어 바로 추가' 버튼이 생김
// (단축어 앱 → 단축어 길게 누르기 → 공유 → iCloud 링크 복사)
export const SHORTCUT_LINKS = {
  timer: '',
  notify: '',
};

export const SOUND_PRESETS = {
  melody: '산뜻한 선율',
  bell: '맑은 종소리',
  bright: '또렷한 띠리링',
};

export const BADGE_LABEL = { change: '변경', focus: '집중', add: '추가' };

// 날짜 색 (현재 디자인은 CSS에서 하나의 포인트 색으로 통일하며, 값은 호환용으로 유지)
export const DAY_PALETTE = [
  { head: '#cfe0f7', deep: '#4f7cc4', headD: '#24324a', deepD: '#9dbdf2' },
  { head: '#c9ecdc', deep: '#3e9b78', headD: '#1f3a31', deepD: '#7fd3b0' },
  { head: '#dcd6f7', deep: '#7466c9', headD: '#2d2a48', deepD: '#b3a8f2' },
  { head: '#c6e7ea', deep: '#3b8f9b', headD: '#1d393c', deepD: '#82cdd6' },
  { head: '#ffe3d3', deep: '#d0703f', headD: '#43301f', deepD: '#f2b48a' },
  { head: '#ffdfe8', deep: '#c9567b', headD: '#45263a', deepD: '#f2a0bd' },
];
