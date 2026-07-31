import {
  CupBodyStyle,
  CupConfig,
  CupEarStyle,
  CupFootStyle,
  CupHandleStyle,
  CupKnobStyle,
  CupLidStyle,
  CupMaterial,
  CupRimStyle,
  DesignBrief,
  FrontMotif,
  GeneratedDesign,
  SurfacePattern,
} from '../types';

interface ImageHints {
  dominantColor?: string | null;
}

const MATERIALS: CupMaterial[] = ['ceramic', 'glass', 'metal', 'matte_plastic'];
const BODY_STYLES: CupBodyStyle[] = ['tapered', 'straight', 'rounded', 'hourglass', 'bowl', 'vase'];
const RIM_STYLES: CupRimStyle[] = ['plain', 'rolled', 'flared'];
const FOOT_STYLES: CupFootStyle[] = ['flat', 'raised', 'saucer'];
const HANDLE_STYLES: CupHandleStyle[] = ['side', 'tail', 'heart', 'ribbon'];
const LID_STYLES: CupLidStyle[] = ['flat', 'domed'];
const EAR_STYLES: CupEarStyle[] = ['none', 'cat', 'rabbit', 'bear'];
const KNOB_STYLES: CupKnobStyle[] = ['none', 'round', 'gem'];
const PATTERNS: SurfacePattern[] = ['plain', 'speckled', 'banded', 'vertical_ridges', 'front_motif'];
const MOTIFS: FrontMotif[] = ['none', 'cat_face', 'heart', 'moon', 'leaf'];

export const baseCupConfig: CupConfig = {
  height: 118,
  topRadius: 42,
  bottomRadius: 34,
  thickness: 3,
  material: 'ceramic',
  color: '#f8f7f2',
  accentColor: '#2f8f83',
  pattern: 'plain',
  motif: 'none',
  hasHandle: true,
  bodyStyle: 'rounded',
  rimStyle: 'rolled',
  footStyle: 'raised',
  handleStyle: 'side',
  hasLid: false,
  lidStyle: 'flat',
  hasCatEars: false,
  earStyle: 'none',
  hasStraw: false,
  knobStyle: 'none',
};

const COLOR_KEYWORDS: Array<{ words: string[]; color: string; accent?: string }> = [
  { words: ['红', '红色', 'red'], color: '#d84a3a', accent: '#7c221b' },
  { words: ['蓝', '蓝色', 'blue'], color: '#4f86c6', accent: '#e9c46a' },
  { words: ['绿', '绿色', 'green'], color: '#2f8f83', accent: '#f2cc8f' },
  { words: ['黄', '黄色', 'yellow'], color: '#f3d36b', accent: '#775a22' },
  { words: ['橙', '橙色', 'orange'], color: '#e77745', accent: '#2d6f73' },
  { words: ['紫', '紫色', 'purple'], color: '#8a6fb1', accent: '#e9c46a' },
  { words: ['粉', '粉色', 'pink'], color: '#e8a7b8', accent: '#5f7f69' },
  { words: ['黑', '黑色', 'black'], color: '#1f2428', accent: '#f1c453' },
  { words: ['白', '白色', 'white'], color: '#f8f7f2', accent: '#2f8f83' },
  { words: ['灰', '灰色', 'gray', 'grey'], color: '#8b9296', accent: '#d98c56' },
  { words: ['棕', '棕色', 'brown'], color: '#9a6a4f', accent: '#f1d6a7' },
  { words: ['金', '金色', 'gold'], color: '#d4a437', accent: '#2a2720' },
  { words: ['银', '银色', 'silver'], color: '#cfd4d6', accent: '#45545c' },
  { words: ['青', '青色', 'cyan'], color: '#36a6a0', accent: '#f2cc8f' },
];

const MATERIAL_KEYWORDS: Array<{ words: string[]; material: CupMaterial }> = [
  { words: ['玻璃', '透明', '通透', 'glass', 'transparent'], material: 'glass' },
  { words: ['金属', '不锈钢', '钢', 'metal', 'steel'], material: 'metal' },
  { words: ['塑料', '磨砂', 'plastic', 'matte'], material: 'matte_plastic' },
  { words: ['陶瓷', '瓷', 'ceramic'], material: 'ceramic' },
];

const hasAny = (text: string, words: string[]) => words.some((word) => text.includes(word));

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const numberOr = (value: unknown, fallback: number) => Number.isFinite(value) ? Number(value) : fallback;

const findPromptColor = (prompt: string) => {
  return COLOR_KEYWORDS.find(({ words }) => hasAny(prompt, words));
};

