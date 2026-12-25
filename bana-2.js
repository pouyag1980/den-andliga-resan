import {dates,history} from './content.js';
import {connectLevel} from './game-level.js';

const game = connectLevel('level2');
const grid = document.querySelector('#timeline-grid');
const bank = document.querySelector('#bank');
const ready = document.querySelector('#ready');
const restart = document.querySelector('#restart');
const status = document.querySelector('#status');
const confirmation = document.querySelector('#confirmation');
const jessika = document.querySelector('.timeline-jessika');
const held = document.querySelector('.timeline-held');
const board = jessika.parentElement;
const mapWidth = board.closest('.timeline-test');
const mapMillisecondsPerPercent = 46;
const slots = game?.initial.slots ?? Array(8).fill(null);
const cardOrder = game?.initial.cardOrder ?? [3,4,1,6,5,0,7,2];
let selection = null;
let finished = false;
let trip = null;

function makeButton(className, action) {
  const button = document.createElement('button');
  button.className = className;
  button.type = 'button';
  button.onclick = action;
  return button;
}

const slotButtons = slots.map((_,index) => makeButton('slot', () => chooseSlot(index)));
const dateLabels = dates.map(date => {
  const label = document.createElement('span');
  label.className = 'date';
  label.textContent = date;
  return label;
});
grid.append(...slotButtons.slice(0,4),...dateLabels,...slotButtons.slice(4));
const cards = cardOrder.map(id => {
  const button = makeButton('card', () => {
    if (trip || finished) return;
    selection = selection?.card === id ? null : {card:id};
    render();
  });
  button.textContent = history[id][0];
  return {id,button};
});
bank.append(...cards.map(({button})=>button));

function mark(button,selected) {
  button.classList.toggle('selected',selected);
  button.setAttribute('aria-pressed',String(selected));
}

function render() {
  const count = slots.filter(id=>id!==null).length;
  for (const {id,button} of cards) {
    button.hidden = slots.includes(id) || trip?.pickedUp && trip.card===id;
    button.disabled = finished;
    mark(button,selection?.card===id);
  }
  slotButtons.forEach((button,index) => {
    const id = slots[index];
    const text = id===null || trip?.pickedUp && trip.source===button ? '' : history[id][0];
    button.textContent = text;
    button.disabled = finished;
    button.setAttribute('aria-label',`${dates[index%4]}, ${index<4 ? 'övre' : 'nedre'} rutan: ${text || 'tom'}`);
    mark(button,selection?.slot===index);
  });
  held.hidden = !trip?.pickedUp;
  ready.disabled = finished || Boolean(trip) || count!==slots.length;
  status.textContent = finished ? 'Bana 2 klar.' : `${count} av ${slots.length} kort placerade`;
}

async function walkTo(targetButton, currentTrip) {
  const start = jessika.getBoundingClientRect();
  const target = targetButton.getBoundingClientRect();
  const area = board.getBoundingClientRect();
  const fromX = start.left+start.width/2;
  const fromY = start.bottom;
  const toX = target.left-8;
  const toY = target.bottom;
  const x = value => `${100*(value-area.left-board.clientLeft)/board.clientWidth}%`;
  const y = value => `${100*(value-area.top-board.clientTop)/board.clientHeight}%`;
  const distancePercent = 100*Math.hypot(toX-fromX,toY-fromY)/mapWidth.clientWidth;
  const movement = jessika.animate([
    {left:x(fromX),top:y(fromY)},
    {left:x(toX),top:y(toY)}
  ],{duration:distancePercent*mapMillisecondsPerPercent,easing:'linear',fill:'forwards'});
  currentTrip.movement = movement;
  try { await movement.finished; } catch { return false; }
  if (trip!==currentTrip) return false;
  jessika.style.left = x(toX);
  jessika.style.top = y(toY);
  movement.cancel();
  return true;
}

async function carryCard(card, source, destination, placeCard) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const currentTrip = {card,source,pickedUp:false,movement:null};
    trip = currentTrip;
    render();
    if (!await walkTo(source,currentTrip)) return;
    const {width,height} = source.getBoundingClientRect();
    held.style.width = `${width}px`;
    held.style.height = `${height}px`;
    held.textContent = history[card][0];
    currentTrip.pickedUp = true;
    render();
    if (!await walkTo(destination,currentTrip)) return;
    trip = null;
  }
  placeCard();
  game?.update({slots});
  selection = null;
  render();
}

function chooseSlot(index) {
  if (finished || trip) return;
  if (selection?.card !== undefined && slots[index]===null) {
    const id = selection.card;
    const {button} = cards.find(card => card.id===id);
    void carryCard(id, button, slotButtons[index], () => { slots[index] = id; });
    return;
  } else if (selection?.slot !== undefined && selection.slot!==index) {
    const source = selection.slot;
    void carryCard(slots[source], slotButtons[source], slotButtons[index], () => {
      [slots[index],slots[source]] = [slots[source],slots[index]];
    });
    return;
  } else if (slots[index]!==null) {
    selection = selection?.slot===index ? null : {slot:index};
  }
  render();
}

ready.onclick = () => {
  confirmation.returnValue = '';
  confirmation.showModal();
};
confirmation.onclose = () => {
  if (confirmation.returnValue!=='go') return;
  if (game) return game.complete();
  selection = null;
  finished = true;
  render();
  restart.focus();
};
restart.onclick = () => {
  trip?.movement?.cancel();
  trip = null;
  jessika.style.removeProperty('left');
  jessika.style.removeProperty('top');
  slots.fill(null);
  selection = null;
  finished = false;
  render();
};
render();
