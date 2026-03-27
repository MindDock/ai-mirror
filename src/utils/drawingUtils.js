// Face contour landmark indices
const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10,
];

const LEFT_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33];
const RIGHT_EYE = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398, 362];
const LEFT_EYEBROW = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
const RIGHT_EYEBROW = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
const LIPS_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61];
const NOSE_BRIDGE = [168, 6, 197, 195, 5, 4];

// Pose connections (pairs of landmark indices)
const POSE_CONNECTIONS = [
  [11, 12], // shoulders
  [11, 13], [13, 15], // left arm
  [12, 14], [14, 16], // right arm
  [11, 23], [12, 24], // torso sides
  [23, 24], // hips
  [23, 25], [25, 27], // left leg
  [24, 26], [26, 28], // right leg
];

function drawContour(ctx, landmarks, indices, w, h) {
  if (landmarks.length === 0) return;
  ctx.beginPath();
  const first = landmarks[indices[0]];
  ctx.moveTo((1 - first.x) * w, first.y * h);
  for (let i = 1; i < indices.length; i++) {
    const lm = landmarks[indices[i]];
    ctx.lineTo((1 - lm.x) * w, lm.y * h);
  }
  ctx.stroke();
}

export function drawFaceMesh(ctx, faceLandmarks, width, height) {
  if (!faceLandmarks || faceLandmarks.length === 0) return;

  ctx.save();

  // Soft warm teal dots
  ctx.fillStyle = 'rgba(128, 203, 196, 0.1)';
  for (const lm of faceLandmarks) {
    const x = (1 - lm.x) * width;
    const y = lm.y * height;
    ctx.beginPath();
    ctx.arc(x, y, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face oval - gentle warm teal
  ctx.strokeStyle = 'rgba(128, 203, 196, 0.3)';
  ctx.lineWidth = 1;
  ctx.shadowColor = 'rgba(128, 203, 196, 0.15)';
  ctx.shadowBlur = 6;
  drawContour(ctx, faceLandmarks, FACE_OVAL, width, height);

  // Eyes - slightly brighter
  ctx.strokeStyle = 'rgba(128, 203, 196, 0.45)';
  ctx.lineWidth = 0.8;
  drawContour(ctx, faceLandmarks, LEFT_EYE, width, height);
  drawContour(ctx, faceLandmarks, RIGHT_EYE, width, height);

  // Eyebrows - subtle
  ctx.strokeStyle = 'rgba(128, 203, 196, 0.25)';
  drawContour(ctx, faceLandmarks, LEFT_EYEBROW, width, height);
  drawContour(ctx, faceLandmarks, RIGHT_EYEBROW, width, height);

  // Lips - warm
  ctx.strokeStyle = 'rgba(128, 203, 196, 0.35)';
  drawContour(ctx, faceLandmarks, LIPS_OUTER, width, height);

  // Nose - very subtle
  ctx.strokeStyle = 'rgba(128, 203, 196, 0.18)';
  drawContour(ctx, faceLandmarks, NOSE_BRIDGE, width, height);

  ctx.restore();
}

export function drawPoseSkeleton(ctx, poseLandmarks, width, height) {
  if (!poseLandmarks || poseLandmarks.length === 0) return;

  ctx.save();
  ctx.shadowColor = 'rgba(79, 195, 247, 0.2)';
  ctx.shadowBlur = 8;

  // Connections - soft water blue
  ctx.strokeStyle = 'rgba(79, 195, 247, 0.35)';
  ctx.lineWidth = 1.5;

  for (const [i, j] of POSE_CONNECTIONS) {
    const a = poseLandmarks[i];
    const b = poseLandmarks[j];
    if (a.visibility < 0.3 || b.visibility < 0.3) continue;
    ctx.beginPath();
    ctx.moveTo((1 - a.x) * width, a.y * height);
    ctx.lineTo((1 - b.x) * width, b.y * height);
    ctx.stroke();
  }

  // Joints - subtle dots
  ctx.fillStyle = 'rgba(79, 195, 247, 0.5)';
  const jointIndices = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  for (const i of jointIndices) {
    const lm = poseLandmarks[i];
    if (lm.visibility < 0.3) continue;
    ctx.beginPath();
    ctx.arc((1 - lm.x) * width, lm.y * height, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
