import { useReducer, useCallback, useRef, useEffect } from 'react';
import { streamChat, buildSystemPrompt, parseAssessment } from '../utils/kimiApi';

const initialState = {
  messages: [],
  fullHistory: [],
  isStreaming: false,
  streamingText: '',
  error: null,
  retryInfo: null,
};

function chatReducer(state, action) {
  switch (action.type) {
    case 'ADD_USER_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, { role: 'user', content: action.payload }],
        fullHistory: [
          ...state.fullHistory,
          { role: 'user', content: action.payload },
        ],
      };
    case 'START_STREAM':
      return { ...state, isStreaming: true, streamingText: '', error: null, retryInfo: null };
    case 'STREAM_CHUNK':
      return { ...state, streamingText: state.streamingText + action.payload, retryInfo: null };
    case 'RETRY':
      return { ...state, retryInfo: action.payload };
    case 'ABORT_STREAM':
    case 'END_STREAM': {
      const { text, assessment } = parseAssessment(state.streamingText);
      return {
        ...state,
        isStreaming: false,
        streamingText: '',
        retryInfo: null,
        messages: [
          ...state.messages,
          { role: 'assistant', content: text, assessment },
        ],
        fullHistory: [
          ...state.fullHistory,
          { role: 'assistant', content: state.streamingText },
        ],
      };
    }
    case 'STREAM_ERROR':
      return {
        ...state,
        isStreaming: false,
        streamingText: '',
        retryInfo: null,
        error: action.payload,
      };
    case 'CLEAR':
      return initialState;
    default:
      return state;
  }
}

export function useKimiChat(apiKey, phase, getContext, providerConfig = {}) {
  const { apiBase, model } = providerConfig || {};
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const abortControllerRef = useRef(null);
  // Track how many user messages have been sent in the current phase
  const phaseRef = useRef(phase);
  const msgCountInPhaseRef = useRef(0);
  useEffect(() => {
    if (phaseRef.current !== phase) {
      phaseRef.current = phase;
      msgCountInPhaseRef.current = 0;
    }
  }, [phase]);

  // Use ref for streaming guard to avoid recreating sendMessage on every stream toggle
  const isStreamingRef = useRef(false);
  useEffect(() => { isStreamingRef.current = state.isStreaming; }, [state.isStreaming]);

  const abortChat = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const onRetry = useCallback((info) => {
    dispatch({ type: 'RETRY', payload: info });
  }, []);

  const sendMessage = useCallback(
    async (userMessage) => {
      if (!apiKey || isStreamingRef.current) return;

      let contextMessage = userMessage;
      if (getContext) {
        const ctx = getContext();
        if (ctx) {
          contextMessage = `${userMessage}\n\n[系统上下文-用户不可见] 用户当前状态：${ctx}`;
        }
      }

      dispatch({ type: 'ADD_USER_MESSAGE', payload: userMessage });
      dispatch({ type: 'START_STREAM' });
      msgCountInPhaseRef.current += 1;

      const systemMsg = { role: 'system', content: buildSystemPrompt(phase, msgCountInPhaseRef.current) };
      const messages = [
        systemMsg,
        ...state.fullHistory,
        { role: 'user', content: contextMessage },
      ];

      abortControllerRef.current = new AbortController();

      try {
        for await (const chunk of streamChat(apiKey, messages, apiBase, model, { 
          onRetry,
          signal: abortControllerRef.current.signal
        })) {
          dispatch({ type: 'STREAM_CHUNK', payload: chunk });
        }
        dispatch({ type: 'END_STREAM' });
      } catch (err) {
        if (err.name === 'AbortError') {
          dispatch({ type: 'ABORT_STREAM' });
        } else {
          dispatch({ type: 'STREAM_ERROR', payload: err.message });
        }
      } finally {
        abortControllerRef.current = null;
      }
    },
    [apiKey, phase, state.fullHistory, getContext, apiBase, model, onRetry]
  );

  const startConversation = useCallback(async () => {
    if (!apiKey || isStreamingRef.current) return;

    dispatch({ type: 'START_STREAM' });

    const systemMsg = { role: 'system', content: buildSystemPrompt(0) };
    const messages = [
      systemMsg,
      {
        role: 'user',
        content:
          '[系统指令] 请开始破冰对话，用温暖友好的方式向用户打招呼并介绍自己。这是你作为心镜AI的第一句话。',
      },
    ];

    abortControllerRef.current = new AbortController();

    try {
      for await (const chunk of streamChat(apiKey, messages, apiBase, model, { 
        onRetry,
        signal: abortControllerRef.current.signal
      })) {
        dispatch({ type: 'STREAM_CHUNK', payload: chunk });
      }
      dispatch({ type: 'END_STREAM' });
    } catch (err) {
      if (err.name === 'AbortError') {
        dispatch({ type: 'ABORT_STREAM' });
      } else {
        dispatch({ type: 'STREAM_ERROR', payload: err.message });
      }
    } finally {
      abortControllerRef.current = null;
    }
  }, [apiKey, apiBase, model, onRetry]);

  return {
    messages: state.messages,
    isStreaming: state.isStreaming,
    streamingText: state.streamingText,
    error: state.error,
    retryInfo: state.retryInfo,
    abortChat,
    sendMessage,
    startConversation,
  };
}
