// WORDFORGE renderer: every screen drawn on one canvas (1280x720).
// Layout is fixed so screenshots are identical every run.
import { ELEMENT_COLOR, ELEMENT_GLOW, H, LETTER_POWER, MONSTER_COUNT, W, elementOf } from './config.js';
import { drawMonster } from './monsters.js';
import { damageOf } from './forge.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const TITLE_FONT = 'Georgia, "Times New Roman", serif';
const UI_FONT = '"Trebuchet MS", Verdana, sans-serif';

/** Rack tile rectangles, shared by drawing and hit-testing. */
export function rackRects() {
  const size = 76, gap = 10;
  const total = 7 * size + 6 * gap;
  const x0 = (W - total) / 2;
  const rects = [];
  for (let i = 0; i < 7; i += 1) rects.push({ x: x0 + i * (size + gap), y: 606, w: size, h: size, index: i });
  return rects;
}

export function buttonRects() {
  return {
    forge: { x: 80, y: 446, w: 220, h: 60 },
    clear: { x: 320, y: 446, w: 140, h: 60 },
    shuffle: { x: 480, y: 446, w: 160, h: 60 },
    start: { x: 440, y: 580, w: 400, h: 64 },
  };
}

/** What a click at (x, y) hits, given the screen. Returns an action object or null. */
export function hitTest(screen, state, x, y) {
  const inside = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (screen === SCREEN_TITLE) {
    if (inside(buttonRects().start)) return { type: 'start' };
    return { type: 'start' };
  }
  if (screen === SCREEN_OVER || screen === SCREEN_WIN) return { type: 'start' };
  if (screen === SCREEN_PAUSED) return { type: 'pause' };
  for (const r of rackRects()) {
    if (inside(r)) return { type: 'tile', index: r.index };
  }
  const b = buttonRects();
  if (inside(b.forge)) return { type: 'forge' };
  if (inside(b.clear)) return { type: 'clear' };
  if (inside(b.shuffle)) return { type: 'shuffle' };
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, font, color, align = 'center', baseline = 'middle') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
}

function hearts(ctx, n, x, y) {
  for (let i = 0; i < 3; i += 1) {
    const cx = x + i * 34;
    ctx.fillStyle = i < n ? '#ff4d6d' : '#3a4556';
    ctx.beginPath();
    ctx.moveTo(cx, y + 8);
    ctx.bezierCurveTo(cx - 12, y - 4, cx - 20, y + 8, cx, y + 18);
    ctx.bezierCurveTo(cx + 20, y + 8, cx + 12, y - 4, cx, y + 8);
    ctx.fill();
  }
}

function bar(ctx, x, y, w, h, frac, fill, back = '#2a3342') {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = back; ctx.fill();
  if (frac > 0) {
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fillStyle = fill; ctx.fill();
  }
}

function tile(ctx, letter, x, y, size, opts = {}) {
  const { selected = false, element = elementOf(letter), dim = false } = opts;
  const color = ELEMENT_COLOR[element];
  ctx.save();
  if (dim) ctx.globalAlpha = 0.35;
  rr(ctx, x, y, size, size, 10);
  ctx.fillStyle = selected ? '#3a2a12' : '#232c3d';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = selected ? '#ffd166' : color;
  ctx.stroke();
  text(ctx, letter, x + size / 2, y + size / 2 - 6, `bold ${Math.round(size * 0.52)}px ${UI_FONT}`, '#f5f1e6');
  text(ctx, String(LETTER_POWER[letter] ?? 1), x + size - 12, y + size - 12, `bold 15px ${UI_FONT}`, color);
  ctx.restore();
}

