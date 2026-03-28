import { useState, useEffect } from 'react';
import { EMOTION_LABELS } from '../utils/psychology';

export default function LiveStatusBar({ emotionSnapshot, poseSnapshot, isListening }) {
  const emotionLabel = emotionSnapshot
    ? EMOTION_LABELS[emotionSnapshot.dominant]
    : null;
  const emotionColor = emotionLabel?.color || 'rgba(128, 203, 196, 0.6)';

  // Track how long since last face detection
  const [noFaceMs, setNoFaceMs] = useState(0);
  useEffect(() => {
    if (emotionSnapshot) {
      const t = setTimeout(() => setNoFaceMs(0), 0);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setNoFaceMs(n => n + 500), 500);
    return () => clearInterval(t);
  }, [emotionSnapshot]);
  const searching = noFaceMs > 0 && noFaceMs < 6000;
  const noFace = noFaceMs >= 6000;

  // Emotion scores for display
  const scores = emotionSnapshot?.scores || {};

  // Derived indices (0-100)
  const happinessIndex = Math.round((scores.happy || 0) * 100);
  const anxietyIndex = Math.round(((scores.fearful || 0) * 0.5 + (scores.angry || 0) * 0.3 + (scores.sad || 0) * 0.2) * 100);
  const relaxIndex = Math.round(((scores.neutral || 0) * 0.6 + (scores.happy || 0) * 0.4) * 100);

  // Pose data
  const headTilt = poseSnapshot?.headTilt ?? 0;
  const lean = poseSnapshot?.lean ?? 0;
  const openness = poseSnapshot ? Math.round(poseSnapshot.openness * 100) : 0;
  const tension = poseSnapshot ? Math.round(poseSnapshot.tension * 100) : 0;

  return (
    <div className="live-status-bar">
      {/* Section: Emotion */}
      <div className="status-section">
        <div className="status-section-title">
          <div className="status-dot-pulse" style={{ background: emotionColor }} />
          情绪 · {emotionLabel?.name || (noFace ? '未找到人脸' : searching ? '搜索中...' : '等待检测')}
        </div>
        <div className="status-indices">
          <StatusIndex label="开心" value={happinessIndex} color="#80cbc4" />
          <StatusIndex label="焦虑" value={anxietyIndex} color="#ffab91" />
          <StatusIndex label="放松" value={relaxIndex} color="#4fc3f7" />
        </div>
        <div className="status-emotion-bars">
          {Object.entries(scores).map(([key, val]) => {
            const el = EMOTION_LABELS[key];
            if (!el) return null;
            const pct = Math.round((val || 0) * 100);
            return (
              <div key={key} className="emotion-score-row">
                <span className="emotion-score-label">{el.name}</span>
                <div className="emotion-score-track">
                  <div className="emotion-score-fill" style={{ width: `${pct}%`, background: el.color }} />
                </div>
                <span className="emotion-score-value">{pct}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section: Pose */}
      {poseSnapshot && (
        <div className="status-section">
          <div className="status-section-title">姿态</div>
          <div className="status-pose-grid">
            <PoseMetric label="头部偏转" value={`${headTilt > 0 ? '+' : ''}${headTilt.toFixed(1)}°`} />
            <PoseMetric label="身体前倾" value={`${lean > 0 ? '+' : ''}${lean.toFixed(1)}`} />
            <PoseMetric label="开放度" value={`${openness}%`} />
            <PoseMetric label="紧张度" value={`${tension}%`} />
          </div>
        </div>
      )}

      {/* Mic status */}
      <div className={`status-mic-indicator ${isListening ? 'active' : ''}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="10" height="10">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        </svg>
        {isListening ? '聆听' : '静默'}
      </div>

      {/* Flowing glow line */}
      <div className="live-status-glow" style={{ background: `linear-gradient(90deg, transparent, ${emotionColor}, transparent)` }} />
    </div>
  );
}

function StatusIndex({ label, value, color }) {
  return (
    <div className="status-index-item">
      <span className="status-index-label">{label}</span>
      <div className="status-index-track">
        <div className="status-index-fill" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="status-index-value" style={{ color }}>{value}</span>
    </div>
  );
}

function PoseMetric({ label, value }) {
  return (
    <div className="pose-metric">
      <span className="pose-metric-label">{label}</span>
      <span className="pose-metric-value">{value}</span>
    </div>
  );
}
