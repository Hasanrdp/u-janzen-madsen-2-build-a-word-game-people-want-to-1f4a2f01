// The rules of Syllable Splice: the state of one game, and every move a
// player can make in it. No DOM here, so the same logic drives the real game
// and the staged screenshots.
import { WORDS, DECOYS } from './words.js';
import { makeRandom, shuffle, pickSome } from './random.js';

export const GAME_SECONDS = 120;
export const WORDS_PER_GAME = 10;
export const HINTS_PER_GAME = 3;
export const WRONG_PENALTY_SECONDS = 3;
export const HINT_COST = 25;
export const SKIP_COST = 50;
export const WORD_BASE_POINTS = 100;
export const STREAK_POINTS = 10;

/** Points for solving a word with the streak the player has right now. */
export function wordPoints(streak) {
  return WORD_BASE_POINTS + STREAK_POINTS * streak;
}

export function gradeFor(score) {
  if (score >= 1300) return 'S';
  if (score >= 1050) return 'A';
  if (score >= 750) return 'B';
  return 'C';
}

/** A fresh game: ten words drawn from the bank, in seed order. */
export function createGame(seed) {
  const random = makeRandom(seed);
  const picked = pickSome(WORDS, WORDS_PER_GAME, random);
  return {
    seed,
    screen: 'title',
    round: 0,
    words: picked,
    tray: [],
    placed: [],
    missesInWord: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    skipped: 0,
    misses: 0,
    picks: 0,
    correctPicks: 0,
    hintsLeft: HINTS_PER_GAME,
    hintsUsed: 0,
    secondsLeft: GAME_SECONDS,
    running: false,
    feedback: '',
    feedbackKind: '',
    finishedReason: '',
    timeBonus: 0,
  };
}

/** The word this round asks for. */
export function currentWord(game) {
  return game.words[game.round];
}

/** The piece the player must snap in next. */
export function nextPiece(game) {
  return currentWord(game).pieces[game.placed.length];
}

/** Lay out the tray for the current round: the word's pieces, shuffled, plus
 *  one or two decoys that belong to no word. */
export function dealRound(game, random) {
  const word = currentWord(game);
  const decoyCount = word.pieces.length >= 4 ? 1 : 2;
  const decoys = pickSome(DECOYS, decoyCount, random);
  const tiles = word.pieces.map((text, index) => ({ text, piece: index, decoy: false, used: false }));
  for (const text of decoys) tiles.push({ text, piece: -1, decoy: true, used: false });
  game.tray = shuffle(tiles, random);
  game.placed = [];
  game.missesInWord = 0;
}

export function startGame(game) {
  const random = makeRandom(game.seed);
  // Re-draw the same ten words, then deal the first round.
  game.words = pickSome(WORDS, WORDS_PER_GAME, random);
  game.round = 0;
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.solved = 0;
  game.skipped = 0;
  game.misses = 0;
  game.picks = 0;
  game.correctPicks = 0;
  game.hintsLeft = HINTS_PER_GAME;
  game.hintsUsed = 0;
  game.secondsLeft = GAME_SECONDS;
  game.running = true;
  game.screen = 'play';
  game.finishedReason = '';
  game.timeBonus = 0;
  dealRound(game, random);
  game.feedback = 'Snap the pieces in order — first piece first!';
  game.feedbackKind = 'info';
  game.random = random;
}

