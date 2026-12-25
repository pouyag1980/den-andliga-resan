import {connectLevel} from './game-level.js';

const game = connectLevel('map');
// Coordinates are percentages of the artwork, measured along the path's center.
const route = [
  [[10,90.5]],
  [[42,90.5]],
  [[77.3,90.5]],
  [[77.3,53.3],[46.3,53.3]],
  [[46.3,24.3],[65.4,24.3]],
  [[89,24.3]]
];
const token = document.querySelector('.map-token');
const status = document.querySelector('#map-status');
const advance = document.querySelector('#advance');
const reset = document.querySelector('#reset');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let stop = game ? game.initial.next-1 : 0;
let position = route[stop].at(-1);
let walking = null;
let run = 0;

function place(point) {
  position = point;
  token.style.left = `${point[0]}%`;
  token.style.top = `${point[1]}%`;
}

function update() {
  advance.disabled = stop === 5;
  if (stop === 0) {
    status.textContent = 'Jessika står vid START.';
    advance.textContent = 'Gå till bana 1';
  } else if (stop < 5) {
    status.textContent = `Jessika är framme vid bana ${stop}.`;
    advance.textContent = stop === 4 ? 'Bana 4 klar · Gå till slottet' : `Bana ${stop} klar · Gå till bana ${stop+1}`;
  } else {
    status.textContent = 'Jessika har nått slottet!';
    advance.textContent = 'Framme vid målet';
  }
}

async function move() {
  if (advance.disabled) return;
  advance.disabled = true;
  const currentRun = ++run;
  const destination = stop+1;
  status.textContent = destination === 5 ? 'Jessika går till slottet.' : `Jessika går till bana ${destination}.`;
  for (const point of route[destination]) {
    if (!reducedMotion.matches) {
      const distance = Math.hypot(point[0]-position[0],(point[1]-position[1])*.56);
      walking = token.animate([
        {left:`${position[0]}%`,top:`${position[1]}%`},
        {left:`${point[0]}%`,top:`${point[1]}%`}
      ],{duration:distance*46,easing:'linear',fill:'forwards'});
      try { await walking.finished; } catch { return; }
      if (currentRun !== run) return;
      walking.cancel();
      walking = null;
    }
    place(point);
  }
  stop = destination;
  update();
  game?.complete();
}

advance.onclick = move;
reset.onclick = () => {
  run++;
  walking?.cancel();
  walking = null;
  stop = 0;
  place(route[0][0]);
  update();
};
if (game) {
  place(position);
  update();
  void document.querySelector('.map-art').decode().catch(() => {}).then(move);
}
