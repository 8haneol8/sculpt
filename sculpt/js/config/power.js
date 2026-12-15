// =============================================================
// 파워·운동능력 블록 (주차 순서와 별개, 아무 때나 15분)
// 목표: 범용 운동신경 → 방향(수직·수평·측면·회전)과 능력(파워·스피드·민첩·
// 반응·균형·협응)을 블록마다 다르게 돌려서 같은 자극에 익숙해지지 않게.
// 각 칸의 alts = 장비가 없거나 변화를 주고 싶을 때 바꿀 종목
// =============================================================

const W = { ex: 'dyn_warmup', sets: 1, lo: 180, hi: 240, alts: [] };

export const POWER_BLOCKS = [
  {
    key: 'P1', title: '수직 · 밀기', sub: '위로 뛰기 · 밀어내기 · 한발 착지',
    groups: [
      [W],
      [{ ex: 'box_jump', sets: 3, lo: 3, hi: 3, alts: ['tuck_jump', 'jump_squat'] }],
      [{ ex: 'plyo_pushup', sets: 3, lo: 3, hi: 5, alts: ['plyo_pushup_incline', 'mb_chest_pass'] }],
      [{ ex: 'sl_hop_stick', sets: 4, lo: 3, hi: 4, alts: ['sl_broad_jump'] }],
      [{ ex: 'jump_rope', sets: 3, lo: 45, hi: 60, alts: ['line_hops'], pattern: true }],
    ],
  },
  {
    key: 'P2', title: '수평 · 당기기', sub: '앞으로 뛰기 · 내리꽂기 · 가속',
    groups: [
      [W],
      [{ ex: 'broad_jump', sets: 3, lo: 3, hi: 3, alts: ['sl_broad_jump', 'kb_swing'] }],
      [{ ex: 'mb_slam', sets: 3, lo: 5, hi: 5, alts: ['explosive_inv_row', 'mb_overhead_throw'] }],
      [{ ex: 'sprint', sets: 3, lo: 2, hi: 2, alts: ['shuttle'] }],
      [{ ex: 'bear_crawl', sets: 3, lo: 20, hi: 30, alts: ['jump_rope'] }],
    ],
  },
  {
    key: 'P3', title: '측면 · 회전', sub: '옆으로 뛰기 · 몸통 회전 · 반응',
    groups: [
      [W],
      [{ ex: 'lateral_bound', sets: 6, lo: 3, hi: 4, alts: ['side_shuffle'] }],
      [{ ex: 'mb_rot_throw', sets: 6, lo: 4, hi: 5, alts: ['landmine_punch'] }],
      [{ ex: 'reaction_ball', sets: 3, lo: 30, hi: 30, alts: ['shuttle', 'side_shuffle'] }],
      [{ ex: 'shadow_box', sets: 2, lo: 90, hi: 120, alts: ['jump_rope'], pattern: true }],
    ],
  },
  {
    key: 'P4', title: '균형 · 협응', sub: '다리 교차 · 한발 버티기 · 전신 연결',
    groups: [
      [W],
      [{ ex: 'split_jump', sets: 3, lo: 6, hi: 8, alts: ['tuck_jump'] }],
      [{ ex: 'sl_rdl', sets: 4, lo: 6, hi: 8, alts: ['sl_hop_stick'] }],
      [{ ex: 'tgu', sets: 4, lo: 1, hi: 2, alts: ['bear_crawl'] }],
      [{ ex: 'line_hops', sets: 3, lo: 15, hi: 20, alts: ['jump_rope'], pattern: true }],
    ],
  },
];

// 협응 종목은 매번 패턴을 바꿔서 (같은 동작 반복 = 금방 정체)
export const PATTERNS = {
  jump_rope: ['기본 뛰기 → 한발씩 번갈아', '좌우 스키 뛰기', '앞뒤 뛰기', '하이니 (무릎 높이)', '엇갈려 뛰기 (크로스)', '리듬 바꾸기: 느리게 2 · 빠르게 4', '복싱 스텝: 앞뒤로 체중 옮기며', '이단뛰기 시도'],
  line_hops: ['앞뒤 두 발', '좌우 두 발', '앞뒤 한발씩', '좌우 한발씩', '네모 그리기 (앞→옆→뒤→옆)', '지그재그 (선을 따라 전진)'],
  shadow_box: ['잽 · 원투만, 스텝 인·아웃', '원투 후 피벗으로 각도 틀기', '슬립 → 카운터', '바디-헤드 레벨 체인지', '가드 내리지 않고 3연타 → 빠지기', '자유 라운드: 한 라운드 안에 처음 써보는 콤비 하나'],
};
