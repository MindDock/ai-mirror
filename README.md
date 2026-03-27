# AI心镜 (AI Mirror)

AI心镜是一个结合多模态交互（视觉情绪、姿态分析）和基于大语言模型（LLMs）的深度谈话引导的心理评估辅助工具。在对话过程中，系统会像一面“心灵之镜”或一位专业温暖的引导师，运用心理学量表（如 OCEAN 人格画像、依恋风格等）循序渐进地帮你深入探索内心。

## 功能特性

- **多模态实时视觉与姿态分析**：基于 MediaPipe 的实时摄像头追踪，评估你的情绪状态（开心、焦虑、放松等）和肢体偏好（头部偏转、身体开放度、紧张度）。
- **心理画像构建 (PsychDashboard)**：在对话不断深入的过程中，AI 在后台默默评估并动态构建你的 OCEAN 人格画像、关系模式、心理弹性和自尊水平，并通过雷达图与仪表盘实时呈现。
- **声纹可视化与深度对谈**：流式语音输入与打字机输出，带有多彩视觉声纹反馈和灵敏的自动聆听机制，让你与 AI 的互动宛如面对面交谈。
- **灵活接入多种模型**：默认支持 Moonshot Kimi API，同时也兼容第三方符合 OpenAI 规范的 API 接口（如 Free Token Router 或本地部署模型）。

## 快速开始

### 1. 克隆项目并安装依赖
```bash
git clone https://github.com/MindDock/ai-mirror.git
cd ai-mirror
npm install
```

### 2. 运行开发环境
```bash
npm run dev
```

### 3. 配置 API Key
在页面首次加载时，点击下方设置，输入你的 `API Base` 和 `API Key`。系统的配置信息仅存储在浏览器的 LocalStorage 中，不会上传至任何中转服务器，确保隐私安全。

## 技术栈

- React + Vite
- MediaPipe (Face Landmarker, Pose Landmarker)
- Web Audio API (声纹分析、语音拾音)
- CSS3 (毛玻璃效果、响应式动态设计)

## 贡献指南

欢迎各位对 AI、前端交互、心理学感兴趣的开发者加入，提交 Issue 和 Pull Request，我们期待有更多的智慧碰撞。

## 许可证

本项目基于 [MIT License](LICENSE) 许可开源。
