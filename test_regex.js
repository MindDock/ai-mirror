const fullText = `{ "phase": 1, "ocean": {"O": 60, "C": 65, "E": 70, "A": 50, "N": 45}, "attachment": {"secure": 65, "anxious": 35, "avoidant": 45, "disorganized": 30}, "selfEsteem": 65, "resilience": {"coping": 60, "adaptation": 65, "recovery": 55}, "selfClarity": 60, "nextPhase": 1 } |||END||| "像习惯一样去做" - 很好`;

function parseAssessment(fullText) {
  let match = fullText.match(/\|\|\|ASSESSMENT\|\|\|([\s\S]*?)\|\|\|END\|\|\|/);
  if (!match) match = fullText.match(/\|\|\|ASSESSMENT\|\|\|([\s\S]*)$/);
  
  let jsonStr = match ? match[1] : null;
  let text = fullText;
  
  if (match) {
    text = fullText.replace(/\|\|\|ASSESSMENT\|\|\|[\s\S]*?(\|\|\|END\|\|\|)?/, '').trim();
  } else {
    const jsonStartRegex = /\{[\s\n]*"(?:phase|ocean|attachment|nextPhase|selfEsteem|resilience)"/g;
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

  text = text.replace(/\|\|\|END\|\|\|/g, '').trim();
  
  return { text, jsonStr };
}

console.log(parseAssessment(fullText));
