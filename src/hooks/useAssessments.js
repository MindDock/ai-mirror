import { useReducer, useCallback } from 'react';
import { INITIAL_ASSESSMENTS } from '../utils/psychology';

function mergeDeep(current, update) {
  if (!update) return current;
  const merged = { ...current };

  for (const [key, val] of Object.entries(update)) {
    if (val === null || val === undefined) continue;
    if (typeof val === 'object' && !Array.isArray(val) && typeof current[key] === 'object') {
      merged[key] = mergeDeep(current[key], val);
    } else {
      merged[key] = val;
    }
  }

  return merged;
}

function assessmentReducer(state, action) {
  switch (action.type) {
    case 'UPDATE':
      return {
        ...state,
        data: mergeDeep(state.data, action.payload),
        phase: action.payload.nextPhase ?? state.phase,
        history: [...state.history, { timestamp: Date.now(), ...action.payload }],
      };
    case 'ADD_EMOTION':
      return {
        ...state,
        emotionHistory: [...state.emotionHistory.slice(-59), action.payload],
      };
    case 'ADD_TEXT_SENTIMENT':
      return {
        ...state,
        textSentimentHistory: [...state.textSentimentHistory.slice(-29), action.payload],
      };
    case 'ADD_CONGRUENCE_EVENT':
      return {
        ...state,
        congruenceEvents: [...state.congruenceEvents.slice(-19), action.payload],
      };
    case 'ADD_EMOTION_SHIFT':
      return {
        ...state,
        emotionShifts: [...state.emotionShifts.slice(-9), action.payload],
      };
    case 'RESET':
      return {
        data: { ...INITIAL_ASSESSMENTS },
        phase: 0,
        history: [],
        emotionHistory: [],
        textSentimentHistory: [],
        congruenceEvents: [],
        emotionShifts: [],
      };
    default:
      return state;
  }
}

export function useAssessments() {
  const [state, dispatch] = useReducer(assessmentReducer, {
    data: { ...INITIAL_ASSESSMENTS },
    phase: 0,
    history: [],
    emotionHistory: [],
    textSentimentHistory: [],
    congruenceEvents: [],
    emotionShifts: [],
  });

  const updateFromAI = useCallback((assessment) => {
    if (assessment) {
      dispatch({ type: 'UPDATE', payload: assessment });
    }
  }, []);

  const addEmotionSnapshot = useCallback((emotion) => {
    if (emotion) {
      dispatch({
        type: 'ADD_EMOTION',
        payload: { ...emotion, timestamp: Date.now() },
      });
    }
  }, []);

  const addTextSentiment = useCallback((sentiment) => {
    if (sentiment) {
      dispatch({
        type: 'ADD_TEXT_SENTIMENT',
        payload: { ...sentiment, timestamp: Date.now() },
      });
    }
  }, []);

  const addCongruenceEvent = useCallback((event) => {
    if (event && !event.congruent) {
      dispatch({
        type: 'ADD_CONGRUENCE_EVENT',
        payload: { ...event, timestamp: Date.now() },
      });
    }
  }, []);

  const addEmotionShift = useCallback((shift) => {
    if (shift) {
      dispatch({
        type: 'ADD_EMOTION_SHIFT',
        payload: { ...shift, timestamp: Date.now() },
      });
    }
  }, []);

  return {
    assessments: state.data,
    phase: state.phase,
    emotionHistory: state.emotionHistory,
    textSentimentHistory: state.textSentimentHistory,
    congruenceEvents: state.congruenceEvents,
    emotionShifts: state.emotionShifts,
    updateFromAI,
    addEmotionSnapshot,
    addTextSentiment,
    addCongruenceEvent,
    addEmotionShift,
  };
}