/** Snap tile `trayIndex` into the next slot. Returns 'placed', 'wrong' or 'done'. */
export function chooseTile(game, trayIndex) {
  if (!game.running || game.screen !== 'play') return 'idle';
  const tile = game.tray[trayIndex];
  if (!tile || tile.used) return 'idle';
  game.picks += 1;
  if (tile.text === nextPiece(game) && !tile.decoy) {
    tile.used = true;
    game.placed.push(tile.text);
    game.correctPicks += 1;
    if (game.placed.length === currentWord(game).pieces.length) {
      const gained = wordPoints(game.streak);
      game.score += gained;
      game.solved += 1;
      game.streak += 1;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
      game.feedback = `Spliced! ${currentWord(game).word} — +${gained} points.`;
      game.feedbackKind = 'good';
      return 'done';
    }
    game.feedback = 'That piece fits — keep going!';
    game.feedbackKind = 'good';
    return 'placed';
  }
  tile.wrong = true;
  game.misses += 1;
  game.missesInWord += 1;
  game.streak = 0;
  game.secondsLeft = Math.max(0, game.secondsLeft - WRONG_PENALTY_SECONDS);
  game.feedback = tile.decoy
    ? `"${tile.text}" belongs to no word here — minus ${WRONG_PENALTY_SECONDS} seconds.`
    : `"${tile.text}" goes later in the word — minus ${WRONG_PENALTY_SECONDS} seconds.`;
  game.feedbackKind = 'bad';
  return 'wrong';
}

/** Take the last placed piece back off the board. */
export function undoTile(game) {
  if (!game.running || game.screen !== 'play' || game.placed.length === 0) return false;
  const text = game.placed.pop();
  const tile = game.tray.find((t) => t.used && t.text === text);
  if (tile) tile.used = false;
  game.feedback = 'Piece taken back.';
  game.feedbackKind = 'info';
  return true;
}

/** Reveal the next piece for a price: it snaps itself into place. */
export function useHint(game) {
  if (!game.running || game.screen !== 'play') return 'idle';
  if (game.hintsLeft <= 0) {
    game.feedback = 'No hints left — trust your ear!';
    game.feedbackKind = 'info';
    return 'none';
  }
  if (game.placed.length === currentWord(game).pieces.length) return 'idle';
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - HINT_COST);
  const wanted = nextPiece(game);
  const tile = game.tray.find((t) => !t.used && !t.decoy && t.text === wanted);
  if (tile) {
    tile.used = true;
    game.placed.push(tile.text);
    game.correctPicks += 1;
  }
  if (game.placed.length === currentWord(game).pieces.length) {
    const gained = wordPoints(game.streak);
    game.score += gained;
    game.solved += 1;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.feedback = `Hint finished the word — +${gained} points, minus ${HINT_COST} for the hint.`;
    game.feedbackKind = 'good';
    return 'done';
  }
  game.feedback = `Hint: the next piece is "${wanted}" — minus ${HINT_COST} points.`;
  game.feedbackKind = 'info';
  return 'hint';
}

/** Give up on this word and move on, at a price. */
export function skipWord(game) {
  if (!game.running || game.screen !== 'play') return false;
  game.skipped += 1;
  game.streak = 0;
  game.score = Math.max(0, game.score - SKIP_COST);
  game.feedback = `Skipped — the word was ${currentWord(game).word}. Minus ${SKIP_COST} points.`;
  game.feedbackKind = 'bad';
  advance(game);
  return true;
}

/** Move to the next round, or finish the game when the words run out. */
export function advance(game) {
  if (game.round + 1 >= WORDS_PER_GAME) {
    finishGame(game, 'all words spliced');
    return;
  }
  game.round += 1;
  dealRound(game, game.random);
}

/** One second of the clock. Returns true when the game just ended. */
export function tick(game) {
  if (!game.running || game.screen !== 'play') return false;
  game.secondsLeft -= 1;
  if (game.secondsLeft <= 0) {
    game.secondsLeft = 0;
    finishGame(game, 'time ran out');
    return true;
  }
  return false;
}

export function finishGame(game, reason) {
  game.running = false;
  game.finishedReason = reason;
  if (game.round + 1 >= WORDS_PER_GAME && game.solved + game.skipped >= WORDS_PER_GAME) {
    game.timeBonus = game.secondsLeft;
    game.score += game.timeBonus;
  }
  game.screen = 'end';
}

/** Accuracy across the whole game, as a whole percent. */
export function accuracy(game) {
  if (game.picks === 0) return 100;
  return Math.round((game.correctPicks / game.picks) * 100);
}
