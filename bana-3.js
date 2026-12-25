import {stations} from './content.js';
import {connectLevel} from './game-level.js';

const game = connectLevel('level3');
const page = document.querySelector('.station-test');
const number = document.querySelector('#station-counter');
const heading = document.querySelector('#station-question');
const bank = document.querySelector('#station-cards');
const pair = [...document.querySelectorAll('#station-pair .slot')];
const answer = document.querySelector('#station-answer');
const ready = document.querySelector('#ready');
const status = document.querySelector('#station-status');
const board = document.querySelector('.station-board');
const connection = document.querySelector('.station-connection');
const scenery = document.querySelector('.station-scenery');
const runner = document.querySelector('.station-runner');
const dock = document.querySelector('.station-dock');
const held = document.querySelector('.station-held');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mapMillisecondsPerPercent = 46;
let responses;
let position;
let finished;
let activity = null;

function resetRunner() {
  runner.style.removeProperty('left');
  runner.style.removeProperty('top');
  held.hidden = true;
}

function reset() {
  activity?.animation?.cancel();
  activity?.pan?.forEach(animation => animation.cancel());
  activity = null;
  board.inert = false;
  board.classList.remove('during-walk');
  dock.style.removeProperty('top');
  dock.style.removeProperty('transform');
  connection.hidden = true;
  scenery.style.removeProperty('transform');
  resetRunner();
  responses = game?.initial.stations ?? stations.map(() => ({cards:[],text:''}));
  position = game?.initial.station ?? 0;
  finished = false;
  status.hidden = true;
  showStation();
}

function showStation() {
  const station = stations[position];
  const response = responses[position];
  page.dataset.station = position+1;
  number.textContent = `Station ${position+1}/${stations.length}`;
  heading.textContent = station.question;
  bank.replaceChildren(...station.cards.map((text,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.textContent = text;
    button.onclick = () => void selectCard(button,index);
    return button;
  }));
  answer.value = response.text;
  displayChoice();
}

function displayChoice() {
  const response = responses[position];
  for (const [index,button] of [...bank.children].entries()) {
    const selected = response.cards.includes(index) || activity?.card===index;
    button.classList.toggle('selected',selected);
    button.classList.toggle('in-hand',activity?.card===index && !held.hidden);
    button.setAttribute('aria-pressed',String(selected));
    button.disabled = finished;
  }
  pair.forEach((slot,index) => {
    slot.textContent = stations[position].cards[response.cards[index]] ?? '';
  });
  answer.readOnly = finished;
  ready.disabled = finished || Boolean(activity) || response.cards.length!==2 || !response.text.trim();
}

function runnerPoint() {
  const {left,width,bottom} = runner.getBoundingClientRect();
  return [left+width/2,bottom];
}

function runnerPosition([x,y]) {
  const rect = page.getBoundingClientRect();
  return {
    left: `${100*(x-rect.left-page.clientLeft)/page.clientWidth}%`,
    top: `${100*(y-rect.top-page.clientTop)/page.clientHeight}%`
  };
}

async function walk(active,points) {
  const lengths = points.map(([x,y],i) =>
    i ? Math.hypot(x-points[i-1][0],y-points[i-1][1]) : 0);
  const length = lengths.reduce((sum,segment) => sum+segment,0);
  const finalPosition = runnerPosition(points.at(-1));
  if (length && !reducedMotion.matches) {
    let distance = 0;
    const frames = points.map((point,i) => {
      distance += lengths[i];
      return {...runnerPosition(point),offset:distance/length};
    });
    const animation = runner.animate(frames,{
      duration: length*100/page.clientWidth*mapMillisecondsPerPercent,
      easing:'linear',fill:'forwards'
    });
    active.animation = animation;
    try { await animation.finished; } catch { return false; }
    if (activity!==active) return false;
    Object.assign(runner.style,finalPosition);
    animation.cancel();
  } else Object.assign(runner.style,finalPosition);
  return activity===active;
}

function beside(element) {
  const {left,bottom} = element.getBoundingClientRect();
  return [left-5,bottom];
}

async function selectCard(button,index) {
  if (finished || activity) return;
  const response = responses[position];
  if (response.cards.includes(index)) {
    response.cards = response.cards.filter(card => card!==index);
    game?.update({stations:responses});
    displayChoice();
    return;
  }
  const next = [...response.cards,index].slice(-2);
  const active = {card:index,animation:null};
  activity = active;
  displayChoice();
  if (!await walk(active,[runnerPoint(),beside(button)])) return;
  const {width,height} = button.getBoundingClientRect();
  held.style.width = `${width}px`;
  held.style.height = `${height}px`;
  held.textContent = stations[position].cards[index];
  held.hidden = false;
  displayChoice();
  if (!await walk(active,[runnerPoint(),beside(pair[next.indexOf(index)])])) return;
  held.hidden = true;
  response.cards = next;
  game?.update({stations:responses});
  activity = null;
  displayChoice();
}

async function walkToNextStation() {
  const active = {pan:[]};
  activity = active;
  const rect = page.getBoundingClientRect();
  const [runnerX,runnerY] = runnerPoint();
  const startX = runnerX-rect.left-page.clientLeft;
  const ground = runnerY-rect.top-page.clientTop;
  const width = page.clientWidth;
  const arrivalX = Math.min(75,width*.08);
  const distance = Math.min(width*.48,width+arrivalX-startX);
  const endOffset = startX+distance-arrivalX;
  const framePoints = [
    {offset:0,x:startX},
    {offset:.18,x:startX+width*.025},
    {offset:.68,x:startX*.48+arrivalX*.52},
    {offset:1,x:arrivalX}
  ].map(({offset,x}) => ({offset,x,camera:Math.max(0,startX+distance*offset-x)}));
  Object.assign(connection.style,{
    left: `${startX-22}px`,
    top: `${ground-4}px`,
    width: `${distance+46}px`
  });
  board.classList.add('during-walk');
  board.inert = true;
  if (!reducedMotion.matches) {
    connection.hidden = false;
    const timing = {duration:distance*100/width*mapMillisecondsPerPercent,easing:'linear',fill:'forwards'};
    const panFrames = framePoints.map(({offset,camera}) => ({offset,transform:`translateX(${-camera}px)`}));
    active.pan = [
      scenery.animate(panFrames,timing),
      connection.animate(panFrames,timing),
      dock.animate(panFrames,timing),
      runner.animate(framePoints.map(({offset,x}) => ({offset,left:`${x}px`,top:`${ground}px`})),timing)
    ];
    try { await Promise.all(active.pan.map(animation => animation.finished)); } catch { return; }
    if (activity!==active) return;
  }
  scenery.style.transform = `translateX(${-endOffset}px)`;
  runner.style.left = `${arrivalX}px`;
  runner.style.top = `${ground}px`;
  dock.style.top = `${ground}px`;
  active.pan.forEach(animation => animation.cancel());
  activity = null;
  position++;
  game?.update({station:position});
  showStation();
  connection.hidden = true;
  board.inert = false;
  board.classList.remove('during-walk');
  heading.focus();
}

answer.oninput = () => {
  responses[position].text = answer.value;
  game?.update({stations:responses});
  displayChoice();
};
ready.onclick = () => {
  if (ready.disabled) return;
  if (position+1<stations.length) {
    void walkToNextStation();
  } else {
    if (game) return game.complete();
    finished = true;
    displayChoice();
    status.hidden = false;
    status.textContent = 'Bana 3 klar.';
    document.querySelector('#restart').focus();
  }
};
document.querySelector('#restart').onclick = reset;
reset();
