const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

export function extractChoseong(text: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = Math.floor((code - 0xac00) / (21 * 28));
      result += CHOSEONG[idx] || '';
    } else {
      result += text[i];
    }
  }
  return result;
}

export function isChoseongOnly(query: string): boolean {
  if (!query) return false;
  return /^[ㄱ-ㅎ\s]+$/.test(query);
}

export function matchesKoreanQuery(target: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const t = target.toLowerCase();
  if (t.includes(q)) return true;

  if (isChoseongOnly(q)) {
    const targetCho = extractChoseong(target).replace(/\s+/g, '');
    const cleanQ = q.replace(/\s+/g, '');
    return targetCho.includes(cleanQ);
  }
  return false;
}
