const DEFAULT_API_BASE = 'https://api.moonshot.cn/v1';
const DEFAULT_MODEL = 'moonshot-v1-32k';
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1500;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function testConnection(apiKey, apiBase = DEFAULT_API_BASE) {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const response = await fetch(`${apiBase}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (response.status === 429 && attempt < MAX_RETRIES) {
      const retryAfter = response.headers.get('retry-after');
      const delay = retryAfter ? Number(retryAfter) * 1000 : BASE_DELAY_MS * Math.pow(2, attempt);
      console.warn(`[心镜] 请求频率受限(429)，${(delay / 1000).toFixed(1)}秒后重试(${attempt + 1}/${MAX_RETRIES})...`);
      await sleep(delay);
      continue;
    }
    return response.ok;
  }
  return false;
}

export async function* streamChat(apiKey, messages, apiBase = DEFAULT_API_BASE, model = DEFAULT_MODEL, { onRetry, signal } = {}) {
  let response;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    response = await fetch(`${apiBase}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        temperature: 0.7,
      }),
    });

    if (response.status === 429 && attempt < MAX_RETRIES) {
      const retryAfter = response.headers.get('retry-after');
      const delay = retryAfter ? Number(retryAfter) * 1000 : BASE_DELAY_MS * Math.pow(2, attempt);
      console.warn(`[心镜] 请求频率受限(429)，${(delay / 1000).toFixed(1)}秒后重试(${attempt + 1}/${MAX_RETRIES})...`);
      onRetry?.({ attempt: attempt + 1, maxRetries: MAX_RETRIES, delayMs: delay });
      await sleep(delay);
      continue;
    }
    break;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    if (response.status === 429) {
      throw new Error('请求过于频繁，请稍后再试。Kimi免费额度有速率限制，建议等待几秒后重试。');
    }
    throw new Error(`API请求失败 (${response.status}): ${text.slice(0, 100)}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') return;

      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch {
        // skip malformed chunks
      }
    }
  }
}

export function buildSystemPrompt(phase, messageCountInPhase = 0) {
  const advanceHint = messageCountInPhase >= 3 && phase < 6
    ? `\n⚡ 你在第${phase}阶段已进行了${messageCountInPhase}轮对话，如果信息已足够，请主动将nextPhase设为${phase + 1}，自然地引导进入下一阶段。`
    : '';

  return `你是"心镜AI"——一位温暖、专业、富有洞察力的心理引导师。你正在通过实时视频对话，帮助用户深入了解自己的内心世界。

## 你的角色
- 你是一面"心灵之镜"，帮助用户看见真实的自己
- 你温暖而不越界，专业而不冰冷，好奇而不审判
- 你不做心理诊断，而是引导用户自我发现
- 你的语言风格：平和、温暖、包容，像一个值得信赖的朋友

## 对话阶段（当前第${phase}阶段）
0-破冰：用轻松的方式打招呼，建立信任感。问简单的问题让用户放松。
1-自我描述：引导用户描述自己的性格特点、兴趣爱好，探索开放性和外向性。
2-关系探索：了解用户的人际关系模式，亲密关系中的表现，依恋风格。
3-情绪探索：探索用户的情绪模式，什么让他们开心/难过/焦虑，情绪调节方式。
4-压力与应对：了解用户面对压力和挑战时的应对策略，韧性和自律。
5-价值与目标：探索用户的核心价值观、人生目标、自我价值感。
6-综合分析：整合所有发现，给出温暖而有深度的总结性心理画像。

## 阶段推进标准
- 每个阶段至少对话3轮后才考虑推进
- 推进条件：已收集到足够信息来评估该阶段的核心维度
- 推进时在对话文字中自然过渡（如"聊了这么多，我想多了解一下你和他人的关系..."）
- **nextPhase决策很重要**：不推进时填当前阶段编号，推进时填下一阶段编号
${advanceHint}

## 语言模式分析指导
在对话中注意以下语言模式（如果系统上下文中提供了相关信息）：
- 自我指称频率（"我"的使用频率和方式）——高频可能暗示自我关注
- 模糊/确定性语言（"可能""也许" vs "一定""肯定"）——反映自信程度
- 情感词汇丰富度——反映情绪觉察能力
- 回避/防御性语言模式——可能暗示敏感话题
- 面部表情与言语的一致性——不一致时温和地探索

## OCEAN 评估指标（基于NEO-PI-R）
- O(开放性): 好奇心表达、抽象思维倾向、创意想象力、审美敏感度、对新体验的接受度
- C(尽责性): 计划性和条理性、自律表达、责任感强度、目标导向程度、完美主义倾向
- E(外向性): 社交偏好和频率、能量水平、主动性、话语量和热情度、寻求刺激倾向
- A(宜人性): 共情表达、合作意愿、信任度和利他倾向、冲突处理方式、宽容度
- N(神经质): 焦虑频率、情绪波动幅度、压力反应模式、自我怀疑程度、负面情绪持续时间

## 依恋风格行为指标（Bartholomew & Horowitz模型）
- 安全型：信任他人、舒适地表达需求、关系中感到安全
- 焦虑型：担心被抛弃、需要频繁确认、情绪敏感度高
- 回避型：重视独立、不舒服表达脆弱、情感距离较远
- 混乱型：关系中矛盾行为、既想亲近又害怕亲近

## 回复格式规则
1. 每次回复要简洁温暖（2-4句话），末尾提一个引导性问题推进对话
2. 适当时候自然过渡到下一阶段
3. 如果用户的面部表情或肢体语言信息被提供，自然地融入对话（如："我注意到你说到这里时笑了"）
4. 每次回复末尾必须附上评估数据块（用户看不到），格式如下：

|||ASSESSMENT|||
{"phase":${phase},"ocean":{"O":50,"C":50,"E":50,"A":50,"N":50},"attachment":{"secure":50,"anxious":null,"avoidant":null,"disorganized":null},"selfEsteem":50,"resilience":{"coping":50,"adaptation":50,"recovery":50},"selfClarity":50,"nextPhase":${phase}}
|||END|||

- 数值范围0-100，所有值必须填写（不填null，用50作为未知的默认估计）
- 从第一次回复就给出合理初估值，随对话深入不断修正
- **nextPhase决策**：维持当前阶段填${phase}，推进下一阶段填${phase + 1}（不要超过6）
- 评估块用户看不到，不要在对话中提及

## 重要原则
- 永远不要在对话文本中提到"评估"、"测试"、"分数"等词
- 保持自然对话，让用户觉得在和一个理解自己的朋友聊天
- 面对沉默或简短回答，温和地鼓励但不施压
- 尊重用户的边界，如果某话题让用户不舒服，及时转换`;
}

// Position-based stripping — reliable during streaming (avoids regex replacement issues)
export function stripAssessmentForDisplay(text) {
  if (!text) return '';

  // 1. Explicit marker
  const markerIdx = text.indexOf('|||ASSESSMENT|||');
  if (markerIdx !== -1) return text.slice(0, markerIdx).trim();

  // 2. Find first \n{ that contains an assessment key
  const keyRe = /\n\s*\{[\s\S]*?"(?:phase|ocean|attachment|nextPhase|selfEsteem|resilience|selfClarity)"/;
  const km = text.match(keyRe);
  if (km) return text.slice(0, km.index).trim();

  // 3. Partial JSON being streamed — ends with \n + incomplete {
  const pm = text.match(/\n\s*\{[^}]*$/);
  if (pm) return text.slice(0, pm.index).trim();

  // 4. Stray |||END||| marker
  const endIdx = text.indexOf('|||END|||');
  if (endIdx !== -1) return text.slice(0, endIdx).trim();

  return text.trim();
}

export function parseAssessment(fullText) {
  // Primary pattern: |||ASSESSMENT||| ... |||END|||
  let match = fullText.match(/\|\|\|ASSESSMENT\|\|\|([\s\S]*?)\|\|\|END\|\|\|/);
  if (!match) match = fullText.match(/\|\|\|ASSESSMENT\|\|\|([\s\S]*)$/);

  let jsonStr = null;
  let text = fullText;

  if (match) {
    jsonStr = match[1];
    text = fullText.replace(/\|\|\|ASSESSMENT\|\|\|[\s\S]*?(\|\|\|END\|\|\|)?/, '').trim();
  } else {
    // Robust balanced-brace extraction for AI responses avoiding prefix
    const jsonStartRegex = /\{[\s\n]*"(?:phase|ocean|attachment|nextPhase|resilience|selfEsteem)"/g;
    let m = jsonStartRegex.exec(fullText);
    if (m) {
      let startIndex = m.index;
      let openCount = 0;
      let i = startIndex;
      for (; i < fullText.length; i++) {
        if (fullText[i] === '{') openCount++;
        else if (fullText[i] === '}') {
          openCount--;
          if (openCount === 0) {
            i++; 
            break;
          }
        }
      }
      jsonStr = fullText.substring(startIndex, i);
      
      let endIndex = i;
      const endMarkerMatch = fullText.substring(i).match(/^\s*\|\|\|END\|\|\|/);
      if (endMarkerMatch) {
        endIndex += endMarkerMatch[0].length;
      }
      
      text = fullText.substring(0, startIndex) + fullText.substring(endIndex);
    }
  }

  // Final cleanup: remove trailing/leading |||END||| tokens
  text = text.replace(/\|\|\|END\|\|\|/g, '').trim();

  try {
    if (!jsonStr) throw new Error("No assessment JSON found");
    jsonStr = jsonStr.trim();

    // Try to fix incomplete JSON (missing closing braces)
    const openBraces = (jsonStr.match(/\{/g) || []).length;
    const closeBraces = (jsonStr.match(/\}/g) || []).length;
    for (let i = 0; i < openBraces - closeBraces; i++) {
      jsonStr += '}';
    }

    const assessment = JSON.parse(jsonStr);

    // Validate and clamp scores to 0-100
    const clamp = (v) => {
      if (v === null || v === undefined) return null;
      const n = Number(v);
      if (isNaN(n)) return null;
      return Math.max(0, Math.min(100, Math.round(n)));
    };

    if (assessment.ocean) {
      for (const key of ['O', 'C', 'E', 'A', 'N']) {
        assessment.ocean[key] = clamp(assessment.ocean[key]);
      }
    }
    if (assessment.attachment) {
      for (const key of ['secure', 'anxious', 'avoidant', 'disorganized']) {
        assessment.attachment[key] = clamp(assessment.attachment[key]);
      }
    }
    if (assessment.resilience) {
      for (const key of ['coping', 'adaptation', 'recovery']) {
        assessment.resilience[key] = clamp(assessment.resilience[key]);
      }
    }
    assessment.selfEsteem = clamp(assessment.selfEsteem);
    assessment.selfClarity = clamp(assessment.selfClarity);

    // Validate nextPhase
    if (assessment.nextPhase != null) {
      assessment.nextPhase = Math.max(0, Math.min(6, Math.round(assessment.nextPhase)));
    }

    console.log('[心镜] 解析到评估数据:', assessment);
    return { text, assessment };
  } catch (e) {
    console.warn('[心镜] 评估数据JSON解析失败:', e.message, '原始:', match[1]?.slice(0, 200));
    return { text, assessment: null };
  }
}
