import { useState, useCallback, useRef, useEffect } from 'react';

const SILENCE_DELAY = 1600; // ms pause before auto-sending

export function useVoice(onResult, { autoStart = false } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [volume, setVolume] = useState(0);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const volumeRafRef = useRef(null);
  const isListeningRef = useRef(false);
  const onResultRef = useRef(onResult);
  const silenceTimerRef = useRef(null);
  const pendingTranscriptRef = useRef('');

  useEffect(() => { onResultRef.current = onResult; }, [onResult]);
  useEffect(() => { isListeningRef.current = isListening; }, [isListening]);

  // Initialize Speech Recognition (once)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'zh-CN';

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      if (interim) setInterimTranscript(interim);

      if (finalText.trim()) {
        pendingTranscriptRef.current += finalText;
        setInterimTranscript('');

        // Reset silence countdown — send after SILENCE_DELAY of no new speech
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const text = pendingTranscriptRef.current.trim();
          if (text) {
            pendingTranscriptRef.current = '';
            onResultRef.current?.(text);
          }
        }, SILENCE_DELAY);
      }
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        try { recognition.start(); } catch { /* browser may reject rapid restarts */ }
      }
    };

    recognitionRef.current = recognition;
  }, []);

  // Audio volume analyzer
  const cleanupAudio = useCallback(() => {
    if (volumeRafRef.current) { cancelAnimationFrame(volumeRafRef.current); volumeRafRef.current = null; }
    if (audioContextRef.current) { audioContextRef.current.close().catch(() => {}); audioContextRef.current = null; }
    analyserRef.current = null;
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setVolume(0);
  }, []);

  const startAudioAnalysis = useCallback(async () => {
    cleanupAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      audioContext.createMediaStreamSource(stream).connect(analyser);
      analyser.fftSize = 256;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setVolume(avg);
        volumeRafRef.current = requestAnimationFrame(tick);
      };
      volumeRafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      console.warn('Audio analysis unavailable:', err.message);
    }
  }, [cleanupAudio]);

  const startListening = useCallback(() => {
    if (isListeningRef.current) return;
    try { recognitionRef.current?.start(); } catch { /* may already be started */ }
    setIsListening(true);
    startAudioAnalysis();
  }, [startAudioAnalysis]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript('');
    pendingTranscriptRef.current = '';
    clearTimeout(silenceTimerRef.current);
    cleanupAudio();
  }, [cleanupAudio]);

  const toggleListening = useCallback(() => {
    if (isListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  // Auto-start when enabled (deferred to avoid synchronous setState in effect)
  useEffect(() => {
    if (!autoStart) return;
    const id = requestAnimationFrame(() => startListening());
    return () => cancelAnimationFrame(id);
  }, [autoStart, startListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return { isListening, volume, interimTranscript, startListening, stopListening, toggleListening };
}
