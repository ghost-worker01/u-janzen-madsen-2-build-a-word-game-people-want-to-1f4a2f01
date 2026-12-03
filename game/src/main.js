// Boot and the one loop: input is read every frame, the forge advances in fixed 1/60 s
// steps, and the renderer paints what is there. Screens: title, play, paused, game over,
// victory.
//
// ?seed=N fixes the letter bag. ?shot=cover|title|forge|victory (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createForge, EVENT_LOST, EVENT_STRIKE, EVENT_WON } from './forge.js';
import { ACTION_BACKSPACE, ACTION_CLEAR, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SHUFFLE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, hitTest } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const forge = createForge(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, forge);
  let painted = 0;
  function paint() {
    renderer.draw(forge, scene.screen, scene.best, 1.7);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    forge.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Forge words to slay the monsters.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (forge.state.score > best) {
      best = forge.state.score;
      saveBest(best);
    }
    if (won) audio.win();
    else audio.lose();
    announce(won ? `Victory! Score ${forge.state.score}.` : `Game over. Score ${forge.state.score}. Best ${best}.`);
  }

  function tryForge() {
    const result = forge.forgeWord();
    if (!result.ok) {
      audio.invalid();
      forge.state.message = result.reason;
      forge.state.messageTimer = 2.0;
      announce(result.reason);
      return;
    }
    audio.forge(result.weakness);
    if (result.slain) {
      audio.slain();
      const event = forge.nextMonster();
      if (event === EVENT_WON) endGame(true);
    }
  }

  function handleInput() {
    const actions = input.takeActions();
    for (const letter of input.takeLetters()) {
      if (screen === SCREEN_PLAY && forge.addLetterByChar(letter)) audio.click();
    }
    for (const click of input.takeClicks()) {
      const hit = hitTest(screen, forge.state, click.x, click.y);
      if (!hit) continue;
      if (hit.type === 'start') {
        if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) startGame();
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      } else if (hit.type === 'pause') {
        if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      } else if (screen === SCREEN_PLAY && hit.type === 'tile') {
        if (forge.addLetter(hit.index)) audio.click();
      } else if (screen === SCREEN_PLAY && hit.type === 'forge') tryForge();
      else if (screen === SCREEN_PLAY && hit.type === 'clear') forge.clearWord();
      else if (screen === SCREEN_PLAY && hit.type === 'shuffle') { forge.shuffleRack(); audio.click(); }
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) tryForge();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_BACKSPACE) forge.removeLast();
      if (actions & ACTION_CLEAR) forge.clearWord();
      if (actions & ACTION_SHUFFLE) { forge.shuffleRack(); audio.click(); }
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = forge.step(STEP);
    if (events & EVENT_STRIKE) audio.strike();
    if (events & EVENT_LOST) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    handleInput();
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(forge, screen, best, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Wordforge. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
