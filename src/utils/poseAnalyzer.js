export function analyzePose(landmarks) {
  if (!landmarks || landmarks.length < 25) return null;

  const lm = landmarks;
  const nose = lm[0];
  const leftShoulder = lm[11];
  const rightShoulder = lm[12];
  const leftWrist = lm[15];
  const rightWrist = lm[16];
  const leftEar = lm[7];
  const rightEar = lm[8];

  const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
  if (shoulderWidth < 0.01) return null;

  // Openness: arm spread relative to body width
  const leftArmSpread = Math.abs(leftWrist.x - leftShoulder.x) / shoulderWidth;
  const rightArmSpread = Math.abs(rightWrist.x - rightShoulder.x) / shoulderWidth;
  const openness = Math.min(1, (leftArmSpread + rightArmSpread) / 3);

  // Tension: shoulders raised toward ears
  const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
  const earMidY = (leftEar.y + rightEar.y) / 2;
  const shoulderEarDist = shoulderMidY - earMidY;
  const tension = Math.max(0, Math.min(1, 1 - shoulderEarDist * 5));

  // Forward lean
  const shoulderMidZ = (leftShoulder.z + rightShoulder.z) / 2;
  const lean = (shoulderMidZ - nose.z) * 10;
  const leanCategory = lean > 0.3 ? 'forward' : lean < -0.3 ? 'backward' : 'upright';

  // Head tilt
  const headTilt = (rightEar.y - leftEar.y) * 100;
  const tiltCategory = Math.abs(headTilt) < 2 ? 'straight' : headTilt > 0 ? 'right' : 'left';

  return {
    openness: Math.round(openness * 100) / 100,
    tension: Math.round(tension * 100) / 100,
    lean: Math.round(lean * 100) / 100,
    leanCategory,
    headTilt: Math.round(headTilt * 10) / 10,
    tiltCategory,
  };
}
