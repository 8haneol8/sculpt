// =============================================================
// 루틴 공유 양식: gym-routine-v1 (JSON)
// 다른 AI(ChatGPT, Gemini 등)에게 이 양식으로 루틴을 만들어 달라고 한 뒤
// 결과를 그대로 붙여넣으면 불러올 수 있게 함
// =============================================================
import { EXERCISES, MUSCLE_GROUPS, EQUIP_LABEL } from '../config/routine.js';
import { normalizeRoutine } from './routine.js';
import { getExercise } from './catalog.js';

export const FORMAT_ID = 'gym-routine-v1';

const GROUP_BY_LABEL = Object.fromEntries(Object.entries(MUSCLE_GROUPS).map(([k, g]) => [g.label, k]));
Object.assign(GROUP_BY_LABEL, { 복근: 'core', 하체: 'legs', 다리: 'legs', 엉덩이: 'legs', 둔근: 'legs', 이두: 'arms', 삼두: 'arms', 전완: 'arms', 승모: 'back' });
const EQUIP_BY_LABEL = { 바벨: 'barbell', 덤벨: 'dumbbell', 머신: 'machine', 케이블: 'cable', 맨몸: 'bodyweight', 스미스: 'machine', 밴드: 'cable', 케틀벨: 'dumbbell' };
const REGION_BY_GROUP = { chest: 'chest', back: 'back', shoulder: 'shoulder', core: 'core' };

const norm = (s) => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[\s·\-_/]/g, '');

// 종목 이름 → id (기본 종목 + 나만의 종목)
function nameIndex(custom) {
  const idx = new Map();
  for (const [id, e] of Object.entries(EXERCISES)) idx.set(norm(e.name), id);
  for (const [id, e] of Object.entries(custom || {})) idx.set(norm(e.name), id);
  return idx;
}

function parseReps(v) {
  if (typeof v === 'number' && v > 0) return [Math.round(v), Math.round(v)];
  if (v && typeof v === 'object') {
    const lo = Number(v.min ?? v.lo), hi = Number(v.max ?? v.hi ?? lo);
    if (lo > 0) return [Math.round(lo), Math.round(Math.max(lo, hi))];
  }
  const nums = String(v ?? '').match(/\d+/g);
  if (nums && nums.length) {
    const lo = Number(nums[0]), hi = Number(nums[1] ?? nums[0]);
    return [Math.min(lo, hi), Math.max(lo, hi)];
  }
  return [8, 12];
}

