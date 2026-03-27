import { useRef, useCallback, useEffect } from 'react';

export default function WaterRipple({ trigger, color = 'rgba(128, 203, 196, 0.4)' }) {
  const containerRef = useRef(null);
  const prevTriggerRef = useRef(trigger);

  const spawnRipple = useCallback((rippleColor) => {
    const container = containerRef.current;
    if (!container) return;

    const el = document.createElement('div');
    el.className = 'water-ripple-circle';
    el.style.borderColor = rippleColor;
    container.appendChild(el);

    // Remove after animation completes
    setTimeout(() => {
      el.remove();
    }, 2400);
  }, []);

  useEffect(() => {
    if (!trigger || trigger === prevTriggerRef.current) return;
    prevTriggerRef.current = trigger;
    spawnRipple(color);
  }, [trigger, color, spawnRipple]);

  return <div ref={containerRef} className="water-ripple-container" />;
}
