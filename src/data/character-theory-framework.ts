export interface CharacterTheoryGroupDef {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
}

export interface CharacterTheoryFieldDef {
  id: string;
  groupId: string;
  label: string;
  description: string;
  placeholder: string;
}

export const CHARACTER_THEORY_GROUPS: CharacterTheoryGroupDef[] = [
  {
    id: 'value-system',
    title: '價值系統',
    subtitle: '角色的靈魂與底線',
    description:
      '價值觀是角色看待世界的方式，也是他們判斷是非的標準。故事的本質就是價值觀的碰撞與轉變。',
  },
  {
    id: 'motivations',
    title: '動機與慾望',
    subtitle: '推動情節的燃料',
    description:
      '動機是從過去推著角色前進的風，慾望是在未來拉著角色前進的目標。實戰中必須將其拆分為表層與深層。',
  },
  {
    id: 'flaws-needs',
    title: '缺陷與需求',
    subtitle: '角色的未完成狀態',
    description:
      '沒有缺陷的角色無法讓觀眾產生共鳴。角色一開始必須是個「半成品」，故事的歷程就是為了填補這個空缺。',
  },
  {
    id: 'fears-pressure',
    title: '恐懼與壓力考驗',
    subtitle: '逼出本色的試金石',
    description:
      '恐懼會讓角色戴上面具，而極限壓力會剝下偽裝，展露角色的真實自我。',
  },
];

export const CHARACTER_THEORY_FIELDS: CharacterTheoryFieldDef[] = [
  {
    id: 'coreBelief',
    groupId: 'value-system',
    label: '核心信仰',
    description: '他深信不疑的真理是什麼？這個信念會引導他在故事中的每一個選擇。',
    placeholder: '世界是弱肉強食的、人性本善、家庭勝過一切',
  },
  {
    id: 'positiveValues',
    groupId: 'value-system',
    label: '正面價值',
    description: '他願意為了什麼「正面價值」而犧牲？',
    placeholder: '自由、愛情、正義',
  },
  {
    id: 'negativeValues',
    groupId: 'value-system',
    label: '負面價值',
    description: '他又最痛恨什麼「負面價值」？',
    placeholder: '背叛、虛偽、獨裁',
  },
  {
    id: 'moralLine',
    groupId: 'value-system',
    label: '道德底線',
    description:
      '在沒有極端壓力下，他絕對不會做的事情是什麼？這條底線在故事的高潮通常會被打破或受到終極挑戰。',
    placeholder: '絕不傷害無辜、絕不背叛同伴',
  },
  {
    id: 'primalMotivation',
    groupId: 'motivations',
    label: '原始驅動力',
    description:
      '所有成功的角色動機必須建立在連原始人都能懂的本能上。他的行動是為了求生存、免於飢餓、保護所愛之人、性，還是對死亡的恐懼？',
    placeholder: '保護所愛之人、對死亡的恐懼',
  },
  {
    id: 'desire',
    groupId: 'motivations',
    label: '顯意識的「想要」',
    description:
      '在故事中，角色表面上積極追求的具體事物是什麼？這通常推動著表面的劇情（A故事）。',
    placeholder: '拿到獎金、贏得比賽、追到女孩',
  },
  {
    id: 'subconsciousMotivation',
    groupId: 'motivations',
    label: '潛意識的「真正動機」',
    description: '角色自己沒有察覺，但卻是驅動他行為的深層力量。',
    placeholder: '追求權力、渴望不朽、渴望平衡',
  },
  {
    id: 'motivationConflict',
    groupId: 'motivations',
    label: '設定衝突',
    description: '讓「顯意識慾望」與「潛意識動機」互相牴觸。',
    placeholder: '表面上想要一段忠誠的婚姻，潛意識卻極度渴望自由與破壞',
  },
  {
    id: 'flaw',
    groupId: 'flaws-needs',
    label: '待修補的缺陷',
    description:
      '角色目前生活中有哪些具體的不足、盲點或受傷的過去？這些必須在故事的前10頁展示出來，並在後續情節中爆發或被修補。',
    placeholder: '過度依賴邏輯、無法信任他人、未癒的創傷',
  },
  {
    id: 'characterNeed',
    groupId: 'flaws-needs',
    label: '深層的人物需求',
    description:
      '角色內在缺少了什麼？角色通常不知道自己需要這個，但作者必須清楚。這通常與故事的主題（B故事）緊密結合。',
    placeholder: '缺乏愛人的能力、沒有勇氣、無法原諒自己',
  },
  {
    id: 'saveTheCat',
    groupId: 'flaws-needs',
    label: '救貓咪時刻',
    description:
      '儘管角色充滿缺陷甚至自私，你要安排什麼樣的具體小行動，讓觀眾在初登場時就喜歡他並支持他？',
    placeholder: '施捨乞丐、展現幽默感、保護弱小',
  },
  {
    id: 'surfaceFear',
    groupId: 'fears-pressure',
    label: '表層恐懼',
    description: '他在日常生活中極力避免的事情。',
    placeholder: '怕被嘲笑、怕被拒絕',
  },
  {
    id: 'deepFear',
    groupId: 'fears-pressure',
    label: '深層恐懼',
    description: '隱藏在潛意識中，與生存或自我毀滅有關的恐懼。',
    placeholder: '對死亡的畏懼、孤獨、人生毫無意義',
  },
  {
    id: 'characterization',
    groupId: 'fears-pressure',
    label: '面具與偽裝',
    description:
      '為了掩飾恐懼與適應社會，他對外展現出什麼樣的「社會自我」與外在形象（年齡、職業、談吐、偽裝的性格）？',
    placeholder: '冷峻寡言的職業偵探、玩世不恭的騙子外表',
  },
  {
    id: 'positiveDilemma',
    groupId: 'fears-pressure',
    label: '正面兩難',
    description:
      '角色真正的本性只能透過壓力下的抉擇來揭露。你要設計什麼情境，讓他必須在兩個「都極度想要」的事物中選一個，並犧牲另一個？',
    placeholder: '事業與愛情只能擇一',
  },
  {
    id: 'negativeDilemma',
    groupId: 'fears-pressure',
    label: '負面兩難',
    description:
      '你要設計什麼情境，讓他必須在兩個「都極度恐懼/討厭」的事物中選一個承受（兩害相權取其輕）？',
    placeholder: '必須犧牲夥伴，或親手毀掉多年心血',
  },
];

const theoryFieldById = new Map(CHARACTER_THEORY_FIELDS.map((f) => [f.id, f]));

export function getTheoryFieldDef(id: string): CharacterTheoryFieldDef | undefined {
  return theoryFieldById.get(id);
}