// 붙여넣은 글에서 JSON만 꺼내기 (```json 코드블록, 앞뒤 설명 허용)
export function extractJSON(text) {
  const t = String(text || '').replace(/```(?:json)?/gi, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('JSON을 찾지 못했어요. { 로 시작해서 } 로 끝나는 내용을 붙여넣어 주세요.');
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch (e) {
    // 흔한 실수: 끝에 붙은 쉼표
    try { return JSON.parse(t.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1')); } catch (e2) { /* 아래로 */ }
    throw new Error('JSON 형식이 올바르지 않아요. AI에게 "JSON만 다시 출력해줘"라고 요청해보세요.');
  }
}

// 양식 → 앱 루틴
export function parseRoutineText(text, existingCustom = {}) {
  const data = extractJSON(text);
  const warnings = [];
  const daysIn = Array.isArray(data.days) ? data.days : Array.isArray(data) ? data : null;
  if (!daysIn || !daysIn.length) throw new Error('days(날짜 목록)가 비어 있어요.');
  const custom = { ...existingCustom };
  const idx = nameIndex(custom);
  const created = [];

  const resolve = (item) => {
    const raw = typeof item === 'string' ? { name: item } : item || {};
    if (raw.id && (EXERCISES[raw.id] || custom[raw.id])) return raw.id;
    const name = String(raw.name || '').trim();
    if (!name) return null;
    const hit = idx.get(norm(name));
    if (hit) return hit;
    const group = GROUP_BY_LABEL[String(raw.muscle || '').trim()] || 'etc';
    const equip = EQUIP_BY_LABEL[String(raw.equipment || '').trim()] || 'machine';
    const id = 'c_' + Math.random().toString(36).slice(2, 9);
    custom[id] = {
      name,
      target: String(raw.target || raw.muscle || MUSCLE_GROUPS[group].label).slice(0, 20),
      group,
      equip,
      region: REGION_BY_GROUP[group] || 'none',
      iso: !!raw.isolation,
      inc: equip === 'barbell' ? 5 : 2.5,
    };
    idx.set(norm(name), id);
    created.push(name);
    return id;
  };

  const days = [];
  daysIn.forEach((d, di) => {
    const key = String.fromCharCode(65 + di);
    const list = Array.isArray(d.exercises) ? d.exercises : [];
    const groups = [];
    let lastLabel = null;
    list.forEach((ex, ei) => {
      const id = resolve(ex);
      if (!id) { warnings.push(`${key}일 ${ei + 1}번째 종목에 이름이 없어서 건너뛰었어요.`); return; }
      const [lo, hi] = parseReps(ex.reps);
      const alts = (Array.isArray(ex.alternatives) ? ex.alternatives : []).map(resolve).filter((a) => a && a !== id);
      const slot = {
        id: `${key}${ei + 1}`,
        ex: id,
        sets: Math.max(1, Math.min(12, Math.round(Number(ex.sets) || 3))),
        lo, hi,
        alts,
        memo: String(ex.memo || ex.note || '').slice(0, 80),
      };
      const label = ex.superset !== undefined && ex.superset !== null && ex.superset !== false && ex.superset !== '' ? String(ex.superset) : null;
      if (label && label === lastLabel && groups.length) groups[groups.length - 1].push(slot);
      else groups.push([slot]);
      lastLabel = label;
    });
    days.push({ key, title: String(d.title || d.name || `${key}일`).slice(0, 20), sub: String(d.sub || d.description || '').slice(0, 30), groups });
  });
  if (days.length > 26) warnings.push('날짜는 26개까지만 불러와요.');
  if (created.length) warnings.push(`목록에 없는 종목 ${created.length}개는 '나만의 종목'으로 만들었어요: ${created.join(', ')}`);
  const routine = normalizeRoutine({ days: days.slice(0, 26), customExercises: custom });
  return { routine, warnings, name: String(data.name || '') };
}

// 앱 루틴 → 양식 (친구에게 루틴 공유용)
export function routineToFormat(routine, name = '내 루틴') {
  return {
    format: FORMAT_ID,
    name,
    days: routine.days.map((d) => ({
      title: d.title,
      sub: d.sub || undefined,
      exercises: d.groups.flatMap((g, gi) => g.map((s) => {
        const ex = getExercise(s.ex);
        const out = { name: ex.name, sets: s.sets, reps: s.lo === s.hi ? String(s.lo) : `${s.lo}-${s.hi}` };
        if (g.length > 1) out.superset = String(gi + 1);
        if (s.memo) out.memo = s.memo;
        if (s.alts && s.alts.length) out.alternatives = s.alts.map((a) => getExercise(a).name);
        out.muscle = MUSCLE_GROUPS[ex.group] ? MUSCLE_GROUPS[ex.group].label : '기타';
        out.equipment = (EQUIP_LABEL[ex.equip] || '머신').replace('(+중량)', '');
        return out;
      })),
    })),
  };
}

export const FORMAT_EXAMPLE = {
  format: FORMAT_ID,
  name: '주 3회 전신 루틴',
  days: [
    {
      title: '전신 A',
      sub: '스쿼트 중심',
      exercises: [
        { name: '백스쿼트', sets: 3, reps: '6-10', muscle: '하체', equipment: '바벨' },
        { name: '벤치프레스', sets: 3, reps: '8-12', superset: '1', muscle: '가슴', equipment: '바벨' },
        { name: '랫풀다운', sets: 3, reps: '8-12', superset: '1', muscle: '등', equipment: '케이블', alternatives: ['원암 덤벨로우'] },
        { name: '사이드 레터럴', sets: 3, reps: '12-20', muscle: '어깨', equipment: '덤벨', memo: '반동 없이 천천히' },
      ],
    },
  ],
};

// 다른 AI에 그대로 붙여넣는 요청문
export function aiPrompt() {
  const names = Object.values(EXERCISES).map((e) => e.name).join(', ');
  return `아래 양식(JSON)으로 내 헬스 운동 루틴을 만들어줘. 설명 없이 JSON만 출력해줘.

[내 정보]
- 목표: (예: 근육량 증가 / 체지방 감량 / 체력)
- 주당 운동 횟수: (예: 주 3회)
- 1회 운동 시간: (예: 60분)
- 운동 경력: (예: 처음 / 6개월 / 2년)
- 피해야 할 동작이나 아픈 부위: (없으면 "없음")

[양식 규칙]
- format은 "${FORMAT_ID}"로 고정
- days: 운동하는 날을 순서대로 하나씩 (title: 날 이름, sub: 짧은 설명)
- exercises: 그날 하는 종목을 순서대로
  - name: 한국어 종목 이름
  - sets: 세트 수 (숫자)
  - reps: 횟수 범위 문자열 (예: "8-12")
  - superset: 번갈아 하는 종목끼리 같은 값 (예: "1"), 아니면 생략
  - muscle: 등 / 어깨 / 가슴 / 하체 / 코어 / 팔 / 전신 / 기타 중 하나
  - equipment: 바벨 / 덤벨 / 머신 / 케이블 / 맨몸 중 하나
  - memo: 자세 포인트 (선택)
  - alternatives: 대신 할 수 있는 종목 이름 배열 (선택)
- 가능하면 아래 이름을 그대로 써줘: ${names}

[예시]
${JSON.stringify(FORMAT_EXAMPLE, null, 2)}`;
}
