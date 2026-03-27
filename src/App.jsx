import { useState, useCallback, useEffect } from 'react';
import { useMediaPipe } from './hooks/useMediaPipe';
import { useKimiChat } from './hooks/useKimiChat';
import { useVoice } from './hooks/useVoice';
import { useAssessments } from './hooks/useAssessments';
import { PHASES, EMOTION_LABELS } from './utils/psychology';
import { analyzeTextSentiment, detectEmotionalShift, checkCongruence } from './utils/textSentiment';
import ApiKeyModal from './components/ApiKeyModal';
import MirrorView from './components/MirrorView';
import MinimalTextDisplay from './components/MinimalTextDisplay';
import EmotionAura from './components/EmotionAura';
import FloatingTags from './components/FloatingTags';
import ProgressGuide from './components/ProgressGuide';
import VoiceVisualizer from './components/VoiceVisualizer';
import PsychDashboard from './components/PsychDashboard';
import LiveStatusBar from './components/LiveStatusBar';
import AnalysisToast from './components/AnalysisToast';
import { initAudioContext } from './utils/audioUtils';

export default function App() {
  const [apiKey, setApiKey] = useState(null);
  const [providerConfig, setProviderConfig] = useState(null);
  const [analysisTimestamp, setAnalysisTimestamp] = useState(null);

  // MediaPipe
  const {
    videoRef,
    canvasRef,
    latestFaceRef,
    latestPoseRef,
    isLoading: mpLoading,
    loadingStatus,
    error: mpError,
    cameraReady,
    emotionSnapshot,
    poseSnapshot,
  } = useMediaPipe();

  // Assessments
  const {
    assessments, phase, emotionHistory,
    textSentimentHistory,
    updateFromAI, addEmotionSnapshot,
    addTextSentiment, addCongruenceEvent, addEmotionShift,
  } = useAssessments();

  // Build context string from current detection data + text sentiment
  const getContext = useCallback(() => {
    const parts = [];
    if (emotionSnapshot) {
      const label = EMOTION_LABELS[emotionSnapshot.dominant];
      if (label) parts.push(`表情情绪：${label.name}`);
    }
    if (poseSnapshot) {
      const posture = poseSnapshot.openness > 0.5 ? '开放' : '内收';
      const tension = poseSnapshot.tension > 0.5 ? '紧张' : '放松';
      parts.push(`肢体姿态：${posture}、${tension}`);
      if (poseSnapshot.leanCategory !== 'upright') {
        parts.push(`身体${poseSnapshot.leanCategory === 'forward' ? '前倾' : '后仰'}`);
      }
    }
    // Include recent text sentiment summary
    if (textSentimentHistory.length > 0) {
      const latest = textSentimentHistory[textSentimentHistory.length - 1];
      const valenceDesc = latest.valence > 0.2 ? '积极' : latest.valence < -0.2 ? '消极' : '中性';
      parts.push(`语言情绪倾向：${valenceDesc}`);
      if (latest.hedgingLevel > 0.3) parts.push('语言中有较多不确定表达');
      if (latest.selfRefCount > 3) parts.push('频繁自我指称');
    }
    return parts.length > 0 ? parts.join('；') : null;
  }, [emotionSnapshot, poseSnapshot, textSentimentHistory]);

  // Chat
  const { messages, isStreaming, streamingText, error: chatError, retryInfo, sendMessage: rawSendMessage, abortChat, startConversation } =
    useKimiChat(apiKey, phase, getContext, providerConfig);

  // Wrap sendMessage to also analyze text sentiment
  const sendMessage = useCallback((text) => {
    // Analyze text sentiment before sending
    const sentiment = analyzeTextSentiment(text);
    addTextSentiment(sentiment);

    // Check congruence with current facial expression
    if (emotionSnapshot) {
      const congruence = checkCongruence(emotionSnapshot, sentiment);
      addCongruenceEvent(congruence);
    }

    // Detect emotional shifts
    const shift = detectEmotionalShift([...textSentimentHistory, sentiment]);
    if (shift) addEmotionShift(shift);

    rawSendMessage(text);
  }, [rawSendMessage, emotionSnapshot, textSentimentHistory, addTextSentiment, addCongruenceEvent, addEmotionShift]);

  // Voice Interaction
  const { isListening, volume, interimTranscript, toggleListening } = useVoice(
    (transcript) => {
      if (transcript.trim()) {
        if (isStreaming) {
          abortChat();
        }
        sendMessage(transcript);
      }
    }
  );

  // Process AI assessment updates
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.role === 'assistant') {
      if (lastMsg.assessment) {
        console.log('[心镜] 更新评估数据:', lastMsg.assessment);
        updateFromAI(lastMsg.assessment);
        setTimeout(() => setAnalysisTimestamp(Date.now()), 0);
      } else {
        console.warn('[心镜] AI消息无评估数据，可能解析失败');
      }
    }
  }, [messages, updateFromAI]);

  // Track emotion history
  useEffect(() => {
    if (emotionSnapshot) {
      addEmotionSnapshot(emotionSnapshot);
    }
  }, [emotionSnapshot, addEmotionSnapshot]);

  // Handle provider confirmation
  const handleApiKeyConfirm = useCallback(
    ({ apiKey, apiBase, model, providerName }) => {
      initAudioContext(); // Initialize audio context on first user interaction
      setApiKey(apiKey);
      setProviderConfig({ apiBase, model, providerName });
      
      // Auto-start ambient listening
      if (!isListening) {
        toggleListening();
      }
    },
    [isListening, toggleListening]
  );

  // Auto-start conversation when API key is set
  useEffect(() => {
    if (apiKey && messages.length === 0 && !isStreaming) {
      startConversation();
    }
  }, [apiKey, messages.length, isStreaming, startConversation]);

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="app-header">
        <div className="app-title">
          <div className="title-accent" />
          <h1>AI心镜</h1>
        </div>
        <ProgressGuide phase={phase} />
        <div className="header-status">
          <span className={`status-dot ${cameraReady ? 'active' : ''}`} />
          <span>{cameraReady ? '摄像头已连接' : '等待摄像头...'}</span>
          <span className={`status-dot ${apiKey ? 'active' : ''}`} />
          <span>{providerConfig ? `已连接: ${providerConfig.providerName}` : '等待配置AI'}</span>
        </div>
      </header>


      {/* Main content (Mirror as background) */}
      <main className="main-content">
        <MirrorView
          videoRef={videoRef}
          canvasRef={canvasRef}
          latestFaceRef={latestFaceRef}
          latestPoseRef={latestPoseRef}
          isLoading={mpLoading}
          loadingStatus={loadingStatus}
          error={mpError}
          cameraReady={cameraReady}
          emotionSnapshot={emotionSnapshot}
          poseSnapshot={poseSnapshot}
        />

        <EmotionAura emotionSnapshot={emotionSnapshot} poseSnapshot={poseSnapshot} />
        <FloatingTags assessments={assessments} emotionSnapshot={emotionSnapshot} />

        <LiveStatusBar
          emotionSnapshot={emotionSnapshot}
          poseSnapshot={poseSnapshot}
          isListening={isListening}
        />

        <div className="minimal-ui-overlay">
          <MinimalTextDisplay
            messages={messages}
            isStreaming={isStreaming}
            streamingText={streamingText}
            error={chatError}
            retryInfo={retryInfo}
          />
          
          {apiKey && (
            <VoiceVisualizer
              volume={volume}
              active={isListening}
              interimTranscript={interimTranscript}
              color={emotionSnapshot ? (EMOTION_LABELS[emotionSnapshot.dominant]?.color || '#80cbc4') : '#80cbc4'}
            />
          )}
        </div>

        <PsychDashboard
          assessments={assessments}
          emotionHistory={emotionHistory}
        />

        <AnalysisToast trigger={analysisTimestamp} />
      </main>

      {/* API Key Modal */}
      {!apiKey && <ApiKeyModal onConfirm={handleApiKeyConfirm} />}
    </div>
  );
}
