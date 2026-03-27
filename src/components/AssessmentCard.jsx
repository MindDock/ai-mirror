export default function AssessmentCard({ title, value, maxValue = 100, color = 'cyan', children }) {
  const hasValue = value !== null && value !== undefined;

  return (
    <div className="assessment-card">
      <div className="assessment-card-title">{title}</div>
      {children ? (
        children
      ) : hasValue ? (
        <>
          <div className="assessment-card-value">{value}</div>
          <div className="assessment-bar">
            <div
              className={`assessment-bar-fill ${color}`}
              style={{ width: `${(value / maxValue) * 100}%` }}
            />
          </div>
        </>
      ) : (
        <div className="assessment-card-value empty">待评估</div>
      )}
    </div>
  );
}
