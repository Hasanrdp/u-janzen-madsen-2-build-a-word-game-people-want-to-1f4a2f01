// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game with a simple autopilot (always snap the
// next correct piece), so the frame is what real play looks like and the same
// seed always gives the same frame.
import { createGame, startGame, chooseTile, advance, nextPiece, WORDS_PER_GAME } from './game.js';

/** Click the tray tile holding the next correct piece. */
function snapNextPiece(game) {
  const wanted = nextPiece(game);
  const index = game.tray.findIndex((tile) => !tile.used && !tile.decoy && tile.text === wanted);
  if (index === -1) return 'idle';
  return chooseTile(game, index);
}

/** Solve the whole word showing, piece by piece. */
function solveWord(game) {
  let result = 'placed';
  while (result === 'placed') result = snapNextPiece(game);
  return result;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start).
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    game.screen = 'title';
    return;
  }
  startGame(game);
  if (name === 'play') {
    solveWord(game);
    advance(game);
    snapNextPiece(game);
    snapNextPiece(game);
    game.secondsLeft = 104;
    game.feedback = 'That piece fits — keep going!';
    game.feedbackKind = 'good';
    return;
  }
  // end: solve every word cleanly, then stop the clock with time to spare.
  for (let round = 0; round < WORDS_PER_GAME; round += 1) {
    solveWord(game);
    if (round === WORDS_PER_GAME - 1) game.secondsLeft = 41;
    advance(game);
  }
}

export { createGame };
