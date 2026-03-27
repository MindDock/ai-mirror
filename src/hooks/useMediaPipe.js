import { useRef, useState, useEffect, useCallback } from 'react';
import { FilesetResolver, FaceLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';
import { detectEmotion, resetEmotionDetector } from '../utils/emotionDetector';
import { analyzePose } from '../utils/poseAnalyzer';

const DETECTION_INTERVAL = 1000 / 15; // ~15fps
const SNAPSHOT_INTERVAL = 800; // 0.8s for real-time feel

export function useMediaPipe() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const poseLandmarkerRef = useRef(null);
  const latestFaceRef = useRef(null);
  const latestPoseRef = useRef(null);
  const animFrameRef = useRef(null);
  const lastDetectTimeRef = useRef(0);
  const snapshotTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const [isLoading, setIsLoading] = useState(true);
  const [loadingStatus, setLoadingStatus] = useState('正在加载AI模型...');
  const [error, setError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [emotionSnapshot, setEmotionSnapshot] = useState(null);
  const [poseSnapshot, setPoseSnapshot] = useState(null);

  const initModels = useCallback(async () => {
    try {
      setLoadingStatus('正在初始化视觉引擎...');
      const vision = await FilesetResolver.forVisionTasks('/wasm');

      if (!mountedRef.current) return;

      setLoadingStatus('正在加载人脸识别模型...');
      const face = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      });

      if (!mountedRef.current) return;

      setLoadingStatus('正在加载姿态检测模型...');
      const pose = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      });

      if (!mountedRef.current) return;

      faceLandmarkerRef.current = face;
      poseLandmarkerRef.current = pose;
      setIsLoading(false);
    } catch (err) {
      console.error('MediaPipe init error:', err);
      if (mountedRef.current) {
        setError('AI模型加载失败，请检查网络后刷新重试');
        setIsLoading(false);
      }
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      if (videoRef.current && mountedRef.current) {
        if (videoRef.current.srcObject !== stream) {
          videoRef.current.srcObject = stream;
        }
        try {
          await videoRef.current.play();
        } catch (playErr) {
          // Playback might be interrupted by a new request or re-render
          if (playErr.name !== 'AbortError') throw playErr;
        }
        setCameraReady(true);
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Camera error:', err);
      if (mountedRef.current) {
        setError('无法访问摄像头，请确认已授权浏览器使用摄像头');
      }
    }
  }, []);

  const detect = useCallback(() => {
    const now = performance.now();

    if (
      now - lastDetectTimeRef.current >= DETECTION_INTERVAL &&
      videoRef.current &&
      videoRef.current.readyState >= 2 &&
      faceLandmarkerRef.current
    ) {
      lastDetectTimeRef.current = now;
      const timestamp = Math.round(now);

      try {
        const faceResult = faceLandmarkerRef.current.detectForVideo(
          videoRef.current,
          timestamp
        );
        latestFaceRef.current = faceResult;

        if (poseLandmarkerRef.current) {
          const poseResult = poseLandmarkerRef.current.detectForVideo(
            videoRef.current,
            timestamp
          );
          latestPoseRef.current = poseResult;
        }
      } catch {
        // timing errors are expected occasionally
      }
    }

    animFrameRef.current = requestAnimationFrame(detect);
  }, []);

  // Snapshot sampling
  useEffect(() => {
    if (!cameraReady) return;

    snapshotTimerRef.current = setInterval(() => {
      const face = latestFaceRef.current;
      if (face?.faceBlendshapes?.[0]?.categories) {
        const emotion = detectEmotion(face.faceBlendshapes[0].categories);
        setEmotionSnapshot(emotion);
      }

      const pose = latestPoseRef.current;
      if (pose?.landmarks?.[0]) {
        const poseData = analyzePose(pose.landmarks[0]);
        setPoseSnapshot(poseData);
      }
    }, SNAPSHOT_INTERVAL);

    return () => clearInterval(snapshotTimerRef.current);
  }, [cameraReady]);

  // Init
  useEffect(() => {
    mountedRef.current = true;
    const video = videoRef.current; // capture ref locally for cleanup
    initModels();
    startCamera();

    return () => {
      mountedRef.current = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (snapshotTimerRef.current) clearInterval(snapshotTimerRef.current);
      if (video?.srcObject) {
        video.srcObject.getTracks().forEach((t) => t.stop());
      }
      resetEmotionDetector();
    };
  }, [initModels, startCamera]);

  // Start detection loop when ready
  useEffect(() => {
    if (cameraReady && !isLoading && !error) {
      animFrameRef.current = requestAnimationFrame(detect);
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [cameraReady, isLoading, error, detect]);

  return {
    videoRef,
    canvasRef,
    latestFaceRef,
    latestPoseRef,
    isLoading,
    loadingStatus,
    error,
    cameraReady,
    emotionSnapshot,
    poseSnapshot,
  };
}