function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a1210');
  g.addColorStop(0.55, '#241a14');
  g.addColorStop(1, '#120e0c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Forge glow, breathing slowly.
  const pulse = 0.16 + 0.05 * Math.sin(t * 1.4);
  const glow = ctx.createRadialGradient(W / 2, H * 0.62, 40, W / 2, H * 0.62, 620);
  glow.addColorStop(0, `rgba(255, 122, 47, ${pulse})`);
  glow.addColorStop(1, 'rgba(255, 122, 47, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Embers drifting up.
  ctx.fillStyle = 'rgba(255, 170, 80, 0.5)';
  for (let i = 0; i < 24; i += 1) {
    const ex = (i * 173 + 40) % W;
    const ey = H - ((t * 22 + i * 97) % (H + 40)) + 20;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 2 + i);
    ctx.fillRect(ex, ey, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(0, 0, W, 64);
  text(ctx, 'WORDFORGE', 24, 33, `bold 30px ${TITLE_FONT}`, '#ffd166', 'left');
  text(ctx, `MONSTER ${Math.min(state.monsterIndex + 1, MONSTER_COUNT)} / ${MONSTER_COUNT}`, 330, 33, `bold 18px ${UI_FONT}`, '#c9d1d9', 'left');
  text(ctx, `SCORE ${state.score}`, W / 2, 33, `bold 24px ${UI_FONT}`, '#f5f1e6');
  hearts(ctx, state.hearts, W - 130, 22);
  text(ctx, 'WORDS ' + state.forged, W - 200, 33, `bold 18px ${UI_FONT}`, '#c9d1d9', 'right');
}

function drawMonsterPanel(ctx, forge, t) {
  const state = forge.state;
  const def = state.monsterIndex < MONSTER_COUNT ? forge.monsterDef() : null;
  rr(ctx, 700, 84, 530, 436, 16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.stroke();
  if (!def) return;
  text(ctx, def.name.toUpperCase(), 965, 122, `bold 34px ${TITLE_FONT}`, '#f5f1e6');
  // Fear badge: wide enough for the whole line at 15px bold (a 300px pill clipped it).
  const fearColor = ELEMENT_COLOR[def.fear];
  rr(ctx, 965 - 220, 142, 440, 34, 17);
  ctx.fillStyle = fearColor;
  ctx.fill();
  text(ctx, `FEARS ${def.fear} — words with ${def.fear} letters deal ×2`, 965, 160, `bold 15px ${UI_FONT}`, '#14100c');
  drawMonster(ctx, def, 965, 300, 92, t);
  // HP bar.
  text(ctx, `HP ${state.monsterHp} / ${def.hp}`, 965, 408, `bold 18px ${UI_FONT}`, '#f5f1e6');
  bar(ctx, 740, 424, 450, 20, state.monsterHp / def.hp, '#e63946');
  // Fuse bar.
  text(ctx, 'FUSE — the monster strikes when it burns out', 965, 462, `15px ${UI_FONT}`, '#c9d1d9');
  bar(ctx, 740, 474, 450, 12, state.fuse / 35, '#ff7a2f');
  text(ctx, def.blurb, 965, 502, `italic 15px ${UI_FONT}`, '#9aa7b8');
  // Floaters.
  state.floaters.forEach((f, i) => {
    ctx.globalAlpha = Math.min(1, f.timer);
    text(ctx, f.text, 965, 250 - i * 30 - (1.2 - f.timer) * 40, `bold 30px ${UI_FONT}`, f.color);
  });
  ctx.globalAlpha = 1;
}

function drawAnvil(ctx, forge) {
  const state = forge.state;
  rr(ctx, 50, 84, 610, 340, 16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.stroke();
  text(ctx, 'THE ANVIL', 355, 116, `bold 22px ${TITLE_FONT}`, '#ffd166');
  // Current word on the anvil.
  const word = forge.currentWord();
  const slots = Math.max(state.word.length, 1);
  const size = 64, gap = 8;
  const total = slots * size + (slots - 1) * gap;
  let x0 = 355 - total / 2;
  if (word.length === 0) {
    text(ctx, 'Click tiles below — or just type — to build a word', 355, 200, `18px ${UI_FONT}`, '#9aa7b8');
    text(ctx, '3 letters or more. Longer words hit harder.', 355, 232, `18px ${UI_FONT}`, '#9aa7b8');
  } else {
    word.split('').forEach((letter, i) => {
      tile(ctx, letter, x0 + i * (size + gap), 168, size, { selected: true });
    });
    const def = forge.monsterDef();
    const { damage, weakness } = damageOf(word, def);
    const y = 290;
    if (word.length >= 3) {
      text(ctx, `FORGE for ${damage} damage`, 355, y, `bold 28px ${UI_FONT}`, weakness ? '#ffd166' : '#f5f1e6');
      if (weakness) text(ctx, `WEAKNESS! It fears ${def.fear} — damage doubled!`, 355, y + 34, `bold 19px ${UI_FONT}`, '#ffd166');
      else text(ctx, `Add a ${def.fear} letter to double the damage`, 355, y + 34, `17px ${UI_FONT}`, '#9aa7b8');
    } else {
      text(ctx, 'Keep going — words need 3 letters', 355, y, `18px ${UI_FONT}`, '#9aa7b8');
    }
  }
  // Buttons.
  const b = buttonRects();
  const drawButton = (r, label, sub, enabled = true) => {
    ctx.save();
    if (!enabled) ctx.globalAlpha = 0.45;
    rr(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = label === 'FORGE!' ? '#e63946' : '#2a3342';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = label === 'FORGE!' ? '#ffd166' : '#5a6472';
    ctx.stroke();
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 - 8, `bold 24px ${UI_FONT}`, '#f5f1e6');
    text(ctx, sub, r.x + r.w / 2, r.y + r.h / 2 + 16, `13px ${UI_FONT}`, '#c9d1d9');
    ctx.restore();
  };
  drawButton(b.forge, 'FORGE!', 'ENTER', word.length >= 3);
  drawButton(b.clear, 'CLEAR', 'C key');
  drawButton(b.shuffle, 'SHUFFLE', 'S key');
  // Weapon flash after a forge.
  if (state.weapon && state.weapon.timer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.weapon.timer);
    const wx = 355, wy = 350;
    ctx.strokeStyle = state.weapon.weakness ? '#ffd166' : '#e8eef4';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(wx - 90, wy + 40); ctx.lineTo(wx + 70, wy - 60); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#8b5a2b';
    ctx.beginPath(); ctx.moveTo(wx - 90, wy + 40); ctx.lineTo(wx - 120, wy + 62); ctx.stroke();
    text(ctx, `${state.weapon.word} → ${state.weapon.damage} damage`, wx, wy + 88, `bold 22px ${UI_FONT}`, '#ffd166');
    ctx.restore();
  }
}

function drawRack(ctx, state) {
  text(ctx, 'YOUR LETTERS — click a tile or type it', 640, 592, `bold 15px ${UI_FONT}`, '#9aa7b8');
  const used = new Set(state.word);
  rackRects().forEach((r, i) => {
    const letter = state.rack[i];
    if (!letter) return;
    tile(ctx, letter, r.x, r.y, r.w, { selected: used.has(i), dim: used.has(i) });
  });
  text(ctx, 'ENTER forge · BACKSPACE undo · C clear · S shuffle · P pause', 640, 700, `14px ${UI_FONT}`, '#7d8aa0');
}

function drawMessage(ctx, state) {
  if (state.messageTimer > 0 && state.message) {
    text(ctx, state.message, 640, 540, `bold 19px ${UI_FONT}`, '#ffd166');
  }
}

function drawTitle(ctx, best) {
  text(ctx, 'WORDFORGE', 640, 128, `bold 92px ${TITLE_FONT}`, '#ffd166');
  text(ctx, 'Forge words into weapons. Slay the monsters.', 640, 188, `italic 26px ${TITLE_FONT}`, '#f5f1e6');
  // How-to panel.
  rr(ctx, 290, 224, 700, 330, 16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.4)';
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 256, `bold 24px ${TITLE_FONT}`, '#ffd166');
  const lines = [
    '1.  Click tiles (or type) to build a word — 3 letters or more.',
    '2.  FORGE it: each letter is metal, longer words hit harder.',
    '3.  THE TWIST: every monster FEARS one metal — FIRE, FROST or STEEL.',
    '     A word with a feared letter deals DOUBLE damage.',
    '4.  Beat the fuse! When it burns out, the monster strikes a heart.',
    '5.  Slay all 5 monsters to win. You have 3 hearts.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 296 + i * 32, `19px ${UI_FONT}`, i === 2 ? '#ffd166' : '#e8eef4');
  });
  const b = buttonRects().start;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = '#e63946';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  text(ctx, 'START FORGING', b.x + b.w / 2, b.y + b.h / 2, `bold 26px ${UI_FONT}`, '#f5f1e6');
  if (best > 0) text(ctx, `Best score: ${best}`, 640, 668, `18px ${UI_FONT}`, '#c9d1d9');
}

function drawEnd(ctx, state, best, won) {
  ctx.fillStyle = 'rgba(10, 8, 6, 0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, won ? 'THE FORGE IS YOURS!' : 'THE MONSTERS PREVAIL', 640, 150, `bold 56px ${TITLE_FONT}`, won ? '#ffd166' : '#e63946');
  text(ctx, won ? 'All five monsters lie slain. The realm sings your name.' : 'Your hearts are spent — but the forge remembers every word.', 640, 205, `italic 22px ${TITLE_FONT}`, '#f5f1e6');
  const rows = [
    ['Final score', String(state.score)],
    ['Monsters slain', `${state.slain} / ${MONSTER_COUNT}`],
    ['Words forged', String(state.forged)],
    ['Best word', state.bestWord ? `${state.bestWord.word} (${state.bestWord.damage} dmg)` : '—'],
    ['Time in the forge', `${Math.round(state.playTime)}s`],
    ['Best score', String(Math.max(best, state.score))],
  ];
  rows.forEach(([label, value], i) => {
    const y = 270 + i * 44;
    text(ctx, label, 480, y, `21px ${UI_FONT}`, '#c9d1d9', 'left');
    text(ctx, value, 800, y, `bold 21px ${UI_FONT}`, '#ffd166', 'left');
  });
  text(ctx, 'Press SPACE or click to forge again', 640, 570, `bold 22px ${UI_FONT}`, '#f5f1e6');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(forge, screen, best, t) {
      const state = forge.state;
      ctx.save();
      if (state.shake > 0) {
        const s = state.shake * 14;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      drawBackground(ctx, t);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, best);
      } else {
        drawTopBar(ctx, state);
        if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
          drawMonsterPanel(ctx, forge, t);
          drawAnvil(ctx, forge);
          drawRack(ctx, state);
          drawMessage(ctx, state);
        }
        if (screen === SCREEN_PAUSED) {
          ctx.fillStyle = 'rgba(10, 8, 6, 0.7)';
          ctx.fillRect(0, 0, W, H);
          text(ctx, 'PAUSED', 640, 330, `bold 64px ${TITLE_FONT}`, '#ffd166');
          text(ctx, 'Press P or click to keep forging', 640, 390, `22px ${UI_FONT}`, '#f5f1e6');
        }
        if (screen === SCREEN_OVER) drawEnd(ctx, state, best, false);
        if (screen === SCREEN_WIN) drawEnd(ctx, state, best, true);
      }
      ctx.restore();
    },
  };
}
