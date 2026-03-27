import { useEffect, useCallback } from 'react';
import { drawFaceMesh, drawPoseSkeleton } from '../utils/drawingUtils';
import { EMOTION_LABELS } from '../utils/psychology';
import WaterRipple from './WaterRipple';

export default function MirrorView({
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
}) {
  // Canvas drawing (single frame, no recursive RAF)
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.parentElement.getBoundingClientRect();
    if (canvas.width !== rect.width || canvas.height !== rect.height) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const face = latestFaceRef.current;
    if (face?.faceLandmarks?.[0]) {
      drawFaceMesh(ctx, face.faceLandmarks[0], canvas.width, canvas.height);
    }

    const pose = latestPoseRef.current;
    if (pose?.landmarks?.[0]) {
      drawPoseSkeleton(ctx, pose.landmarks[0], canvas.width, canvas.height);
    }
  }, [canvasRef, videoRef, latestFaceRef, latestPoseRef]);

  // RAF loop managed by useEffect
  useEffect(() => {
    if (!cameraReady) return;
    let rafId;
    const loop = () => {
      draw();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [cameraReady, draw]);

  const emotionLabel = emotionSnapshot
    ? EMOTION_LABELS[emotionSnapshot.dominant]
    : null;

  const emotionColor = emotionLabel?.color || 'rgba(128, 203, 196, 0.3)';

  const poseLabels = poseSnapshot
    ? {
        openness: poseSnapshot.openness > 0.5 ? '开放' : '内收',
        tension: poseSnapshot.tension > 0.5 ? '紧张' : '放松',
        lean: poseSnapshot.leanCategory === 'forward'
          ? '前倾'
          : poseSnapshot.leanCategory === 'backward'
            ? '后仰'
            : '端正',
        tilt: poseSnapshot.tiltCategory === 'straight'
          ? '正'
          : poseSnapshot.tiltCategory === 'left'
            ? '左倾'
            : '右倾',
      }
    : null;

  return (
    <div className="mirror-panel">
      <div className="mirror-container">
        <video
          ref={videoRef}
          className="mirror-video"
          playsInline
          muted
        />
        <canvas ref={canvasRef} className="mirror-canvas" />

        {/* Water surface overlay */}
        <div className="water-surface-overlay" />

        {/* Soft vignette */}
        <div className="mirror-vignette" />

        {/* Emotion ambient glow */}
        {emotionSnapshot && (
          <div
            className="emotion-ambient-ring"
            style={{ '--emotion-color': emotionColor }}
          />
        )}

        {/* Water ripple on emotion change */}
        <WaterRipple
          trigger={emotionSnapshot?.dominant}
          color={emotionColor}
        />

        {/* Floating emotion indicator */}
        {emotionLabel && (
          <div className="emotion-float-indicator">
            <span className="emotion-float-text">{emotionLabel.name}</span>
          </div>
        )}

        {/* Floating pose indicator */}
        {poseLabels && (
          <div className="pose-float-indicator">
            <div className="pose-float-item">
              姿态<span className="pose-float-value">{poseLabels.openness}</span>
            </div>
            <div className="pose-float-item">
              状态<span className="pose-float-value">{poseLabels.tension}</span>
            </div>
            <div className="pose-float-item">
              身体<span className="pose-float-value">{poseLabels.lean}</span>
            </div>
            <div className="pose-float-item">
              头部<span className="pose-float-value">{poseLabels.tilt}</span>
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {isLoading && (
          <div className="mirror-loading">
            <div className="loading-spinner" />
            <p>{loadingStatus}</p>
          </div>
        )}

        {/* Error overlay */}
        {error && (
          <div className="mirror-error">
            <p>{error}</p>
            <button
              className="btn-modal-secondary"
              onClick={() => window.location.reload()}
            >
              刷新重试
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
