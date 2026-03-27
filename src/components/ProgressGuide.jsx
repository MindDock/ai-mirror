import { useEffect, useRef, useState } from 'react';
import { PHASES } from '../utils/psychology';

export default function ProgressGuide({ phase }) {
  const currentPhase = PHASES[phase] || PHASES[0];
  const prevPhaseRef = useRef(phase);
  const [transitioning, setTransitioning] = useState(false);
  const [transitionPhase, setTransitionPhase] = useState(null);

  useEffect(() => {
    if (prevPhaseRef.current !== phase && phase > 0) {
      prevPhaseRef.current = phase;
      // Defer setState to avoid synchronous setState-in-effect
      const t1 = setTimeout(() => {
        setTransitionPhase(PHASES[phase]);
        setTransitioning(true);
      }, 0);
      const t2 = setTimeout(() => setTransitioning(false), 3200);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
    prevPhaseRef.current = phase;
  }, [phase]);

  const hints = [
    '试着轻松地打个招呼',
    '聊聊你如何看待自己',
    '说说你与他人的连接',
    '回想近期的情绪波动',
    '分享你如何面对挑战',
    '聊聊你内心最重视的东西',
    '静心聆听你的心灵镜像',
  ];

  return (
    <>
      {/* Phase transition overlay */}
      {transitioning && transitionPhase && (
        <div className="phase-transition-overlay">
          <div className="phase-transition-inner">
            <div className="phase-transition-step">第 {transitionPhase.id + 1} 阶段</div>
            <div className="phase-transition-name">{transitionPhase.name}</div>
            <div className="phase-transition-desc">{transitionPhase.description}</div>
          </div>
        </div>
      )}

      {/* Top bar journey guide */}
      <div className="journey-guide">
        {/* Phase path */}
        <div className="journey-path">
          {PHASES.map((p, i) => (
            <div key={p.id} className="journey-step-wrap">
              {i > 0 && (
                <div className={`journey-connector ${phase >= p.id ? 'filled' : ''}`} />
              )}
              <div
                className={`journey-node ${
                  phase === p.id ? 'active' : phase > p.id ? 'done' : ''
                }`}
                title={p.name}
              >
                {phase > p.id ? '✓' : p.id + 1}
              </div>
            </div>
          ))}
        </div>

        {/* Current phase name + hint */}
        <div className="journey-label">
          <span className="journey-phase-name">{currentPhase.name}</span>
          <span className="journey-hint">{hints[phase] || ''}</span>
        </div>
      </div>
    </>
  );
}
