export interface CharacterDetailGroupDef {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
}

export interface CharacterDetailFieldDef {
  id: string;
  groupId: string;
  label: string;
  description: string;
  placeholder: string;
  inputType?: 'textarea' | 'select' | 'birthDeath' | 'genderSelect';
  options?: { value: string; label: string }[];
}

export const MBTI_OPTIONS: { value: string; label: string }[] = [
  { value: 'INTJ', label: 'INTJ' },
  { value: 'INTP', label: 'INTP' },
  { value: 'ENTJ', label: 'ENTJ' },
  { value: 'ENTP', label: 'ENTP' },
  { value: 'INFJ', label: 'INFJ' },
  { value: 'INFP', label: 'INFP' },
  { value: 'ENFJ', label: 'ENFJ' },
  { value: 'ENFP', label: 'ENFP' },
  { value: 'ISTJ', label: 'ISTJ' },
  { value: 'ISFJ', label: 'ISFJ' },
  { value: 'ESTJ', label: 'ESTJ' },
  { value: 'ESFJ', label: 'ESFJ' },
  { value: 'ISTP', label: 'ISTP' },
  { value: 'ISFP', label: 'ISFP' },
  { value: 'ESTP', label: 'ESTP' },
  { value: 'ESFP', label: 'ESFP' },
];

export const ENNEAGRAM_OPTIONS: { value: string; label: string }[] = [
  { value: '1', label: '1 改革者' },
  { value: '1w9', label: '1w9' },
  { value: '1w2', label: '1w2' },
  { value: '2', label: '2 助人者' },
  { value: '2w1', label: '2w1' },
  { value: '2w3', label: '2w3' },
  { value: '3', label: '3 成就者' },
  { value: '3w2', label: '3w2' },
  { value: '3w4', label: '3w4' },
  { value: '4', label: '4 個人主義者' },
  { value: '4w3', label: '4w3' },
  { value: '4w5', label: '4w5' },
  { value: '5', label: '5 調查者' },
  { value: '5w4', label: '5w4' },
  { value: '5w6', label: '5w6' },
  { value: '6', label: '6 忠誠者' },
  { value: '6w5', label: '6w5' },
  { value: '6w7', label: '6w7' },
  { value: '7', label: '7 熱情者' },
  { value: '7w6', label: '7w6' },
  { value: '7w8', label: '7w8' },
  { value: '8', label: '8 挑戰者' },
  { value: '8w7', label: '8w7' },
  { value: '8w9', label: '8w9' },
  { value: '9', label: '9 和平者' },
  { value: '9w8', label: '9w8' },
  { value: '9w1', label: '9w1' },
];

export const CHARACTER_DETAIL_GROUPS: CharacterDetailGroupDef[] = [
  {
    id: 'basic-info',
    title: '基本資料',
    description: '角色的出身、身分與外在形象。',
  },
  {
    id: 'personality',
    title: '性格',
    description: '角色的個性特質、偏好與行為習慣。',
  },
];

export const CHARACTER_DETAIL_FIELDS: CharacterDetailFieldDef[] = [
  {
    id: 'gender',
    groupId: 'basic-info',
    label: '性別',
    description: '',
    placeholder: '',
    inputType: 'genderSelect',
  },
  {
    id: 'occupation',
    groupId: 'basic-info',
    label: '身分/職業',
    description: '',
    placeholder: '流亡王子、軍人',
  },
  {
    id: 'nationality',
    groupId: 'basic-info',
    label: '國籍',
    description: '',
    placeholder: '日本、虛構王國',
  },
  {
    id: 'race',
    groupId: 'basic-info',
    label: '種族',
    description: '',
    placeholder: '人類、精靈',
  },
  {
    id: 'birthDeath',
    groupId: 'basic-info',
    label: '生卒',
    description: '',
    placeholder: '',
    inputType: 'birthDeath',
  },
  {
    id: 'appearanceAnchor',
    groupId: 'basic-info',
    label: '外貌錨點',
    description: '',
    placeholder: '粉色短髮、黃色義眼護目鏡',
  },
  {
    id: 'mbti',
    groupId: 'personality',
    label: 'MBTI',
    description: '',
    placeholder: '請選擇',
    inputType: 'select',
    options: MBTI_OPTIONS,
  },
  {
    id: 'enneagram',
    groupId: 'personality',
    label: '九型人格',
    description: '',
    placeholder: '請選擇',
    inputType: 'select',
    options: ENNEAGRAM_OPTIONS,
  },
  {
    id: 'firstImpression',
    groupId: 'personality',
    label: '第一印象',
    description: '',
    placeholder: '冷靜疏離、熱情健談',
  },
  {
    id: 'likes',
    groupId: 'personality',
    label: '喜歡的事物',
    description: '',
    placeholder: '黑膠唱片、雨夜散步',
  },
  {
    id: 'dislikes',
    groupId: 'personality',
    label: '討厭的事物',
    description: '',
    placeholder: '官僚作風、過度甜膩',
  },
  {
    id: 'interests',
    groupId: 'personality',
    label: '興趣',
    description: '',
    placeholder: '改裝機器人、調配雞尾酒',
  },
  {
    id: 'strengths',
    groupId: 'personality',
    label: '強項',
    description: '',
    placeholder: '快速判斷、臨場反應',
  },
  {
    id: 'weaknesses',
    groupId: 'personality',
    label: '弱點',
    description: '',
    placeholder: '過度自我犧牲、不善拒絕',
  },
  {
    id: 'specialHabits',
    groupId: 'personality',
    label: '特殊習慣',
    description: '',
    placeholder: '緊張時轉筆、睡前整理桌面',
  },
  {
    id: 'catchphrase',
    groupId: 'personality',
    label: '口癖',
    description: '',
    placeholder: '「沒問題的啦」',
  },
];

const detailFieldById = new Map(CHARACTER_DETAIL_FIELDS.map((f) => [f.id, f]));

const BIRTH_DEATH_SEP = '\x1e';

export function parseBirthDeathValue(value: string): { birth: string; death: string } {
  if (!value.trim()) return { birth: '', death: '' };

  if (value.includes(BIRTH_DEATH_SEP)) {
    const [birth = '', death = ''] = value.split(BIRTH_DEATH_SEP);
    return { birth, death };
  }

  const legacy = value.split(/[—–-]/).map((part) => part.trim());
  return { birth: legacy[0] ?? '', death: legacy[1] ?? '' };
}

export function formatBirthDeathValue(birth: string, death: string): string {
  const b = birth.trim();
  const d = death.trim();
  if (!b && !d) return '';
  return `${b}${BIRTH_DEATH_SEP}${d}`;
}

export function getDetailFieldDef(id: string): CharacterDetailFieldDef | undefined {
  return detailFieldById.get(id);
}