const findPromptMaterial = (prompt: string) => {
  return MATERIAL_KEYWORDS.find(({ words }) => hasAny(prompt, words))?.material;
};

export const sanitizeCupConfig = (input: Partial<CupConfig> | null | undefined): CupConfig => {
  const merged = { ...baseCupConfig, ...input };

  const output: CupConfig = {
    ...merged,
    height: clamp(Math.round(numberOr(merged.height, baseCupConfig.height)), 54, 190),
    topRadius: clamp(Math.round(numberOr(merged.topRadius, baseCupConfig.topRadius)), 20, 76),
    bottomRadius: clamp(Math.round(numberOr(merged.bottomRadius, baseCupConfig.bottomRadius)), 18, 74),
    thickness: clamp(Math.round(numberOr(merged.thickness, baseCupConfig.thickness)), 2, 8),
    color: /^#[0-9a-f]{6}$/i.test(merged.color) ? merged.color.toLowerCase() : baseCupConfig.color,
    accentColor: /^#[0-9a-f]{6}$/i.test(merged.accentColor) ? merged.accentColor.toLowerCase() : baseCupConfig.accentColor,
    material: MATERIALS.includes(merged.material) ? merged.material : baseCupConfig.material,
    bodyStyle: BODY_STYLES.includes(merged.bodyStyle) ? merged.bodyStyle : baseCupConfig.bodyStyle,
    rimStyle: RIM_STYLES.includes(merged.rimStyle) ? merged.rimStyle : baseCupConfig.rimStyle,
    footStyle: FOOT_STYLES.includes(merged.footStyle) ? merged.footStyle : baseCupConfig.footStyle,
    handleStyle: HANDLE_STYLES.includes(merged.handleStyle) ? merged.handleStyle : baseCupConfig.handleStyle,
    lidStyle: LID_STYLES.includes(merged.lidStyle) ? merged.lidStyle : baseCupConfig.lidStyle,
    earStyle: EAR_STYLES.includes(merged.earStyle) ? merged.earStyle : baseCupConfig.earStyle,
    knobStyle: KNOB_STYLES.includes(merged.knobStyle) ? merged.knobStyle : baseCupConfig.knobStyle,
    pattern: PATTERNS.includes(merged.pattern) ? merged.pattern : baseCupConfig.pattern,
    motif: MOTIFS.includes(merged.motif) ? merged.motif : baseCupConfig.motif,
  };

  if (output.earStyle !== 'none' || output.hasCatEars) {
    output.hasLid = true;
    output.hasCatEars = output.earStyle === 'cat' || output.hasCatEars;
    if (output.earStyle === 'none') output.earStyle = 'cat';
  }

  if (output.hasStraw || output.knobStyle !== 'none') {
    output.hasLid = true;
  }

  if (output.handleStyle !== 'side') {
    output.hasHandle = true;
  }

  if (output.material === 'glass') {
    output.thickness = Math.max(output.thickness, 4);
  }

  return output;
};

const scoreDesign = (config: CupConfig) => {
  const novelty = clamp(
    42
      + (config.earStyle !== 'none' ? 14 : 0)
      + (config.handleStyle !== 'side' ? 16 : 0)
      + (config.bodyStyle === 'hourglass' || config.bodyStyle === 'vase' ? 10 : 0)
      + (config.pattern !== 'plain' ? 8 : 0)
      + (config.motif !== 'none' ? 8 : 0),
    0,
    98
  );

  const usability = clamp(
    92
      - (config.height > 165 ? 9 : 0)
      - (config.topRadius < 30 ? 6 : 0)
      - (config.handleStyle === 'heart' ? 4 : 0)
      - (config.material === 'glass' ? 3 : 0),
    0,
    98
  );

  const manufacturable = clamp(
    90
      - (config.earStyle === 'rabbit' ? 7 : 0)
      - (config.handleStyle === 'tail' ? 5 : 0)
      - (config.pattern === 'vertical_ridges' ? 3 : 0)
      - (config.thickness < 3 ? 8 : 0),
    0,
    98
  );

  return { novelty, usability, manufacturable };
};

