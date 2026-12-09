// One controller that keyboard and touch both write into. The game reads
// it once per tick with sample(), which turns it into simulation input.

export function createController() {
  const held = { up: false, down: false, left: false, right: false };
  let actionPresses = 0;
  let skillPresses = 0;
  let duelChoice = null;
  let autoAccel = false;

  return {
    held,
    press: () => { actionPresses++; },
    pressSkill: () => { skillPresses++; },
    chooseDuel: (choice) => { duelChoice = choice; },
    setAutoAccel: (on) => { autoAccel = !!on; },
    get autoAccel() { return autoAccel; },

    /** Build this tick's input. Button presses are used up once read. */
    sample(phase) {
      let throttle = (held.up ? 1 : 0) - (held.down ? 1 : 0);
      if (autoAccel && !held.down) throttle = 1;
      const input = {
        throttle,
        steer: (held.left ? 1 : 0) - (held.right ? 1 : 0),
        feedPresses: phase === 'feeding' ? actionPresses : 0,
        useItem: phase === 'racing' && actionPresses > 0,
        useSkill: phase === 'racing' && skillPresses > 0,
        duelChoice: phase === 'duel' ? duelChoice : null,
      };
      actionPresses = 0;
      skillPresses = 0;
      if (phase !== 'duel') duelChoice = null;
      return input;
    },

    releaseAll() {
      for (const k in held) held[k] = false;
      actionPresses = 0;
      skillPresses = 0;
      duelChoice = null;
    },
  };
}
