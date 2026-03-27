import { useState } from 'react';
import { testConnection } from '../utils/kimiApi';

const PROVIDERS = [
  {
    id: 'kimi',
    name: 'Kimi AI',
    description: '连接Kimi AI，开启你的心灵探索之旅',
    apiBase: 'https://api.moonshot.cn/v1',
    model: 'moonshot-v1-32k',
    needsKey: true,
    steps: [
      { text: <>访问{' '}<a href="https://platform.moonshot.cn" target="_blank" rel="noopener noreferrer">platform.moonshot.cn</a>{' '}注册账号</> },
      { text: '在控制台创建API Key并复制' },
      { text: '粘贴到下方并测试连接' },
    ],
  },
  {
    id: 'local',
    name: 'Free Token Router',
    description: '连接本地 Free Token Router 服务',
    apiBase: 'http://localhost:18000/v1',
    model: 'auto',
    needsKey: false,
    steps: [
      { text: '确保本地 Free Token Router 服务已启动' },
      { text: <>服务地址：<code>http://localhost:18000/v1</code></> },
      { text: '点击测试连接或直接开始' },
    ],
  },
];

export default function ApiKeyModal({ onConfirm }) {
  const [selectedProvider, setSelectedProvider] = useState(0);
  const [key, setKey] = useState('');
  const [testState, setTestState] = useState(null); // null | 'testing' | 'success' | 'error'

  const provider = PROVIDERS[selectedProvider];

  const handleTest = async () => {
    setTestState('testing');
    try {
      const apiKey = provider.needsKey ? key.trim() : 'no-key-needed';
      const ok = await testConnection(apiKey, provider.apiBase);
      setTestState(ok ? 'success' : 'error');
    } catch {
      setTestState('error');
    }
  };

  const handleConfirm = () => {
    const apiKey = provider.needsKey ? key.trim() : 'no-key-needed';
    if (provider.needsKey && !apiKey) return;
    onConfirm({
      apiKey,
      apiBase: provider.apiBase,
      model: provider.model,
      providerName: provider.name,
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (testState === 'success') {
        handleConfirm();
      } else {
        handleTest();
      }
    }
  };

  const canProceed = provider.needsKey ? key.trim() : true;

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h2 className="modal-title">AI心镜</h2>
        <p className="modal-subtitle">选择AI服务提供商</p>

        {/* Provider selector */}
        <div className="provider-selector">
          {PROVIDERS.map((p, i) => (
            <button
              key={p.id}
              className={`provider-card ${selectedProvider === i ? 'active' : ''}`}
              onClick={() => {
                setSelectedProvider(i);
                setTestState(null);
                setKey('');
              }}
            >
              <div className="provider-card-icon">
                {p.id === 'kimi' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                )}
              </div>
              <div className="provider-card-content">
                <span className="provider-card-name">{p.name}</span>
                <span className="provider-card-desc">{p.description}</span>
              </div>
              <div className="provider-card-indicator" />
            </button>
          ))}
        </div>

        <div className="modal-steps">
          {provider.steps.map((step, i) => (
            <div className="modal-step" key={i}>
              <span className="step-number">{i + 1}</span>
              <span className="step-text">{step.text}</span>
            </div>
          ))}
        </div>

        {provider.needsKey && (
          <div className="modal-input-group">
            <label className="modal-input-label">API Key</label>
            <input
              className="modal-input"
              type="password"
              value={key}
              onChange={(e) => {
                setKey(e.target.value);
                setTestState(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="sk-..."
              autoFocus
            />
          </div>
        )}

        {testState && (
          <div className={`modal-test-result ${testState}`}>
            {testState === 'testing' && '正在测试连接...'}
            {testState === 'success' && '连接成功！点击开始体验'}
            {testState === 'error' && '连接失败，请检查服务是否正常运行'}
          </div>
        )}

        <div className="modal-buttons">
          <button
            className="btn-modal-secondary"
            onClick={handleTest}
            disabled={!canProceed || testState === 'testing'}
          >
            测试连接
          </button>
          <button
            className="btn-modal-primary"
            onClick={handleConfirm}
            disabled={!canProceed || testState === 'testing'}
          >
            {testState === 'success' ? '开始体验' : '跳过测试，直接开始'}
          </button>
        </div>
      </div>
    </div>
  );
}
