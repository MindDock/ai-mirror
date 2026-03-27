import { useState, useEffect, useRef, useCallback } from 'react';

export default function FloatingTags({ assessments, emotionSnapshot }) {
  const [tags, setTags] = useState([]);
  const tagIdRef = useRef(0);

  const generateTags = useCallback(() => {
    const possibleTags = [];

    // Emotion-based tags (always available when camera works)
    if (emotionSnapshot) {
      const map = {
        joy: { text: '喜悦', color: '#ffd54f' },
        sorrow: { text: '忧郁', color: '#90caf9' },
        anger: { text: '波澜', color: '#ef9a9a' },
        surprise: { text: '惊奇', color: '#a5d6a7' },
        neutral: { text: '平静', color: '#80cbc4' },
      };
      const tag = map[emotionSnapshot.dominant];
      if (tag) possibleTags.push(tag);

      // Confidence-based
      const score = emotionSnapshot.scores?.[emotionSnapshot.dominant] || 0;
      if (score > 0.7) possibleTags.push({ text: '情绪鲜明', color: '#ffab91' });
      if (score < 0.3 && emotionSnapshot.dominant === 'neutral') {
        possibleTags.push({ text: '内心平和', color: '#b2dfdb' });
      }
    }

    // Assessment-based tags
    if (assessments?.ocean) {
      if (assessments.ocean.O > 60) possibleTags.push({ text: '充满好奇', color: '#ffb74d' });
      if (assessments.ocean.O > 0 && assessments.ocean.O < 40) possibleTags.push({ text: '务实稳健', color: '#a1887f' });
      if (assessments.ocean.N > 60) possibleTags.push({ text: '略显波澜', color: '#64b5f6' });
      if (assessments.ocean.N > 0 && assessments.ocean.N < 35) possibleTags.push({ text: '情绪稳定', color: '#81c784' });
      if (assessments.ocean.E > 60) possibleTags.push({ text: '外向敞开', color: '#ff8a65' });
      if (assessments.ocean.A > 60) possibleTags.push({ text: '温柔共情', color: '#81c784' });
      if (assessments.ocean.C > 60) possibleTags.push({ text: '自律有序', color: '#4dd0e1' });
    }

    if (assessments?.attachment?.secure > 50) {
      possibleTags.push({ text: '内心安全', color: '#4dd0e1' });
    }
    if (assessments?.attachment?.anxious > 50) {
      possibleTags.push({ text: '渴望亲近', color: '#f48fb1' });
    }

    if (assessments?.selfEsteem > 65) {
      possibleTags.push({ text: '自我认同', color: '#ce93d8' });
    }

    if (possibleTags.length === 0) return;

    // Pick 1-2 random tags
    const count = Math.floor(Math.random() * 2) + 1;
    const selected = [];
    const shuffled = possibleTags.sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(count, shuffled.length); i++) {
      if (!selected.find(t => t.text === shuffled[i].text)) {
        tagIdRef.current += 1;
        selected.push({
          ...shuffled[i],
          id: tagIdRef.current,
          top: 15 + Math.random() * 55 + '%',
          left: 5 + Math.random() * 65 + '%',
        });
      }
    }

    setTags(prev => [...prev, ...selected].slice(-6));

    // Auto-remove after animation
    selected.forEach(tag => {
      setTimeout(() => {
        setTags(current => current.filter(t => t.id !== tag.id));
      }, 8000 + Math.random() * 4000);
    });
  }, [assessments, emotionSnapshot]);

  // First tag appears quickly (3s), then every 15s
  useEffect(() => {
    const initialTimer = setTimeout(generateTags, 3000);
    const interval = setInterval(generateTags, 15000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [generateTags]);

  return (
    <div className="floating-tags-layer">
      {tags.map(tag => (
        <div
          key={tag.id}
          className="floating-tag"
          style={{
            top: tag.top,
            left: tag.left,
            '--tag-color': tag.color,
          }}
        >
          {tag.text}
        </div>
      ))}
    </div>
  );
}
