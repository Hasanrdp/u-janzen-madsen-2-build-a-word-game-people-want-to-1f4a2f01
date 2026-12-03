// Everything the player sees: the title screen, the round in progress and
// the end of a game, drawn as plain DOM so the words stay crisp and readable.
import {
  GAME_SECONDS, WORDS_PER_GAME, HINT_COST, SKIP_COST,
  currentWord, nextPiece, wordPoints, gradeFor, accuracy,
} from './game.js';

const $ = (selector) => document.querySelector(selector);

function bestScore() {
  try {
    return Number(window.localStorage.getItem('syllable-splice-best') || 0);
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    if (score > bestScore()) window.localStorage.setItem('syllable-splice-best', String(score));
  } catch {
    // A browser that blocks storage still plays fine.
  }
}

function dots(game) {
  let out = '';
  for (let i = 0; i < WORDS_PER_GAME; i += 1) {
    const done = i < game.round || (i === game.round && game.screen === 'end');
    const current = i === game.round && game.screen === 'play';
    out += `<span class="dot${done ? ' done' : ''}${current ? ' now' : ''}" aria-hidden="true"></span>`;
  }
  return out;
}

function timerClass(seconds) {
  if (seconds <= 15) return 'timer low';
  if (seconds <= 40) return 'timer warm';
  return 'timer';
}

export function renderTitle(game) {
  const best = bestScore();
  $('#app').innerHTML = `
    <main class="screen title-screen">
      <p class="kicker">A WORD GAME IN PIECES</p>
      <h1 class="logo">SYLLABLE<br><span>SPLICE</span></h1>
      <p class="tagline">Every word is broken into pieces. Snap them together, in order, before the clock runs out.</p>
      <section class="howto" aria-label="How to play">
        <h2>How to play</h2>
        <ol>
          <li><b>Read the clue.</b> It tells you the word — but not its pieces.</li>
          <li><b>Click the pieces in order</b> to spell the word. A fake piece, or the right piece at the wrong time, costs 3 seconds.</li>
          <li><b>Splice 10 words in 120 seconds.</b> Clean words build your streak: each one is worth 100 points, plus 10 per streak.</li>
        </ol>
        <p class="controls">Mouse: click a tile &nbsp;·&nbsp; Keyboard: <kbd>1</kbd>–<kbd>9</kbd> pick a tile, <kbd>Backspace</kbd> undo, <kbd>H</kbd> hint, <kbd>Enter</kbd> start</p>
        <p class="twist">The twist: you never see the word — only its clue and its scattered syllables. Your ear has to hear the word before your eyes do.</p>
      </section>
      <button class="big-button" data-action="start" type="button">Start splicing</button>
      ${best > 0 ? `<p class="best">Best score so far: <b>${best}</b></p>` : '<p class="best">No best score yet — be the first to set one.</p>'}
      <p class="foot">10 words · 120 seconds · 3 hints · no two games alike</p>
    </main>`;
}

export function renderPlay(game) {
  const word = currentWord(game);
  const slots = word.pieces.map((piece, index) => {
    const filled = game.placed[index];
    return `<span class="slot${filled ? ' filled' : ''}">${filled || ''}</span>`;
  }).join('');
  const tiles = game.tray.map((tile, index) => {
    const classes = ['tile'];
    if (tile.used) classes.push('used');
    if (tile.wrong) classes.push('wrong');
    return `<button class="${classes.join(' ')}" data-tile="${index}" type="button" ${tile.used ? 'disabled' : ''}>${tile.text}<span class="key">${index + 1}</span></button>`;
  }).join('');
  const minutes = Math.floor(game.secondsLeft / 60);
  const seconds = String(game.secondsLeft % 60).padStart(2, '0');
  $('#app').innerHTML = `
    <main class="screen play-screen">
      <header class="topbar">
        <div class="brand">SYLLABLE <span>SPLICE</span></div>
        <div class="progress" aria-label="Round ${game.round + 1} of ${WORDS_PER_GAME}">${dots(game)}</div>
        <div class="score-box">SCORE <b>${game.score}</b></div>
        <div class="streak-box">STREAK <b>${game.streak > 0 ? `x${game.streak}` : '—'}</b></div>
        <div class="${timerClass(game.secondsLeft)}" aria-label="${game.secondsLeft} seconds left">${minutes}:${seconds}</div>
      </header>
      <div class="timer-track"><div class="timer-fill" style="width:${(game.secondsLeft / GAME_SECONDS) * 100}%"></div></div>
      <section class="clue-card">
        <p class="round-label">ROUND ${game.round + 1} OF ${WORDS_PER_GAME} · ${word.pieces.length} PIECES · ${word.word.length} LETTERS</p>
        <p class="clue">“${word.clue}”</p>
        <p class="next-hint">${game.placed.length === word.pieces.length ? 'Word complete — nice splicing!' : `${game.placed.length} of ${word.pieces.length} pieces placed — say the word aloud, then find its next piece.`}</p>
      </section>
      <div class="slots" aria-label="Your word so far">${slots}</div>
      <div class="tray" aria-label="Syllable pieces">${tiles}</div>
      <p class="feedback ${game.feedbackKind}" role="status">${game.feedback}</p>
      <div class="actions">
        <button class="action" data-action="hint" type="button">Hint (−${HINT_COST} pts, ${game.hintsLeft} left)</button>
        <button class="action" data-action="undo" type="button">↩ Undo piece</button>
        <button class="action" data-action="skip" type="button">⏭ Skip word (−${SKIP_COST} pts)</button>
        <button class="action" data-action="restart" type="button">↻ Restart game</button>
      </div>
      <p class="foot">Next word is worth ${wordPoints(game.streak)} points at your current streak.</p>
    </main>`;
}

export function renderEnd(game) {
  saveBest(game.score);
  const grade = gradeFor(game.score);
  const gradeLine = {
    S: 'Flawless splicing — a master of the pieces!',
    A: 'Sharp ears and quick fingers!',
    B: 'A solid splice — the words nearly had you.',
    C: 'The pieces fought back this time. Go again!',
  }[grade];
  $('#app').innerHTML = `
    <main class="screen end-screen">
      <p class="kicker">GAME OVER — ${game.finishedReason.toUpperCase()}</p>
      <div class="grade" aria-label="Grade ${grade}">${grade}</div>
      <p class="grade-line">${gradeLine}</p>
      <p class="final-score">FINAL SCORE <b>${game.score}</b></p>
      ${game.timeBonus > 0 ? `<p class="bonus">Including a time bonus of +${game.timeBonus} for finishing with ${game.timeBonus} seconds to spare.</p>` : ''}
      <section class="stats" aria-label="Your game in numbers">
        <div><b>${game.solved}</b><span>words spliced</span></div>
        <div><b>${game.skipped}</b><span>words skipped</span></div>
        <div><b>${accuracy(game)}%</b><span>tile accuracy</span></div>
        <div><b>${game.bestStreak}</b><span>best streak</span></div>
        <div><b>${game.hintsUsed}</b><span>hints used</span></div>
        <div><b>${game.misses}</b><span>wrong pieces</span></div>
      </section>
      <button class="big-button" data-action="again" type="button">Play again</button>
      <p class="best">Best score: <b>${Math.max(bestScore(), game.score)}</b></p>
      <p class="foot">Grades: S 1300+ · A 1050+ · B 750+ — a perfect game tops out near 1570.</p>
    </main>`;
}

/** Redraw the screen the game is on now. */
export function render(game) {
  if (game.screen === 'title') renderTitle(game);
  else if (game.screen === 'play') renderPlay(game);
  else renderEnd(game);
}