const buildBrief = (prompt: string, config: CupConfig, tags: string[]): DesignBrief => {
  const scores = scoreDesign(config);
  const title = tags.includes('宠物语义') ? '宠物语义杯具方案' : tags.includes('便携') ? '随行杯产品方案' : '定制器物生成方案';

  const manufacturingNotes = [
    `壁厚 ${config.thickness}mm，适合 3D 打印或陶瓷打样前的结构验证。`,
    config.hasHandle ? '把手与杯身采用连续曲线连接，减少悬空和断裂风险。' : '无把手结构更适合快速成型和堆叠展示。',
    config.hasLid ? '杯盖与杯身分层建模，便于后续拆分制造或替换造型。' : '开放杯口结构简单，适合快速打样。',
  ];

  const riskNotes = [
    ...(config.earStyle === 'rabbit' ? ['长耳朵需要注意运输强度，建议实物打样时加厚根部。'] : []),
    ...(config.handleStyle === 'tail' ? ['尾巴把手是视觉亮点，实物阶段建议做手握尺寸验证。'] : []),
    ...(config.material === 'glass' ? ['玻璃效果适合展示，真实制造需另做耐热和厚度验证。'] : []),
  ];

  return {
    title,
    summary: prompt.trim()
      ? `根据“${prompt.trim()}”生成可编辑 3D 器物。系统把自然语言拆解为杯身、盖子、把手、装饰和制造约束，保证能快速上线演示。`
      : '输入描述后，系统会将自然语言自动转成可编辑的 3D 器物结构。',
    tags,
    scores: [
      { label: '创意识别', value: scores.novelty },
      { label: '使用合理性', value: scores.usability },
      { label: '制造可行性', value: scores.manufacturable },
    ],
    manufacturingNotes,
    riskNotes,
  };
};

