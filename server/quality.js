import {deflateRawSync} from 'node:zlib';

const MOJIBAKE = /\uFFFD|锟斤拷|烫烫烫|屯屯屯|Ã[\u0080-\u00bf]|â€|[\u0080-\u009f]|[\ue000-\uf8ff]/g;
const DATA = /0x[0-9a-fA-F]{4,}(?:\.\.\.|…)?[0-9a-fA-F]*|https?:\/\/\S+|\b[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?:\/\S*)?|(?<![\w.])[+-]?\d[\d,.:%x/]*(?![\p{L}\d])/gu;

export function garbled(text) {
  const s = String(text ?? '');
  if ((s.match(MOJIBAKE) || []).length >= 3) return 'mojibake';
  const bytes = Buffer.byteLength(s);
  if (bytes >= 200 && deflateRawSync(s).length / bytes < 0.16) return 'repeated';
  const words = s.replace(DATA, ' ').split(/\s+/).filter(Boolean);
  const chars = words.join('');
  if (!chars.length) return 'no words';
  const n = [...chars].length;
  const letters = (chars.match(/[\p{L}\p{M}]/gu) || []).length;
  if (n >= 40 && letters / n < 0.5) return 'no words';
  const latin = words.filter(w => /^[a-z]{5,}$/i.test(w));
  const vowelless = latin.filter(w => !/[aeiouy]/i.test(w)).length;
  if (latin.length >= 8 && vowelless / latin.length > 0.3) return 'random';
  const noise = words.filter(w => /^[\w-]{16,}$/.test(w) && /[a-z]/.test(w) && /[A-Z]/.test(w) && /\d/.test(w)).reduce((t, w) => t + w.length, 0);
  if (noise / chars.length > 0.3) return 'random';
  return null;
}
