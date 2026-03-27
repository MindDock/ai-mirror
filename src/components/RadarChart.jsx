import { OCEAN_LABELS } from '../utils/psychology';

const SIZE = 180;
const CENTER = SIZE / 2;
const RADIUS = 65;
const LEVELS = 4;
const DIMS = Object.keys(OCEAN_LABELS); // O, C, E, A, N

function polarToCartesian(angle, r) {
  // Start from top (-90deg) and go clockwise
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: CENTER + r * Math.cos(rad),
    y: CENTER + r * Math.sin(rad),
  };
}

function getPolygonPoints(values, radius) {
  const angleStep = 360 / DIMS.length;
  return DIMS.map((dim, i) => {
    const val = values[dim] ?? 0;
    const r = (val / 100) * radius;
    return polarToCartesian(i * angleStep, r);
  });
}

export default function RadarChart({ ocean }) {
  const angleStep = 360 / DIMS.length;
  const hasData = DIMS.some((d) => ocean[d] !== null);

  return (
    <div className="radar-container">
      <div className="glass-card-title">OCEAN 人格</div>
      <svg
        className="radar-svg"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={SIZE}
        height={SIZE}
      >
        {/* Grid levels */}
        {Array.from({ length: LEVELS }, (_, level) => {
          const r = ((level + 1) / LEVELS) * RADIUS;
          const points = DIMS.map((_, i) => polarToCartesian(i * angleStep, r));
          return (
            <polygon
              key={level}
              className="radar-grid-line"
              points={points.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          );
        })}

        {/* Axis lines */}
        {DIMS.map((_, i) => {
          const end = polarToCartesian(i * angleStep, RADIUS);
          return (
            <line
              key={i}
              className="radar-axis"
              x1={CENTER}
              y1={CENTER}
              x2={end.x}
              y2={end.y}
            />
          );
        })}

        {/* Data polygon */}
        {hasData && (
          <>
            <polygon
              className="radar-data-area"
              points={getPolygonPoints(ocean, RADIUS)
                .map((p) => `${p.x},${p.y}`)
                .join(' ')}
            />
            {getPolygonPoints(ocean, RADIUS).map((p, i) =>
              ocean[DIMS[i]] !== null ? (
                <circle
                  key={i}
                  className="radar-data-point"
                  cx={p.x}
                  cy={p.y}
                  r={2.5}
                />
              ) : null
            )}
          </>
        )}

        {/* Labels */}
        {DIMS.map((dim, i) => {
          const labelR = RADIUS + 16;
          const pos = polarToCartesian(i * angleStep, labelR);
          const val = ocean[dim];
          return (
            <g key={dim}>
              <text className="radar-label" x={pos.x} y={pos.y}>
                {OCEAN_LABELS[dim].name}
              </text>
              {val !== null && (
                <text
                  className="radar-value"
                  x={pos.x}
                  y={pos.y + 11}
                >
                  {val}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
