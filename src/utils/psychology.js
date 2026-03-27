export const PHASES = [
  { id: 0, name: '破冰', goal: '建立信任', description: '让我们先认识一下吧' },
  { id: 1, name: '自我描述', goal: '大五O/E + 自我清晰度', description: '探索你如何看待自己' },
  { id: 2, name: '关系探索', goal: '大五A + 依恋风格', description: '了解你与他人的连接方式' },
  { id: 3, name: '情绪探索', goal: '大五N + 情绪状态', description: '感受你的情绪世界' },
  { id: 4, name: '压力与应对', goal: '大五C + 心理弹性', description: '看看你如何面对挑战' },
  { id: 5, name: '价值与目标', goal: '自尊 + 自我清晰度', description: '探索你内心的方向' },
  { id: 6, name: '综合分析', goal: '全维度整合', description: '汇聚你的心灵画像' },
];

export const OCEAN_LABELS = {
  O: { name: '开放性', full: 'Openness', description: '对新经验和创造性思维的开放程度' },
  C: { name: '尽责性', full: 'Conscientiousness', description: '做事的条理性和自律程度' },
  E: { name: '外向性', full: 'Extraversion', description: '从社交互动中获取能量的倾向' },
  A: { name: '宜人性', full: 'Agreeableness', description: '与他人合作和共情的倾向' },
  N: { name: '神经质', full: 'Neuroticism', description: '体验负面情绪的倾向' },
};

export const ATTACHMENT_STYLES = {
  secure: { name: '安全型', color: '#26a69a' },
  anxious: { name: '焦虑型', color: '#ef9a9a' },
  avoidant: { name: '回避型', color: '#ffab91' },
  disorganized: { name: '混乱型', color: '#4fc3f7' },
};

export const EMOTION_LABELS = {
  happy: { name: '愉悦', color: '#80cbc4' },
  sad: { name: '悲伤', color: '#4fc3f7' },
  angry: { name: '波动', color: '#ffab91' },
  surprised: { name: '惊讶', color: '#b2dfdb' },
  fearful: { name: '不安', color: '#90a4ae' },
  neutral: { name: '平静', color: '#78909c' },
};

export const INITIAL_ASSESSMENTS = {
  ocean: { O: null, C: null, E: null, A: null, N: null },
  emotionState: { valence: null, arousal: null, dominance: null },
  attachment: { secure: null, anxious: null, avoidant: null, disorganized: null },
  selfEsteem: null,
  resilience: { coping: null, adaptation: null, recovery: null },
  selfClarity: null,
};

// Score interpretation functions for contextual descriptions

export function interpretOceanScore(dimension, score) {
  if (score === null || score === undefined) return null;

  const interpretations = {
    O: {
      high: '你对新事物充满好奇，思维开放且富有创造力，喜欢探索未知领域',
      mid: '你在探索新事物和保持稳定之间有着良好的平衡',
      low: '你更倾向于熟悉和稳定的方式，这给你带来安全感和踏实感',
    },
    C: {
      high: '你做事有条理、有计划，自律性强，对自己有较高的要求',
      mid: '你在灵活与有序之间保持着不错的平衡',
      low: '你更喜欢随性和灵活的方式，不拘泥于条条框框',
    },
    E: {
      high: '你从与人交往中获得能量，性格活泼外向，喜欢社交活动',
      mid: '你既享受社交也需要独处时间，能灵活切换',
      low: '你更倾向于安静的环境和深度交流，内在世界丰富',
    },
    A: {
      high: '你善于共情，乐于合作，在关系中表现出温暖和包容',
      mid: '你既能照顾他人感受，也能坚持自己的立场',
      low: '你更注重独立思考和直接表达，有自己清晰的主见',
    },
    N: {
      high: '你的情绪比较敏感，容易受到外界影响，但这也意味着你感受力强',
      mid: '你有适度的情绪波动，总体上能较好地管理情绪',
      low: '你情绪稳定，面对压力时通常能保持冷静',
    },
  };

  const level = score >= 65 ? 'high' : score >= 35 ? 'mid' : 'low';
  return interpretations[dimension]?.[level] || null;
}

export function interpretAttachment(attachment) {
  if (!attachment) return null;

  const scores = Object.entries(attachment).filter(([, v]) => v !== null);
  if (scores.length === 0) return null;

  const dominant = scores.reduce((a, b) => (b[1] > a[1] ? b : a));
  const descriptions = {
    secure: '你在关系中倾向于信任他人，能够舒适地表达自己的需求和情感。安全型的依恋模式让你在亲密关系中感到安心和踏实。',
    anxious: '你在关系中可能会比较敏感，有时会担心被忽视或被抛弃。这种敏感也意味着你对关系非常在意和投入。',
    avoidant: '你比较重视个人独立和空间，在表达脆弱情感时可能会有些犹豫。你习惯依靠自己来处理问题。',
    disorganized: '你在关系中可能会有矛盾的感受——既渴望亲近又有些不确定。了解这一点是自我成长的重要起点。',
  };

  return {
    dominant: dominant[0],
    description: descriptions[dominant[0]] || null,
  };
}

export function interpretSelfEsteem(score) {
  if (score === null || score === undefined) return null;
  if (score >= 70) return '你拥有较为积极的自我评价，对自己的价值有清晰的认识';
  if (score >= 45) return '你对自己有着比较平衡的看法，有时自信有时也会自我怀疑';
  return '你可能在某些方面对自己不够肯定，学会欣赏自己的优点是很重要的';
}

export function interpretResilience(resilience) {
  if (!resilience) return null;
  const scores = Object.values(resilience).filter(v => v !== null);
  if (scores.length === 0) return null;

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  if (avg >= 65) return '你展现出较强的心理弹性，面对困难时能够积极应对并从中恢复';
  if (avg >= 40) return '你有一定的抗压能力，但在某些情况下可能需要更多的支持和策略';
  return '面对压力时你可能会感到挑战较大，建立更多的应对策略会帮助你更好地面对困难';
}
