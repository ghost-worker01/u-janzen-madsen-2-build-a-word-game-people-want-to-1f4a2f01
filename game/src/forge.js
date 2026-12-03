// WORDFORGE core: rack, bag, word building, damage, monsters, fuse, score.
// Pure logic, no drawing. The renderer reads this state; the input layer calls these methods.
import {
  BAG_COUNTS, ELEMENT_COLOR, FUSE_SECONDS, LETTER_POWER, MAX_HEARTS, MIN_WORD,
  MONSTER_COUNT, MONSTERS, RACK_SIZE, elementOf,
} from './config.js';
import { shuffle } from './random.js';
import { WORD_LIST, isWord } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_STRIKE = 1 << 0;
export const EVENT_SLAIN = 1 << 1;
export const EVENT_WON = 1 << 2;
export const EVENT_LOST = 1 << 3;

/** Damage of a word against a monster: letter powers + length bonus, doubled on weakness.
 * A word shorter than 3 letters, or not in the forge book, deals no damage at all. */
export function damageOf(word, monsterDef) {
  if (word.length < MIN_WORD || !isWord(word)) return { damage: 0, weakness: false, power: 0 };
  const letters = [...word.toUpperCase()];
  let power = 0;
  let weakness = false;
  for (const letter of letters) {
    power += LETTER_POWER[letter] ?? 1;
    if (elementOf(letter) === monsterDef.fear) weakness = true;
  }
  power += 5 * Math.max(0, letters.length - MIN_WORD);
  const damage = weakness ? power * 2 : power;
  return { damage, weakness, power };
}

/** Best word formable from a rack (multiset), by damage against a monster. Used by the autopilot. */
export function bestWordFor(rack, monsterDef, wordList) {
  const counts = {};
  for (const letter of rack) counts[letter] = (counts[letter] ?? 0) + 1;
  let best = null;
  for (const word of wordList) {
    if (word.length < MIN_WORD || word.length > rack.length) continue;
    const need = {};
    let ok = true;
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) { ok = false; break; }
    }
    if (!ok) continue;
    const scored = damageOf(word.toUpperCase(), monsterDef);
    if (best === null || scored.damage > best.damage) best = { word: word.toUpperCase(), ...scored };
  }
  return best;
}

