// Chinese text sentiment analysis for psychological assessment
// Keyword-based approach with intensity modifiers (no external dependencies)

const POSITIVE_WORDS = [
  '开心', '快乐', '幸福', '满足', '感恩', '希望', '喜欢', '爱', '温暖', '安心',
  '自信', '轻松', '愉快', '兴奋', '期待', '骄傲', '感动', '欣赏', '享受', '舒适',
  '美好', '乐观', '积极', '热情', '勇敢', '坚强', '成长', '进步', '收获', '平静',
  '好', '棒', '对', '是的', '嗯', '挺好', '不错', '很好', '可以', '当然',
  '喜悦', '满意', '放心', '踏实', '充实', '感谢', '珍惜', '信任', '支持', '鼓励',
];

const NEGATIVE_WORDS = [
  '难过', '伤心', '焦虑', '害怕', '孤独', '压力', '失望', '愤怒', '痛苦', '无助',
  '自卑', '紧张', '烦躁', '沮丧', '迷茫', '恐惧', '不安', '担心', '后悔', '委屈',
  '疲惫', '厌倦', '绝望', '崩溃', '抑郁', '内疚', '羞耻', '嫉妒', '怀疑', '否定',
  '不好', '不行', '不想', '算了', '没用', '烦', '累', '惨', '差', '糟',
  '讨厌', '厌恶', '恨', '生气', '不开心', '难受', '头疼', '心烦', '无聊', '寂寞',
];

const INTENSITY_HIGH = ['非常', '特别', '极其', '超级', '太', '真的很', '实在', '完全', '最', '极'];
const INTENSITY_LOW = ['有点', '稍微', '有些', '略微', '一点点', '还好', '还行', '勉强'];

// Self-reference patterns
const SELF_REFS = ['我', '自己', '本人', '咱'];
const HEDGING = ['可能', '也许', '大概', '应该', '似乎', '好像', '或许', '说不定', '不一定', '不确定'];
const CERTAINTY = ['一定', '肯定', '确实', '当然', '必须', '绝对', '真的', '确定', '毫无疑问'];

export function analyzeTextSentiment(text) {
  if (!text || text.trim().length === 0) {
    return { valence: 0, arousal: 0, keywords: [], selfRefCount: 0, hedgingLevel: 0, certaintyLevel: 0 };
  }

  let positiveScore = 0;
  let negativeScore = 0;
  const foundKeywords = [];

  // Check intensity context
  let intensityMultiplier = 1;
  for (const word of INTENSITY_HIGH) {
    if (text.includes(word)) { intensityMultiplier = 1.5; break; }
  }
  for (const word of INTENSITY_LOW) {
    if (text.includes(word)) { intensityMultiplier = 0.6; break; }
  }

  // Score positive words
  for (const word of POSITIVE_WORDS) {
    if (text.includes(word)) {
      positiveScore += 1;
      foundKeywords.push({ word, type: 'positive' });
    }
  }

  // Score negative words
  for (const word of NEGATIVE_WORDS) {
    if (text.includes(word)) {
      negativeScore += 1;
      foundKeywords.push({ word, type: 'negative' });
    }
  }

  // Apply intensity
  positiveScore *= intensityMultiplier;
  negativeScore *= intensityMultiplier;

  // Calculate valence (-1 to 1)
  const total = positiveScore + negativeScore;
  const valence = total > 0
    ? (positiveScore - negativeScore) / total
    : 0;

  // Arousal (0 to 1) - based on emotional word density
  const wordCount = text.length;
  const arousal = Math.min(1, (positiveScore + negativeScore) / Math.max(1, wordCount / 10));

  // Self-reference frequency
  let selfRefCount = 0;
  for (const ref of SELF_REFS) {
    const matches = text.split(ref).length - 1;
    selfRefCount += matches;
  }

  // Hedging vs certainty level
  let hedgingCount = 0;
  let certaintyCount = 0;
  for (const word of HEDGING) {
    if (text.includes(word)) hedgingCount++;
  }
  for (const word of CERTAINTY) {
    if (text.includes(word)) certaintyCount++;
  }

  const hedgingLevel = hedgingCount / (hedgingCount + certaintyCount + 1);
  const certaintyLevel = certaintyCount / (hedgingCount + certaintyCount + 1);

  return {
    valence: Math.round(valence * 100) / 100,
    arousal: Math.round(arousal * 100) / 100,
    keywords: foundKeywords,
    selfRefCount,
    hedgingLevel: Math.round(hedgingLevel * 100) / 100,
    certaintyLevel: Math.round(certaintyLevel * 100) / 100,
  };
}

// Detect emotional shifts in conversation history
export function detectEmotionalShift(sentimentHistory) {
  if (sentimentHistory.length < 2) return null;

  const recent = sentimentHistory[sentimentHistory.length - 1];
  const previous = sentimentHistory[sentimentHistory.length - 2];

  const valenceShift = recent.valence - previous.valence;
  const arousalShift = recent.arousal - previous.arousal;

  if (Math.abs(valenceShift) > 0.4) {
    return {
      type: valenceShift > 0 ? 'positive_shift' : 'negative_shift',
      magnitude: Math.abs(valenceShift),
      description: valenceShift > 0 ? '情绪明显好转' : '情绪明显低落',
    };
  }

  if (Math.abs(arousalShift) > 0.3) {
    return {
      type: arousalShift > 0 ? 'arousal_increase' : 'arousal_decrease',
      magnitude: Math.abs(arousalShift),
      description: arousalShift > 0 ? '情绪活跃度上升' : '情绪趋于平静',
    };
  }

  return null;
}

// Check congruence between facial expression and text sentiment
export function checkCongruence(faceEmotion, textSentiment) {
  if (!faceEmotion || !textSentiment) return { congruent: true, note: null };

  const facePositive = faceEmotion.dominant === 'happy';
  const faceNegative = ['sad', 'angry', 'fearful'].includes(faceEmotion.dominant);
  const textPositive = textSentiment.valence > 0.2;
  const textNegative = textSentiment.valence < -0.2;

  if ((facePositive && textNegative) || (faceNegative && textPositive)) {
    return {
      congruent: false,
      note: '面部表情与言语情绪不一致',
      faceEmotion: faceEmotion.dominant,
      textValence: textSentiment.valence,
    };
  }

  return { congruent: true, note: null };
}
