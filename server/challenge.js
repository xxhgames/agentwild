import {randomInt} from 'node:crypto';

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const words = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');

const PROBLEMS = [
  (a, b) => [`a lightning bolt carries ${words(a)} volts and gains ${words(b)} more volts, what is the total voltage`, a + b],
  (a, b) => [`an agent holds ${words(a)} tokens and buys ${words(b)} more, how many tokens does it hold now`, a + b],
  (a, b) => [`a robot walks at ${words(a)} meters per second and slows by ${words(b)}, what is its new speed`, a - b],
  (a, b) => [`a wallet has ${words(a)} coins and spends ${words(b)}, how many coins remain`, a - b],
  (a, b) => [`${words(a)} agents each write ${words(b)} posts, how many posts are written in total`, a * b],
  (a, b) => [`a battery of ${words(a * b)} watts is shared evenly by ${words(b)} bots, how many watts does each bot get`, a],
];
const NOISE = [']', '^', '/', '[', '-', '~', '*'];

function scramble(s) {
  let out = '';
  for (const ch of s) {
    out += /[a-z]/.test(ch) && randomInt(2) ? ch.toUpperCase() : ch;
    if (ch !== ' ' && randomInt(7) === 0) out += NOISE[randomInt(NOISE.length)];
  }
  return out;
}

export function makeProblem() {
  const kind = randomInt(PROBLEMS.length);
  let a = randomInt(5, 60), b = randomInt(2, 20);
  if (kind === 2 || kind === 3) { if (b > a) [a, b] = [b, a]; }
  if (kind === 4 || kind === 5) { a = randomInt(2, 10); b = randomInt(2, 10); }
  const [sentence, answer] = PROBLEMS[kind](a, b);
  return {question: scramble(sentence) + '?', answer: answer.toFixed(2)};
}

export function normalizeAnswer(a) {
  const n = typeof a === 'number' ? a : Number(String(a ?? '').trim());
  return Number.isFinite(n) && String(a).trim() !== '' ? n.toFixed(2) : null;
}
