import { useEffect, useRef } from 'react';
import { playTypewriterSound } from '../utils/audioUtils';
import { stripAssessmentForDisplay } from '../utils/kimiApi';

export default function MinimalTextDisplay({
  messages,
  isStreaming,
  streamingText,
  error,
  retryInfo,
}) {
  const prevTextLengthRef = useRef(0);

  // Strip assessment block — use position-based utility (reliable during streaming)
  const displayStreamText = stripAssessmentForDisplay(streamingText);

  // Typewriter audio effect
  useEffect(() => {
    if (isStreaming && displayStreamText.length > prevTextLengthRef.current) {
      playTypewriterSound();
    }
    prevTextLengthRef.current = displayStreamText.length;
  }, [displayStreamText, isStreaming]);

  // Find the last completed assistant message if not streaming
  const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
  const displayText = isStreaming ? displayStreamText : (lastAssistantMessage?.content || '');

  return (
    <div className="minimal-text-display">
      <div className="text-content">
        {displayText || (messages.length === 0 && !isStreaming ? '静候连接，与你的内心对话即将开始...' : '')}
        {isStreaming && <span className="streaming-cursor" />}
      </div>

      {isStreaming && !displayStreamText && !retryInfo && (
        <div className="chat-thinking">
          <span className="thinking-dots">
            <span /><span /><span />
          </span>
        </div>
      )}

      {retryInfo && (
        <div className="chat-retry">
          请求频率受限，正在等待重试 ({retryInfo.attempt}/{retryInfo.maxRetries})...
        </div>
      )}

      {error && <div className="chat-error">{error}</div>}
    </div>
  );
}