export function createForge(random) {
  const state = {
    monsterIndex: 0,
    monsterHp: MONSTERS[0].hp,
    fuse: FUSE_SECONDS,
    hearts: MAX_HEARTS,
    score: 0,
    rack: [],
    bag: [],
    word: [], // rack indices, in order
    forged: 0,
    bestWord: null, // {word, damage}
    bestDamage: 0,
    slain: 0,
    message: '',
    messageTimer: 0,
    weapon: null, // {word, damage, weakness, timer} shown after a forge
    floaters: [], // {text, x, y, color, timer}
    shake: 0,
    won: false,
    lost: false,
    playTime: 0,
  };

  function buildBag() {
    const bag = [];
    for (const [letter, count] of Object.entries(BAG_COUNTS)) {
      for (let i = 0; i < count; i += 1) bag.push(letter);
    }
    return shuffle(bag, random);
  }

  function drawRack() {
    while (state.rack.length < RACK_SIZE && state.bag.length > 0) {
      state.rack.push(state.bag.pop());
    }
    // Bag ran dry: rebuild and keep playing (a long campaign never stalls).
    if (state.rack.length < RACK_SIZE) {
      state.bag = buildBag();
      while (state.rack.length < RACK_SIZE && state.bag.length > 0) state.rack.push(state.bag.pop());
    }
    // Every rack must hold at least one forgeable word. A dead rack would soft-lock the
    // game: shuffle only reorders the same letters, and the fuse strike changes nothing
    // about the rack. So a rack with no word in it is redrawn at once, fresh from the bag.
    let attempts = 0;
    while (state.rack.length === RACK_SIZE && bestWordFor(state.rack, monsterDef(), WORD_LIST) === null && attempts < 20) {
      state.bag.push(...state.rack);
      state.rack = [];
      shuffle(state.bag, random);
      while (state.rack.length < RACK_SIZE && state.bag.length > 0) state.rack.push(state.bag.pop());
      attempts += 1;
    }
  }

  function monsterDef() {
    return MONSTERS[state.monsterIndex];
  }

  function currentWord() {
    return state.word.map((i) => state.rack[i]).join('');
  }

  function say(message, seconds = 2.2) {
    state.message = message;
    state.messageTimer = seconds;
  }

  function reset() {
    state.monsterIndex = 0;
    state.monsterHp = MONSTERS[0].hp;
    state.fuse = FUSE_SECONDS;
    state.hearts = MAX_HEARTS;
    state.score = 0;
    state.rack = [];
    state.bag = buildBag();
    state.word = [];
    state.forged = 0;
    state.bestWord = null;
    state.bestDamage = 0;
    state.slain = 0;
    state.message = '';
    state.messageTimer = 0;
    state.weapon = null;
    state.floaters = [];
    state.shake = 0;
    state.won = false;
    state.lost = false;
    state.playTime = 0;
    drawRack();
  }

  function addLetter(rackIndex) {
    if (state.word.includes(rackIndex)) return false;
    if (state.word.length >= RACK_SIZE) return false;
    state.word.push(rackIndex);
    return true;
  }

  function addLetterByChar(letter) {
    for (let i = 0; i < state.rack.length; i += 1) {
      if (state.rack[i] === letter && !state.word.includes(i)) return addLetter(i);
    }
    return false;
  }

  function removeLast() {
    state.word.pop();
  }

  function clearWord() {
    state.word = [];
  }

  function shuffleRack() {
    const letters = state.rack.slice();
    shuffle(letters, random);
    state.rack = letters;
    state.word = [];
  }

  /** Forge the current word into a weapon. Returns {ok, damage, weakness} or {ok:false, reason}. */
  function forgeWord() {
    const word = currentWord();
    if (word.length < MIN_WORD) return { ok: false, reason: `A word needs at least ${MIN_WORD} letters.` };
    if (!isWord(word)) return { ok: false, reason: `"${word}" is not in the forge book. Try another word.` };
    const def = monsterDef();
    const { damage, weakness } = damageOf(word, def);
    state.monsterHp = Math.max(0, state.monsterHp - damage);
    state.score += damage;
    state.forged += 1;
    if (damage > state.bestDamage) {
      state.bestDamage = damage;
      state.bestWord = { word, damage };
    }
    // Spend the used tiles, refill the rack.
    const used = new Set(state.word);
    state.rack = state.rack.filter((_, i) => !used.has(i));
    state.word = [];
    drawRack();
    state.weapon = { word, damage, weakness, timer: 1.1 };
    state.floaters.push({
      text: weakness ? `-${damage} WEAKNESS!` : `-${damage}`,
      color: weakness ? '#ffd166' : '#ffffff', timer: 1.2,
    });
    state.shake = weakness ? 0.35 : 0.18;
    if (state.monsterHp <= 0) {
      const timeBonus = Math.round(state.fuse) * 5;
      state.score += 100 + timeBonus;
      state.slain += 1;
      state.hearts = Math.min(MAX_HEARTS, state.hearts + 1);
      say(`${def.name} slain! +100, time bonus +${timeBonus}.`, 2.6);
      return { ok: true, damage, weakness, slain: true, timeBonus };
    }
    say(weakness ? `WEAKNESS! ${word} deals ${damage} damage!` : `${word} forged for ${damage} damage.`, 1.8);
    return { ok: true, damage, weakness };
  }

  function nextMonster() {
    state.monsterIndex += 1;
    if (state.monsterIndex >= MONSTER_COUNT) {
      state.won = true;
      return EVENT_WON;
    }
    state.monsterHp = MONSTERS[state.monsterIndex].hp;
    state.fuse = FUSE_SECONDS;
    say(`${MONSTERS[state.monsterIndex].name} approaches! It fears ${MONSTERS[state.monsterIndex].fear}.`, 2.6);
    return EVENT_SLAIN;
  }

  /** Advance the fuse and timers. Returns event flags. */
  function step(dt) {
    if (state.won || state.lost) return EVENT_NONE;
    state.playTime += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.weapon && state.weapon.timer > 0) state.weapon.timer -= dt;
    if (state.shake > 0) state.shake -= dt;
    for (const floater of state.floaters) floater.timer -= dt;
    state.floaters = state.floaters.filter((f) => f.timer > 0);
    state.fuse -= dt;
    if (state.fuse <= 0) {
      state.hearts -= 1;
      state.shake = 0.4;
      state.fuse = FUSE_SECONDS;
      say(`${monsterDef().name} strikes! You lose a heart.`, 2.2);
      if (state.hearts <= 0) {
        state.lost = true;
        return EVENT_STRIKE | EVENT_LOST;
      }
      return EVENT_STRIKE;
    }
    return EVENT_NONE;
  }

  reset();
  return {
    state,
    reset,
    monsterDef,
    currentWord,
    addLetter,
    addLetterByChar,
    removeLast,
    clearWord,
    shuffleRack,
    forgeWord,
    nextMonster,
    step,
    damageOf,
    elementColor: (letter) => ELEMENT_COLOR[elementOf(letter)],
  };
}
