// Screenshot scenes behind ?shot=cover|title|forge|victory. The scenes are real game
// states reached by the same rules: the cover stages a mid-battle word by hand (a state any
// player can reach), the forge and victory scenes are played forward by an autopilot that
// picks the best word the rack can make, so the frame is what a real game looks like.
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { bestWordFor } from './forge.js';
import { WORD_LIST } from './words.js';

/** Rack indices that spell `word` from `rack` (first unused match per letter). */
function indicesFor(word, rack) {
  const used = new Set();
  const out = [];
  for (const ch of word) {
    for (let i = 0; i < rack.length; i += 1) {
      if (!used.has(i) && rack[i] === ch) { used.add(i); out.push(i); break; }
    }
  }
  return out.length === word.length ? out : null;
}

function forgeBest(forge) {
  const best = bestWordFor(forge.state.rack, forge.monsterDef(), WORD_LIST);
  if (!best) return null;
  const idx = indicesFor(best.word, forge.state.rack);
  if (!idx) return null;
  forge.state.word = idx;
  return forge.forgeWord();
}

/**
 * Set `forge` to the named scene and return the screen to draw over it.
 * name: cover | title | forge | victory (anything else is title).
 */
export function stageShot(name, forge) {
  const state = forge.state;
  forge.reset();
  if (name === 'cover') {
    // Mid-battle against the Frost Wraith, the word FLAME staged on the anvil:
    // it carries FIRE letters, so the weakness bonus is visible on the cover.
    state.monsterIndex = 2;
    state.monsterHp = 74;
    state.fuse = 21;
    state.hearts = 3;
    state.score = 480;
    state.forged = 6;
    state.slain = 2;
    state.rack = ['F', 'L', 'A', 'M', 'E', 'R', 'S'];
    state.word = indicesFor('FLAME', state.rack) ?? [];
    state.bestWord = { word: 'EMBER', damage: 52 };
    state.bestDamage = 52;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'forge') {
    // A big-word moment, staged by hand from a state any player can reach: the Dragon
    // King at 120 HP, the rack holding QUEST — Q is FROST, the metal the King fears,
    // so the forge lands 48 damage with the weakness bonus, and the King stays standing
    // at 72 HP with the weapon flash and one floater still readable.
    state.monsterIndex = 4;
    state.monsterHp = 120;
    state.fuse = 21;
    state.hearts = 3;
    state.score = 1728;
    state.forged = 40;
    state.slain = 4;
    state.rack = ['Q', 'U', 'E', 'S', 'T', 'I', 'N'];
    state.word = indicesFor('QUEST', state.rack) ?? [];
    state.bestWord = { word: 'CANDLE', damage: 50 };
    state.bestDamage = 50;
    const result = forge.forgeWord();
    if (result && result.slain) forge.nextMonster();
    if (state.weapon) state.weapon.timer = 1.1;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'victory') {
    // Autopilot the whole campaign to victory.
    for (let i = 0; i < 400 && !state.won && !state.lost; i += 1) {
      const result = forgeBest(forge);
      if (!result) {
        forge.shuffleRack();
        continue;
      }
      if (result.slain) forge.nextMonster();
    }
    // Staging never ticks the clock: give the stat line a plausible campaign length.
    state.playTime = 247;
    state.floaters = [];
    return { screen: SCREEN_WIN, best: state.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
