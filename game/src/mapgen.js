// The branching star map: 6 floors, each with 2-3 rooms, edges to the next floor.
// Floor 0 combat, 1 combat/elite, 2 rest/shop, 3 combat, 4 elite/combat, 5 boss.
// A node is available only when the previous floor's chosen node links to it.
import { ROOM_KINDS } from './config.js';
import { sampleDistinct } from './random.js';

const FLOOR_KINDS = [
  ['combat', 'combat'],
  ['combat', 'elite', 'combat'],
  ['rest', 'shop'],
  ['combat', 'combat', 'elite'],
  ['elite', 'combat'],
  ['boss'],
];

export function generateStarMap(random) {
  const floors = FLOOR_KINDS.map((kinds, floor) => kinds.map((kind, row) => ({
    id: `f${floor}r${row}`, floor, row, kind, icon: ROOM_KINDS[kind], cleared: false, available: floor === 0,
  })));
  // Edges: each node links to 1-2 nodes on the next floor, guaranteeing every node
  // on the next floor has at least one incoming edge.
  for (let floor = 0; floor < floors.length - 1; floor += 1) {
    const cur = floors[floor];
    const next = floors[floor + 1];
    for (const node of cur) {
      node.next = sampleDistinct(random, next.map((n) => n.id), next.length === 1 ? 1 : 2);
    }
    for (const node of next) {
      if (!cur.some((n) => n.next.includes(node.id))) {
        const donor = cur[Math.floor(random() * cur.length)];
        if (!donor.next.includes(node.id)) donor.next.push(node.id);
      }
    }
  }
  return { floors, currentFloor: -1, currentId: null };
}

export function availableNodes(starMap) {
  return starMap.floors.flat().filter((n) => n.available && !n.cleared);
}

export function nodeById(starMap, id) {
  return starMap.floors.flat().find((n) => n.id === id) || null;
}

export function advanceMap(starMap, node) {
  node.cleared = true;
  starMap.currentFloor = node.floor;
  starMap.currentId = node.id;
  const nextFloor = starMap.floors[node.floor + 1];
  for (const floor of starMap.floors) {
    for (const n of floor) n.available = false;
  }
  if (nextFloor) {
    for (const n of nextFloor) n.available = node.next.includes(n.id);
  }
}
