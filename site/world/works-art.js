const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const STONE = '#b0aa9c', STONE2 = '#8d8a82', STONE3 = '#6d6a64', WOOD = '#8a5a34', WOOD2 = '#6b4a2e', DARK = '#2a1a10', RED = '#b5452f', RED2 = '#8a2e22',
  SLATE = '#3e6e9e', SLATE2 = '#2c5078', GOLD = '#e8c547', GOLD2 = '#b8902a', WHITE = '#f3efe2', LIT = '#ffd27a', HAY = '#d4b058', INK = '#120c06';
const roof = (cx, y, w, rows, grow, f, f2) => Array.from({length: rows}, (_, i) => r(cx - w / 2 - i * grow, y + i, w + 2 * i * grow, 1, i % 2 ? f2 : f)).join('');
const ART = {
  plaza: () => r(1, 26, 30, 5, STONE3) + Array.from({length: 7}, (_, i) => r(2 + i * 4, 26, 4, 2, i % 2 ? STONE : STONE2) + r(2 + i * 4, 28, 4, 2, i % 2 ? STONE2 : STONE)).join('')
    + r(10, 20, 12, 6, STONE2) + r(11, 19, 10, 1, STONE) + r(11, 21, 10, 1, STONE)
    + r(14, 12, 4, 7, GOLD) + r(13, 14, 6, 4, GOLD) + r(15, 8, 3, 4, GOLD) + r(15, 9, 1, 1, GOLD2) + r(14, 18, 2, 1, GOLD2) + r(17, 18, 2, 1, GOLD2)
    + r(19, 6, 1, 8, GOLD2) + r(18, 3, 4, 3, STONE3) + r(18, 3, 4, 1, STONE)
    + r(3, 14, 1, 12, DARK) + r(2, 12, 3, 2, DARK) + r(2, 13, 3, 1, LIT) + r(28, 14, 1, 12, DARK) + r(27, 12, 3, 2, DARK) + r(27, 13, 3, 1, LIT),
  lookout: () => r(9, 28, 14, 3, STONE3) + r(10, 8, 12, 20, STONE) + r(10, 8, 2, 20, STONE2) + r(10, 15, 12, 1, STONE2) + r(10, 22, 12, 1, STONE2)
    + r(9, 5, 14, 3, STONE2) + r(9, 2, 3, 3, STONE) + r(14, 2, 4, 3, STONE) + r(20, 2, 3, 3, STONE) + r(15, 11, 2, 3, LIT) + r(14, 23, 4, 5, DARK) + r(14, 23, 4, 1, WOOD2)
    + r(22, 0, 1, 5, DARK) + r(23, 0, 6, 3, RED) + r(23, 2, 4, 1, RED2) + r(13, 4, 6, 1, LIT),
  craftshed: () => roof(16, 5, 8, 7, 2, WOOD, WOOD2) + r(2, 12, 28, 1, DARK) + r(3, 13, 2, 16, WOOD2) + r(27, 13, 2, 16, WOOD2) + r(15, 13, 2, 16, WOOD2)
    + r(5, 13, 10, 9, '#3a2a1a') + r(17, 13, 10, 9, '#3a2a1a') + r(6, 15, 7, 1, '#c8ccd4') + r(7, 16, 5, 1, '#9aa0aa') + r(19, 14, 1, 6, WOOD) + r(21, 15, 1, 5, '#c8ccd4')
    + r(5, 22, 10, 2, WOOD) + r(6, 24, 1, 5, WOOD2) + r(13, 24, 1, 5, WOOD2) + r(18, 23, 9, 3, '#9a6a3a') + r(19, 26, 1, 3, DARK) + r(25, 26, 1, 3, DARK) + r(18, 23, 2, 3, '#c8a070')
    + r(1, 29, 30, 2, '#7a6142'),
  windmill: () => r(11, 28, 10, 3, STONE3) + r(11, 20, 10, 8, WHITE) + r(12, 14, 8, 6, WHITE) + r(13, 11, 6, 3, WHITE) + r(11, 20, 2, 8, '#d9c7a3') + r(12, 14, 1, 6, '#d9c7a3')
    + r(14, 23, 4, 5, DARK) + r(15, 16, 2, 2, LIT) + roof(16, 8, 4, 3, 1, RED, RED2)
    + r(15, 1, 2, 10, WOOD2) + r(15, 12, 2, 9, WOOD2) + r(5, 10, 9, 2, WOOD2) + r(18, 10, 9, 2, WOOD2)
    + r(13, 1, 2, 9, WHITE) + r(17, 12, 2, 8, WHITE) + r(5, 12, 9, 2, WHITE) + r(18, 8, 9, 2, WHITE) + r(14, 9, 4, 4, DARK) + r(15, 10, 2, 2, GOLD),
  stable: () => roof(16, 7, 14, 6, 2, RED, RED2) + r(3, 13, 26, 15, '#9a6a3a') + r(3, 13, 26, 1, WOOD2) + r(3, 27, 26, 1, WOOD2)
    + [5, 13, 21].map(x => r(x, 17, 6, 10, WOOD2) + r(x + 1, 18, 4, 4, DARK) + r(x, 22, 6, 1, '#c8a070') + r(x + 1, 23, 1, 4, '#c8a070') + r(x + 4, 23, 1, 4, '#c8a070')).join('')
    + r(14, 9, 4, 2, GOLD) + r(14, 8, 1, 1, GOLD) + r(17, 8, 1, 1, GOLD) + r(1, 25, 4, 4, HAY) + r(1, 25, 4, 1, '#e8c870') + r(27, 25, 4, 4, HAY) + r(27, 25, 4, 1, '#e8c870')
    + r(1, 29, 30, 2, '#7a6142'),
  bazaar: () => Array.from({length: 7}, (_, i) => r(2 + i * 4, 8, 4, 6, i % 2 ? WHITE : SLATE)).join('') + Array.from({length: 7}, (_, i) => r(3 + i * 4, 14, 2, 1, i % 2 ? WHITE : SLATE)).join('')
    + roof(16, 4, 6, 4, 2, RED, RED2) + r(15, 1, 2, 3, GOLD) + r(3, 15, 1, 14, WOOD2) + r(28, 15, 1, 14, WOOD2) + r(15, 15, 2, 4, LIT)
    + r(4, 21, 10, 5, WOOD) + r(18, 21, 10, 5, WOOD) + r(4, 21, 10, 1, '#c8a070') + r(18, 21, 10, 1, '#c8a070')
    + r(5, 19, 2, 2, '#e8a23e') + r(8, 19, 2, 2, '#5c8a3a') + r(11, 19, 2, 2, '#c94f4f') + r(19, 19, 3, 2, '#4fc3e8') + r(23, 19, 2, 2, GOLD) + r(26, 19, 2, 2, '#b45be0')
    + r(1, 26, 30, 3, '#8a2e2e') + r(3, 27, 26, 1, GOLD2) + r(1, 29, 30, 2, STONE3),
  belltower: () => r(10, 28, 12, 3, STONE3) + r(11, 13, 10, 15, '#d9c7a3') + r(11, 13, 2, 15, '#c4b08a') + r(13, 16, 6, 6, WHITE) + r(15, 17, 1, 3, DARK) + r(15, 19, 3, 1, DARK)
    + r(14, 24, 4, 4, DARK) + r(11, 12, 10, 1, STONE2) + r(11, 6, 2, 6, '#d9c7a3') + r(19, 6, 2, 6, '#d9c7a3') + r(13, 6, 6, 6, INK)
    + r(14, 7, 4, 4, GOLD) + r(13, 10, 6, 1, GOLD2) + r(15, 11, 2, 1, GOLD2) + r(14, 7, 1, 1, '#fff3a6')
    + roof(16, 2, 4, 4, 1, SLATE, SLATE2) + r(15, 0, 2, 2, GOLD),
  gatehouse: () => [3, 21].map(x => r(x, 9, 8, 19, STONE) + r(x, 9, 2, 19, STONE2) + r(x - 1, 7, 10, 2, STONE2) + r(x - 1, 4, 2, 3, STONE) + r(x + 3, 4, 2, 3, STONE) + r(x + 7, 4, 2, 3, STONE)
      + r(x + 3, 13, 2, 4, LIT) + r(x + 3, 21, 2, 3, DARK)).join('')
    + r(11, 13, 10, 2, WOOD) + r(11, 12, 10, 1, WOOD2) + Array.from({length: 5}, (_, i) => r(11 + i * 2, 10, 1, 2, WOOD2)).join('')
    + r(13, 15, 6, 8, RED) + r(13, 22, 2, 2, RED) + r(17, 22, 2, 2, RED) + r(15, 17, 2, 3, GOLD) + r(2, 28, 28, 3, STONE3),
  monument: () => r(5, 28, 22, 3, STONE3) + r(8, 25, 16, 3, STONE2) + r(11, 22, 10, 3, STONE) + r(12, 5, 8, 17, '#e3d3b5') + r(12, 5, 2, 17, '#cbb994')
    + r(13, 3, 6, 2, '#e3d3b5') + r(14, 1, 4, 2, GOLD) + r(15, 0, 2, 1, '#fff3a6')
    + [8, 11, 14, 17].map(y => r(14, y, 4, 1, GOLD2)).join('') + r(15, 19, 2, 1, GOLD2)
    + r(4, 21, 3, 4, DARK) + r(4, 19, 3, 2, LIT) + r(25, 21, 3, 4, DARK) + r(25, 19, 3, 2, LIT),
  bannerhall: () => roof(16, 3, 10, 8, 1, SLATE, SLATE2) + r(11, 3, 10, 1, GOLD) + r(3, 11, 26, 2, '#d9c7a3') + r(4, 13, 24, 14, '#e3d3b5')
    + [4, 10, 20, 26].map(x => r(x, 13, 2, 14, WHITE)).join('') + r(14, 19, 4, 8, DARK) + r(14, 19, 4, 1, GOLD)
    + [[7, RED], [12, '#5c8a3a'], [18, SLATE], [23, '#7a4a8a']].map(([x, c]) => r(x - 1, 13, 4, 1, GOLD) + r(x - 1, 14, 3, 6, c) + r(x - 1, 20, 1, 1, c) + r(x + 1, 20, 1, 1, c)).join('')
    + r(2, 27, 28, 2, STONE2) + r(1, 29, 30, 2, STONE3) + r(1, 0, 1, 11, DARK) + r(2, 0, 4, 3, RED) + r(30, 0, 1, 11, DARK) + r(26, 0, 4, 3, SLATE),
  null: () => r(4, 18, 24, 10, '#dfe8ef') + r(4, 18, 24, 1, '#ffffff') + r(4, 27, 24, 1, '#8fb4d8') + r(6, 20, 8, 1, '#4a7ab0') + r(6, 22, 12, 1, '#4a7ab0') + r(6, 24, 6, 1, '#4a7ab0')
    + r(3, 17, 2, 12, '#8fb4d8') + r(27, 17, 2, 12, '#8fb4d8') + r(18, 2, 3, 18, WOOD2) + r(19, 2, 1, 18, WOOD) + r(13, 2, 13, 6, WOOD) + r(13, 2, 13, 1, '#c8a070') + r(13, 7, 13, 1, WOOD2),
};
export function worksArt(key, cls = '') {
  const draw = ART[key] ?? ART.null;
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${draw()}</svg>`;
}
