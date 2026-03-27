import { useState } from 'react';
import RadarChart from './RadarChart';
import AssessmentCard from './AssessmentCard';
import { ATTACHMENT_STYLES, EMOTION_LABELS } from '../utils/psychology';

const TABS = [
  { id: 'overview', label: '总览' },
  { id: 'ocean', label: '人格画像' },
  { id: 'attachment', label: '关系模式' },
  { id: 'resilience', label: '心理弹性' },
  { id: 'emotion', label: '情绪轨迹' },
];

export default function PsychDashboard({ assessments, emotionHistory }) {
  const [expanded, setExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const hasAnyData =
    Object.values(assessments.ocean).some((v) => v !== null) ||
    assessments.selfEsteem !== null ||
    assessments.selfClarity !== null ||
    Object.values(assessments.attachment).some((v) => v !== null) ||
    Object.values(assessments.resilience).some((v) => v !== null) ||
    emotionHistory.length > 0;

  return (
    <div className={`dashboard-panel ${expanded ? 'expanded' : 'collapsed'}`}>
      {/* Tab bar */}
      <div className="dashboard-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`dashboard-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab.id);
              if (!expanded) setExpanded(true);
            }}
          >
            {tab.label}
          </button>
        ))}
        <button
          className="dashboard-toggle"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? '收起' : '展开'}
        </button>
      </div>

      {/* Content */}
      {expanded && (
        !hasAnyData ? (
          <div className="dashboard-empty">
            心理评估数据将随对话推进逐步呈现...
          </div>
        ) : (
          <div className="dashboard-content">
            {/* Overview tab */}
            {activeTab === 'overview' && (
              <>
                <div className="dashboard-section">
                  <RadarChart ocean={assessments.ocean} />
                </div>
                <div className="dashboard-section">
                  <AssessmentCard title="自尊水平" value={assessments.selfEsteem} color="cyan" />
                </div>
                <div className="dashboard-section">
                  <AssessmentCard title="自我清晰度" value={assessments.selfClarity} color="purple" />
                </div>
                {emotionHistory.length > 0 && (
                  <div className="dashboard-section">
                    <AssessmentCard title="情绪轨迹">
                      <div className="emotion-mini-chart">
                        {emotionHistory.map((e, i) => {
                          const color = EMOTION_LABELS[e.dominant]?.color || '#556677';
                          const score = e.scores[e.dominant] || 0;
                          return (
                            <div
                              key={i}
                              className="emotion-bar"
                              style={{
                                height: `${Math.max(12, score * 100)}%`,
                                background: color,
                              }}
                            />
                          );
                        })}
                      </div>
                    </AssessmentCard>
                  </div>
                )}
              </>
            )}

            {/* OCEAN tab */}
            {activeTab === 'ocean' && (
              <>
                <div className="dashboard-section">
                  <RadarChart ocean={assessments.ocean} />
                </div>
                <div className="dashboard-section">
                  <AssessmentCard title="自尊水平" value={assessments.selfEsteem} color="cyan" />
                </div>
                <div className="dashboard-section">
                  <AssessmentCard title="自我清晰度" value={assessments.selfClarity} color="purple" />
                </div>
              </>
            )}

            {/* Attachment tab */}
            {activeTab === 'attachment' && (
              <div className="dashboard-section">
                <AssessmentCard title="依恋风格">
                  <div className="attachment-grid">
                    {Object.entries(ATTACHMENT_STYLES).map(([key, style]) => (
                      <div key={key} className="attachment-item">
                        <span
                          className="attachment-dot"
                          style={{ background: style.color }}
                        />
                        <span>{style.name}</span>
                        <span
                          className="attachment-score"
                          style={{ color: assessments.attachment[key] != null ? style.color : 'var(--text-dim)' }}
                        >
                          {assessments.attachment[key] ?? '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </AssessmentCard>
              </div>
            )}

            {/* Resilience tab */}
            {activeTab === 'resilience' && (
              <div className="dashboard-section">
                <AssessmentCard title="心理弹性">
                  <div className="resilience-bars">
                    {[
                      { key: 'coping', label: '应对' },
                      { key: 'adaptation', label: '适应' },
                      { key: 'recovery', label: '恢复' },
                    ].map(({ key, label }) => (
                      <div key={key} className="resilience-item">
                        <span className="resilience-label">{label}</span>
                        <div className="resilience-bar-track">
                          <div
                            className="resilience-bar-fill"
                            style={{
                              width: assessments.resilience[key] != null
                                ? `${assessments.resilience[key]}%`
                                : '0%',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </AssessmentCard>
              </div>
            )}

            {/* Emotion timeline tab */}
            {activeTab === 'emotion' && (
              <div className="dashboard-section" style={{ minWidth: 300 }}>
                <AssessmentCard title="情绪轨迹">
                  {emotionHistory.length > 0 ? (
                    <div className="emotion-timeline">
                      {emotionHistory.map((e, i) => {
                        const color = EMOTION_LABELS[e.dominant]?.color || '#556677';
                        return (
                          <div
                            key={i}
                            className="emotion-timeline-dot"
                            style={{ background: color }}
                            title={`${EMOTION_LABELS[e.dominant]?.name || e.dominant}`}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                      等待情绪数据...
                    </div>
                  )}
                </AssessmentCard>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
