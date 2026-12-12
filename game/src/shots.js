// Screenshot scenes behind ?shot=start|play|boss|end&seed=N. Each scene plays
// the real rules forward from a fresh run with the greedy autopilot, so every
// frame is a real game state and the same seed always gives the same frame.
import { createRun, startRun, enterNode, autopilotTurn, chooseReward, restChoice } from './run.js';
import { availableNodes } from './mapgen.js';

function freshRun(seed) {
  const run = createRun(seed);
  startRun(run);
  return run;
}

function settleCombat(run) {
  // Play one full turn so the hand, energy and intents shown are mid-combat.
  autopilotTurn(run);
  run.floats = [];
  run.comboFlash = '';
}

function chooseFirstAvailable(run) {
  const nodes = availableNodes(run.starMap);
  if (nodes.length === 0) return false;
  // Prefer combat on the way to the boss; rest/shop only when they are the
  // only reachable kind, matching a player pushing for the boss.
  const pick = nodes.find((n) => n.kind === 'combat') || nodes.find((n) => n.kind === 'elite') || nodes[0];
  enterNode(run, pick.id);
  return true;
}

function playUntil(run, screen, maxSteps) {
  for (let step = 0; step < maxSteps && run.screen !== screen; step += 1) {
    if (run.screen === 'combat') autopilotTurn(run);
    else if (run.screen === 'reward') chooseReward(run, run.rewardCards[0] ? run.rewardCards[0].uid : null);
    else if (run.screen === 'rest') restChoice(run, 'heal');
    else if (run.screen === 'shop') run.screen = 'map';
    else if (run.screen === 'map') { if (!chooseFirstAvailable(run)) break; }
    else break;
  }
}

export function stageShot(name, seed) {
  const run = freshRun(seed);
  if (name === 'start') {
    return run; // The star map, before any room is chosen.
  }
  if (name === 'play') {
    chooseFirstAvailable(run);
    settleCombat(run);
    return run;
  }
  if (name === 'boss') {
    playUntil(run, 'combat', 60);
    // Keep advancing until the current node is the boss room.
    let guard = 0;
    while (run.currentNode && run.currentNode.kind !== 'boss' && guard < 300) {
      guard += 1;
      if (run.screen === 'combat') autopilotTurn(run);
      else if (run.screen === 'reward') chooseReward(run, run.rewardCards[0] ? run.rewardCards[0].uid : null);
      else if (run.screen === 'rest') restChoice(run, 'heal');
      else if (run.screen === 'shop') run.screen = 'map';
      else if (run.screen === 'map') { if (!chooseFirstAvailable(run)) break; }
      else break;
    }
    if (run.screen === 'combat') settleCombat(run);
    run.floats = [];
    return run;
  }
  // end: play the whole run to victory or defeat.
  playUntil(run, 'victory', 400);
  if (run.screen !== 'victory' && run.screen !== 'defeat') {
    // The autopilot stalled (e.g. in a shop loop): force the end state the
    // run actually reached by draining remaining combats.
    let guard = 0;
    while (run.screen !== 'victory' && run.screen !== 'defeat' && guard < 400) {
      guard += 1;
      if (run.screen === 'combat') autopilotTurn(run);
      else if (run.screen === 'reward') chooseReward(run, null);
      else if (run.screen === 'rest') restChoice(run, 'heal');
      else if (run.screen === 'shop') run.screen = 'map';
      else if (run.screen === 'map') { if (!chooseFirstAvailable(run)) break; }
      else break;
    }
  }
  run.floats = [];
  run.comboFlash = '';
  return run;
}