export const generateDesign = (prompt: string, imageHints: ImageHints = {}): GeneratedDesign => {
  const text = prompt.trim().toLowerCase();
  const config: CupConfig = { ...baseCupConfig };
  const tags = new Set<string>(['浏览器实时生成', '可导出模型']);

  if (!text) {
    return {
      config,
      brief: buildBrief(prompt, config, Array.from(tags)),
    };
  }

  if (hasAny(text, ['杯子', '水杯', '杯', 'cup', 'mug'])) {
    tags.add('杯具');
  }

  if (hasAny(text, ['盖', '杯盖', '盖子', 'lid', 'cover'])) {
    config.hasLid = true;
    config.lidStyle = hasAny(text, ['圆顶', '拱形', 'domed']) ? 'domed' : 'flat';
    config.rimStyle = 'rolled';
    tags.add('带盖');
  }

  if (hasAny(text, ['猫耳', '猫咪耳朵', '猫耳朵', '两只耳朵', '耳朵', 'cat ear', 'cat ears'])) {
    config.hasLid = true;
    config.hasCatEars = true;
    config.earStyle = 'cat';
    config.lidStyle = 'flat';
    config.motif = 'cat_face';
    config.pattern = 'front_motif';
    tags.add('宠物语义');
  }

  if (hasAny(text, ['兔耳', '兔子耳朵', '长耳朵', 'rabbit ear', 'bunny ear'])) {
    config.hasLid = true;
    config.earStyle = 'rabbit';
    config.lidStyle = 'flat';
    config.bodyStyle = 'rounded';
    tags.add('宠物语义');
  }

  if (hasAny(text, ['熊耳', '小熊耳朵', '圆耳朵', 'bear ear', 'round ears'])) {
    config.hasLid = true;
    config.earStyle = 'bear';
    config.bodyStyle = 'rounded';
    tags.add('宠物语义');
  }

  if (hasAny(text, ['猫尾', '猫咪尾巴', '尾巴', 'tail', 'cat tail'])) {
    config.hasHandle = true;
    config.handleStyle = 'tail';
    config.bodyStyle = 'rounded';
    tags.add('异形把手');
  }

  if (hasAny(text, ['爱心把手', '爱心提手', '心形把手', '心形提手', 'heart handle'])) {
    config.hasHandle = true;
    config.handleStyle = 'heart';
    config.motif = 'heart';
    config.pattern = 'front_motif';
    tags.add('情感化');
  }

  if (hasAny(text, ['丝带', '缎带', 'ribbon'])) {
    config.hasHandle = true;
    config.handleStyle = 'ribbon';
    config.pattern = 'banded';
    tags.add('礼品感');
  }

  if (hasAny(text, ['吸管', 'straw'])) {
    config.hasLid = true;
    config.hasStraw = true;
    tags.add('饮用配件');
  }

  if (hasAny(text, ['盖钮', '宝石', '小球', '圆球', 'gem', 'knob'])) {
    config.hasLid = true;
    config.knobStyle = hasAny(text, ['宝石', 'gem']) ? 'gem' : 'round';
  }

  if (hasAny(text, ['保温杯', '旅行杯', '随行杯', '水瓶', '瓶', 'travel', 'tumbler', 'thermos', 'bottle'])) {
    config.height = 165;
    config.topRadius = 32;
    config.bottomRadius = 35;
    config.material = 'metal';
    config.bodyStyle = 'straight';
    config.hasHandle = false;
    config.handleStyle = 'side';
    config.rimStyle = 'plain';
    tags.add('便携');
  }

  if (hasAny(text, ['茶杯', 'teacup', 'tea cup'])) {
    config.height = 78;
    config.topRadius = 50;
    config.bottomRadius = 32;
    config.bodyStyle = 'bowl';
    config.rimStyle = 'flared';
    config.footStyle = 'saucer';
    tags.add('茶器');
  }

  if (hasAny(text, ['碗', 'bowl'])) {
    config.height = 64;
    config.topRadius = 68;
    config.bottomRadius = 34;
    config.hasHandle = false;
    config.bodyStyle = 'bowl';
    config.rimStyle = 'flared';
    config.footStyle = 'raised';
  }

  if (hasAny(text, ['花瓶', '瓶口', 'vase'])) {
    config.height = 152;
    config.topRadius = 34;
    config.bottomRadius = 42;
    config.hasHandle = false;
    config.bodyStyle = 'vase';
    config.rimStyle = 'flared';
    config.footStyle = 'raised';
    tags.add('器物');
  }

  if (hasAny(text, ['葫芦', '收腰', '沙漏', 'hourglass', 'waist'])) {
    config.bodyStyle = 'hourglass';
    config.rimStyle = 'rolled';
  }

  if (hasAny(text, ['圆润', '圆肚', '鼓肚', 'rounded', 'bulbous'])) {
    config.bodyStyle = 'rounded';
  }

  if (hasAny(text, ['高杯', '高筒', '高身', '细长', 'tall', 'slender'])) {
    config.height = Math.max(config.height, 150);
    config.topRadius = Math.min(config.topRadius, 38);
    config.bottomRadius = Math.min(config.bottomRadius, 34);
  }

  if (hasAny(text, ['矮', '短', 'short', 'low'])) {
    config.height = Math.min(config.height, 90);
  }

  if (hasAny(text, ['宽', '大口', 'wide', 'large mouth'])) {
    config.topRadius = Math.max(config.topRadius, 58);
    config.bottomRadius = Math.max(config.bottomRadius, 42);
    config.rimStyle = 'flared';
  }

  if (hasAny(text, ['窄', '细', '小口', 'narrow', 'slim'])) {
    config.topRadius = Math.min(config.topRadius, 34);
    config.bottomRadius = Math.min(config.bottomRadius, 30);
  }

  if (hasAny(text, ['厚', '厚实', 'thick'])) {
    config.thickness = 6;
  }

  if (hasAny(text, ['薄', '轻薄', 'thin'])) {
    config.thickness = 2;
  }

  if (hasAny(text, ['波点', '斑点', '颗粒', 'speckled', 'dots'])) {
    config.pattern = 'speckled';
  }

  if (hasAny(text, ['条纹', '腰线', '环形', 'band', 'stripe'])) {
    config.pattern = 'banded';
  }

  if (hasAny(text, ['竖纹', '肌理', '凹凸', '纹理', 'ridge', 'ribbed'])) {
    config.pattern = 'vertical_ridges';
  }

  if (hasAny(text, ['月亮', 'moon'])) {
    config.pattern = 'front_motif';
    config.motif = 'moon';
  }

  if (hasAny(text, ['叶子', '植物', 'leaf', 'plant'])) {
    config.pattern = 'front_motif';
    config.motif = 'leaf';
    config.accentColor = '#4f8f5b';
  }

  if (hasAny(text, ['无把手', '不要把手', '无手柄', 'no handle', 'without handle'])) {
    config.hasHandle = false;
    config.handleStyle = 'side';
  }

  const material = findPromptMaterial(text);
  if (material) config.material = material;

  const color = findPromptColor(text);
  if (color) {
    config.color = color.color;
    config.accentColor = color.accent ?? config.accentColor;
  } else if (imageHints.dominantColor) {
    config.color = imageHints.dominantColor;
  }

  const finalConfig = sanitizeCupConfig(config);
  return {
    config: finalConfig,
    brief: buildBrief(prompt, finalConfig, Array.from(tags)),
  };
};

export const generateLocalCupConfig = (prompt: string, imageHints: ImageHints = {}): Partial<CupConfig> => {
  return generateDesign(prompt, imageHints).config;
};

export const buildDesignBrief = (prompt: string, config: CupConfig): DesignBrief => {
  return buildBrief(prompt, sanitizeCupConfig(config), ['手动编辑', '可导出模型']);
};
