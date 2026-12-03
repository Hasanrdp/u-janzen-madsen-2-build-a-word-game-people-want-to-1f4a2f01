// The entry point: wires the game to the page, the keyboard and the clock,
// and stages the screenshot scenes when the page is opened with ?shot=.
import { createGame, startGame, chooseTile, undoTile, useHint, skipWord, advance, tick } from './game.js';
import { render } from './render.js';
import { playClick, playWrong, playWord, playWin } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Date.now() % 2147483647);
const shot = params.get('shot');

const game = createGame(seed);
let clock = null;
let advanceTimer = null;

function stopClock() {
  if (clock !== null) {
    window.clearInterval(clock);
    clock = null;
  }
  if (advanceTimer !== null) {
    window.clearTimeout(advanceTimer);
    advanceTimer = null;
  }
}

function startClock() {
  stopClock();
  clock = window.setInterval(() => {
    if (tick(game)) {
      stopClock();
      playWin();
      render(game);
    } else {
      render(game);
    }
  }, 1000);
}

function beginGame() {
  stopClock();
  startGame(game);
  render(game);
  startClock();
}

function afterMove(result) {
  if (result === 'placed') {
    playClick();
    render(game);
  } else if (result === 'wrong') {
    playWrong();
    render(game);
  } else if (result === 'done') {
    playWord();
    render(game);
    advanceTimer = window.setTimeout(() => {
      if (!game.running || game.screen !== 'play') return;
      advance(game);
      if (game.screen === 'play') render(game);
      else {
        stopClock();
        playWin();
        render(game);
      }
    }, 950);
  } else if (result === 'hint') {
    playClick();
    render(game);
  }
}

function onAction(action) {
  if (action === 'start' || action === 'again') {
    beginGame();
    return;
  }
  if (game.screen !== 'play' || !game.running) return;
  if (action === 'hint') afterMove(useHint(game));
  else if (action === 'undo') {
    if (undoTile(game)) {
      playClick();
      render(game);
    }
  } else if (action === 'skip') {
    stopClock();
    skipWord(game);
    render(game);
    if (game.screen === 'play') startClock();
    else playWin();
  } else if (action === 'restart') {
    beginGame();
  }
}

document.addEventListener('click', (event) => {
  const tile = event.target.closest('[data-tile]');
  if (tile) {
    const index = Number.parseInt(tile.dataset.tile, 10);
    afterMove(chooseTile(game, index));
    return;
  }
  const button = event.target.closest('[data-action]');
  if (button) onAction(button.dataset.action);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (game.screen === 'title' || game.screen === 'end')) {
    beginGame();
    return;
  }
  if (game.screen !== 'play' || !game.running) return;
  if (event.key >= '1' && event.key <= '9') {
    afterMove(chooseTile(game, Number.parseInt(event.key, 10) - 1));
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    if (undoTile(game)) {
      playClick();
      render(game);
    }
  } else if (event.key === 'h' || event.key === 'H') {
    afterMove(useHint(game));
  }
});

// A staged scene (?shot=start|play|end) plays the real game forward with an
// autopilot, so the screenshot is a frame of real play, not a mock-up.
if (shot) {
  stageShot(shot, game);
  render(game);
} else {
  render(game);
}
