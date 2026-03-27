const EMOTION_WEIGHTS = {
  happy: {
    mouthSmileLeft: 0.35,
    mouthSmileRight: 0.35,
    cheekSquintLeft: 0.15,
    cheekSquintRight: 0.15,
  },
  sad: {
    mouthFrownLeft: 0.3,
    mouthFrownRight: 0.3,
    browInnerUp: 0.2,
    mouthPressLeft: 0.1,
    mouthPressRight: 0.1,
  },
  angry: {
    browDownLeft: 0.25,
    browDownRight: 0.25,
    jawForward: 0.15,
    mouthPucker: 0.1,
    noseSneerLeft: 0.125,
    noseSneerRight: 0.125,
  },
  surprised: {
    browInnerUp: 0.15,
    browOuterUpLeft: 0.1,
    browOuterUpRight: 0.1,
    eyeWideLeft: 0.2,
    eyeWideRight: 0.2,
    jawOpen: 0.25,
  },
  fearful: {
    browInnerUp: 0.2,
    eyeWideLeft: 0.2,
    eyeWideRight: 0.2,
    mouthStretchLeft: 0.15,
    mouthStretchRight: 0.15,
    jawOpen: 0.1,
  },
};

let smoothedScores = {
  happy: 0, sad: 0, angry: 0, surprised: 0, fearful: 0, neutral: 0,
};

const EMA_ALPHA = 0.3;

export function detectEmotion(blendshapes) {
  if (!blendshapes || blendshapes.length === 0) return null;

  const bsMap = {};
  for (const bs of blendshapes) {
    bsMap[bs.categoryName] = bs.score;
  }

  const rawScores = {};
  for (const [emotion, weights] of Object.entries(EMOTION_WEIGHTS)) {
    let score = 0;
    for (const [shape, weight] of Object.entries(weights)) {
      score += (bsMap[shape] || 0) * weight;
    }
    rawScores[emotion] = score;
  }

  const maxEmotionScore = Math.max(...Object.values(rawScores));
  rawScores.neutral = Math.max(0, 1 - maxEmotionScore * 3);

  for (const emotion of Object.keys(smoothedScores)) {
    smoothedScores[emotion] =
      EMA_ALPHA * (rawScores[emotion] || 0) +
      (1 - EMA_ALPHA) * smoothedScores[emotion];
  }

  let dominant = 'neutral';
  let maxScore = 0;
  for (const [emotion, score] of Object.entries(smoothedScores)) {
    if (score > maxScore) {
      maxScore = score;
      dominant = emotion;
    }
  }

  return { dominant, scores: { ...smoothedScores } };
}

export function resetEmotionDetector() {
  smoothedScores = {
    happy: 0, sad: 0, angry: 0, surprised: 0, fearful: 0, neutral: 0,
  };
}
