import { useEffect, useRef } from 'react';

export default function VoiceVisualizer({ volume, active, color = '#80cbc4', interimTranscript }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrame;

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
      ctx.scale(dpr, dpr);
    };
    resize();

    const render = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.save();
      ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const centerY = height / 2;
      const points = 60;
      const step = width / points;
      const now = Date.now();
      const volFactor = active ? Math.min(volume / 100, 1) : 0.03;

      // Draw multiple wave layers
      for (let layer = 0; layer < 3; layer++) {
        const layerOpacity = active ? (0.6 - layer * 0.15) : (0.15 - layer * 0.04);
        const speed = 0.002 + layer * 0.001;
        const amp = (0.35 - layer * 0.08) * volFactor * height;

        ctx.beginPath();
        for (let i = 0; i <= points; i++) {
          const x = i * step;
          const t = i / points;
          // Envelope: fade at edges
          const envelope = Math.sin(t * Math.PI);
          const wave1 = Math.sin(t * Math.PI * 3 + now * speed) * amp * envelope;
          const wave2 = Math.sin(t * Math.PI * 5 + now * (speed * 1.3)) * amp * 0.3 * envelope;
          const y = centerY + wave1 + wave2;

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = color;
        ctx.globalAlpha = layerOpacity;
        ctx.lineWidth = active ? (2.5 - layer * 0.5) : 1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (active && layer === 0) {
          ctx.shadowBlur = 12;
          ctx.shadowColor = color;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.stroke();
      }

      ctx.restore();
      animationFrame = requestAnimationFrame(render);
    };

    const onResize = () => resize();
    window.addEventListener('resize', onResize);
    render();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', onResize);
    };
  }, [volume, active, color]);

  return (
    <div className="voice-viz-container">
      <canvas ref={canvasRef} className="voice-viz-canvas" />
      {active && interimTranscript && (
        <div className="voice-viz-transcript">
          {interimTranscript}
          <span className="voice-viz-cursor" />
        </div>
      )}
      {active && !interimTranscript && (
        <div className="voice-viz-hint">
          聆听中...
        </div>
      )}
    </div>
  );
}
