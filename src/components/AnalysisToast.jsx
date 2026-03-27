export default function AnalysisToast({ trigger }) {
  if (!trigger) return null;
  // Re-mount on each trigger change → CSS animation restarts automatically
  return (
    <div key={trigger} className="analysis-toast">
      <div className="analysis-toast-dot" />
      <span>心镜分析已更新</span>
    </div>
  );
}
