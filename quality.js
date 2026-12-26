/* Lanebreakers - picks the graphics level when it is set to Auto. No DOM, no Three.js.
   It judges the middle frame of each second or so, so one stutter never counts. A step down needs several slow
   spells in a row and is taken back if it did not help (a phone held at 30 frames, for example by its battery
   saver, is not a slow phone). After a long smooth spell it steps back up; a level that was too slow twice is left alone. */
'use strict';
const autoQuality = (() => {
  const ORDER = ['low', 'medium', 'high'], SPELL = 60, SLOW = .029, SMOOTH = .0205, NEED = 3, WAIT = 2, CLIMB = 24;
  return function (tier = 'high') {
    let at = ORDER.indexOf(tier), times = [], slow = 0, smooth = 0, wait = WAIT, trial = null, held = false; const fails = [0, 0, 0];
    const move = i => { at = i; slow = smooth = 0; wait = WAIT; return ORDER[at]; };
    return {
      get tier() { return ORDER[at]; },
      /* Give it every frame's length in seconds. Returns the new level when it should change, otherwise null. */
      frame(dt) {
        if (dt > .25) return null;                       // the page was in the background
        times.push(dt); if (times.length < SPELL) return null;
        const mid = times.sort((a, b) => a - b)[SPELL >> 1]; times = [];
        if (wait > 0) { wait--; return null; }           // settle after a change or at the start
        if (trial) { const helped = mid < trial.mid * .85, back = trial.from; trial = null; if (!helped) { held = true; fails[back] = 0; return move(back); } }
        if (mid > SLOW) { smooth = 0; if (at > 0 && !held && ++slow >= NEED) { trial = { from: at, mid }; fails[at]++; return move(at - 1); } }
        else { slow = 0; if (mid < SMOOTH) { held = false; if (at < 2 && fails[at + 1] < 2 && ++smooth >= CLIMB) return move(at + 1); } else smooth = 0; }
        return null;
      }
    };
  };
})();
globalThis.autoQuality = autoQuality;
