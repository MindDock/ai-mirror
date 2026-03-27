import { useEffect, useRef } from 'react';
import { PHASES, EMOTION_LABELS } from '../utils/psychology';
import { stripAssessmentForDisplay } from '../utils/kimiApi';

export default function AIOverlay({
  messages,
  isStreaming,
  streamingText,
  retryInfo,
  error,
  phase,
  isListening,
  volume,
  interimTranscript,
  emotionSnapshot,
}) {
  const textRef = useRef(null);

  const displayStream = stripAssessmentForDisplay(streamingText);

  // Last assistant message for display
  const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant');
  const displayText = isStreaming ? displayStream : (lastAssistant?.content || '');

  const emotionColor = emotionSnapshot
    ? (EMOTION_LABELS[emotionSnapshot.dominant]?.color || 'rgba(128,203,196,0.6)')
    : 'rgba(128,203,196,0.4)';

  // Volume bar widths (12 bars)
  const bars = Array.from({ length: 12 }, (_, i) => {
    const center = 5.5;
    const dist = Math.abs(i - center) / center;
    const factor = isListening ? Math.max(0.1, (1 - dist) * (volume / 80)) : 0.08;
    return Math.max(8, Math.min(32, factor * 32));
  });

  useEffect(() => {
    textRef.current?.scrollTo({ top: textRef.current.scrollHeight, behavior: 'smooth' });
  }, [displayText]);

  return (
    <div className="ai-overlay">
      {/* Phase indicator — top center */}
      <div className="ai-phase-badge">
        <span className="ai-phase-dot" />
        {PHASES[phase]?.name || '破冰'}
      </div>

      {/* Voice input region — center bottom */}
      <div className="ai-voice-region">
        {/* Voice waveform bars */}
        <div className="ai-voice-bars" style={{ '--emotion-color': emotionColor }}>
          {bars.map((h, i) => (
            <div
              key={i}
              className="ai-voice-bar"
              style={{
                height: `${h}px`,
                animationDelay: `${i * 60}ms`,
              }}
            />
          ))}
        </div>

        {/* Interim transcript */}
        {interimTranscript && (
          <div className="ai-interim-text">
            {interimTranscript}
            <span className="ai-interim-cursor" />
          </div>
        )}
      </div>

      {/* AI response — bottom panel */}
      <div className="ai-response-panel" style={{ '--emotion-color': emotionColor }}>
        {retryInfo && (
          <div className="ai-retry-notice">
            ⏳ 稍等片刻，重试中 ({retryInfo.attempt}/{retryInfo.maxRetries})
          </div>
        )}

        {error && (
          <div className="ai-error-notice">{error}</div>
        )}

        {!displayText && !isStreaming && (
          <div className="ai-response-empty">
            {isListening ? '聆听中...' : '等待连接...'}
          </div>
        )}

        {isStreaming && !displayText && !retryInfo && (
          <div className="ai-thinking">
            <span /><span /><span />
          </div>
        )}

        {displayText && (
          <div ref={textRef} className="ai-response-text">
            {displayText}
            {isStreaming && <span className="ai-stream-cursor" />}
          </div>
        )}
      </div>
    </div>
  );
}
