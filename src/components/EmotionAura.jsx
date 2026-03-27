import { useMemo } from 'react';

export default function EmotionAura({ emotionSnapshot, poseSnapshot }) {
  // Map emotion to color aura
  const emotionColor = useMemo(() => {
    if (!emotionSnapshot) return 'rgba(128, 203, 196, 0.15)'; // Default calm
    const map = {
      joy: 'rgba(255, 213, 79, 0.45)',     // Warm yellow
      sorrow: 'rgba(100, 181, 246, 0.4)',   // Deep melancholy blue
      anger: 'rgba(239, 83, 80, 0.35)',     // Tense red
      surprise: 'rgba(174, 213, 129, 0.4)', // Shock green/yellow
      neutral: 'rgba(128, 203, 196, 0.25)', // Calm teal
    };
    return map[emotionSnapshot.dominant] || map.neutral;
  }, [emotionSnapshot]);

  // Posture affects spread and pulse intensity
  const auraStyle = useMemo(() => {
    let scale = 1;
    let opacity = 0.5;
    if (poseSnapshot) {
      scale = poseSnapshot.openness > 0.5 ? 1.3 : 0.8;
      opacity = poseSnapshot.tension > 0.5 ? 0.8 : 0.4;
    }
    return {
      background: `radial-gradient(ellipse at left center, ${emotionColor} 0%, transparent 70%)`,
      transform: `scale(${scale})`,
      opacity,
      transition: 'all 2s ease-in-out',
    };
  }, [emotionColor, poseSnapshot]);

  return (
    <div className="emotion-aura-container">
      <div className="emotion-aura" style={auraStyle} />
    </div>
  );
}
