import {concepts,conceptPrompts,levelOneConceptIds,mixedConceptIds,writtenConceptIds,writtenConceptPrompts} from './content.js';
import {connectLevel,mixedQuestionOrder} from './game-level.js';

const game = connectLevel('level1');
const practiceIntro = document.querySelector('#practice-intro');
const coursePanel = document.querySelector('#course-panel');
const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
context.imageSmoothingEnabled = false;
const overlay = document.querySelector('#overlay');
const status = document.querySelector('#level-status');
const jump = document.querySelector('#jump');
const duck = document.querySelector('#duck');
const loadImage = src => Object.assign(new Image(),{src});
const hero = loadImage('jessika-kartfigur.png');
const limboHero = loadImage('jessika-limbo.png?v=2');
const artwork = loadImage('bana-1-bakgrund.png?v=2');
const figures = [
  {name:'Hägern',height:70},
  {name:'Bävern',height:55,image:loadImage('bana-1-baver.png'),crop:[283,255,815,825]},
  {name:'Räven',height:62,image:loadImage('bana-1-rav.png'),crop:[175,66,922,1087]}
];
const floor = 194;
const standingHeight = 64;
const limboHeight = 50;
const questionDistance = 28;
const obstaclePatterns = ['sb','ss','b','bss','bs','bb','s','sbb','sb','sss','bb','sb','bbs','ss','bsb'];
const mixedQuestions = !game || game.initial.assessmentVersion === 2;
const availableIds = mixedQuestions ? mixedConceptIds : levelOneConceptIds;
const questionOrder = game ? game.initial.conceptOrder.filter(id => availableIds.includes(id)) :
  mixedQuestionOrder(mixedConceptIds,writtenConceptIds);
const savedAnswers = game?.initial.concepts ?? {};
let draft = game?.initial.conceptDraft;
const course = buildCourse(questionOrder);
let scenery;
let phase = 'ready';
let questionIndex = 0;
let currentQuestion;
let crouching = false;
let x = 28;
let y = floor;
let speedY = 0;
let last = performance.now();

function buildCourse(order) {
  const obstacles = [];
  let position = 102;
  const questions = order.map((id,index) => {
    for (const kind of obstaclePatterns[index]) {
      if (kind === 's') {
        obstacles.push({kind,left:position,right:position+33,top:171});
        position += 138;
      } else {
        obstacles.push({kind,left:position,right:position+75,bottom:145});
        position += 158;
      }
    }
    const question = {id,x:position+25,figure:figures[index%figures.length],
      written:mixedQuestions && writtenConceptIds.includes(id)};
    position += 116;
    return question;
  });
  return {obstacles,questions,exit:position+12};
}

function extractScenery(sx,sy,width,height,exclude) {
  const sprite = document.createElement('canvas');
  sprite.width = width;
  sprite.height = height;
  const pixels = sprite.getContext('2d',{willReadFrequently:true});
  pixels.drawImage(artwork,sx,sy,width,height,0,0,width,height);
  if (exclude) pixels.clearRect(...exclude);
  const image = pixels.getImageData(0,0,width,height);
  const {data} = image;
  // The original illustration has a pale cream sky. Clear it from each crop.
  for (let i=0;i<data.length;i+=4) {
    const red = data[i], green = data[i+1], blue = data[i+2];
    if (red>=238 && green>=231 && blue>=196 && green-blue>=17) data[i+3] = 0;
  }
  pixels.putImageData(image,0,0);
  return sprite;
}

function drawScene(camera) {
  context.fillStyle = '#fdf5db';
  context.fillRect(0,0,canvas.width,canvas.height);
  if (!artwork.complete || !artwork.naturalWidth) return;
  scenery ??= {
    stone:extractScenery(177,701,172,97),
    tree:extractScenery(115,49,687,749,[0,648,238,101]),
    heron:extractScenery(1030,560,229,238),
    door:extractScenery(1398,560,252,238),
    reeds:extractScenery(6,638,140,160),
    grass:extractScenery(860,738,147,60)
  };
  const drawAt = (image,left,bottom,width,height) =>
    context.drawImage(image,Math.round(left-camera),Math.round(bottom-height),width,height);
  const tileWidth = 510;
  for (let left=Math.floor(camera/tileWidth)*tileWidth;left<camera+canvas.width;left+=tileWidth) {
    context.drawImage(artwork,0,798,1672,143,left-camera,floor,tileWidth,44);
  }
  for (let left=Math.floor(camera/152)*152;left<camera+canvas.width;left+=152) {
    drawAt(scenery.grass,left+12,floor,30,12);
    drawAt(scenery.reeds,left+99,floor,32,37);
  }
  for (const obstacle of course.obstacles) {
    if (obstacle.left<camera-88 || obstacle.left>camera+canvas.width+132) continue;
    if (obstacle.kind === 's') drawAt(scenery.stone,obstacle.left-4,floor,41,26);
    else drawAt(scenery.tree,obstacle.left-128,floor,210,228);
  }
  for (const question of course.questions) {
    if (question.x<camera-40 || question.x>camera+canvas.width+38) continue;
    const {image = scenery.heron,height,crop = [0,0,image.width,image.height]} = question.figure;
    if (image.complete === false || !image.width) continue;
    const width = Math.round(height*crop[2]/crop[3]);
    context.drawImage(image,...crop,Math.round(question.x-camera),floor-height,width,height);
  }
  if (course.exit>=camera && course.exit<camera+canvas.width+38) {
    drawAt(scenery.door,course.exit-36,floor,72,68);
  }
}

function draw() {
  const camera = Math.round(Math.max(0,Math.min(x-148,course.exit+96-canvas.width)));
  drawScene(camera);
  const inLimbo = crouching && y===floor;
  const pose = inLimbo ? limboHero : hero;
  if (pose.complete && pose.naturalWidth) {
    const height = inLimbo ? limboHeight : standingHeight;
    const width = inLimbo ? Math.round(height*pose.naturalWidth/pose.naturalHeight) : 46;
    const footAnchor = inLimbo ? .72 : .5;
    context.drawImage(pose,Math.round(x-camera-width*footAnchor),Math.round(y-height),width,height);
  }
}

function controls(enabled) {
  jump.disabled = !enabled;
  duck.disabled = !enabled;
}

function attempt() {
  practiceIntro.hidden = true;
  coursePanel.hidden = false;
  const checkpoint = course.questions.findLastIndex(question => Object.hasOwn(savedAnswers,question.id));
  questionIndex = checkpoint+1;
  x = checkpoint<0 ? 28 : course.questions[checkpoint].x-questionDistance;
  y = floor;
  speedY = 0;
  crouching = false;
  phase = 'walk';
  overlay.replaceChildren();
  controls(true);
  canvas.focus({preventScroll:true});
  const count = questionOrder.filter(id => Object.hasOwn(savedAnswers,id)).length;
  status.textContent = `${count} av ${questionOrder.length} frågor besvarade.`;
}

function hop() {
  if (phase==='walk' && y===floor && !crouching) speedY = -190;
}

function showQuestion(question) {
  phase = 'question';
  currentQuestion = question;
  crouching = false;
  controls(false);
  overlay.innerHTML = '<section class="level-question"><h2 id="current-question"></h2></section>';
  const pane = overlay.firstElementChild;
  pane.setAttribute('aria-label',`${question.figure.name}s fråga`);
  pane.querySelector('h2').textContent = question.written ? writtenConceptPrompts[question.id] : conceptPrompts[question.id];
  if (question.written) {
    status.textContent = 'Skriv ditt svar och klicka på Spara svar.';
    const form = document.createElement('form');
    form.className = 'level-written';
    form.innerHTML = '<label for="written-answer">Ditt svar</label><textarea id="written-answer" rows="4" required aria-describedby="current-question"></textarea><button type="submit" disabled>Spara svar</button>';
    pane.append(form);
    const field = form.querySelector('textarea');
    const submit = form.querySelector('button');
    field.value = draft?.id === question.id ? draft.text : '';
    submit.disabled = !field.value.trim();
    field.oninput = () => {
      submit.disabled = !field.value.trim();
      draft = {id:question.id,text:field.value};
      game?.update({conceptDraft:draft});
    };
    form.onsubmit = event => {
      event.preventDefault();
      const text = field.value.trim();
      if (text) answer(text);
    };
    field.focus({preventScroll:true});
    return;
  }
  status.textContent = 'Klicka på ett svar eller tryck 1–4.';
  const list = document.createElement('div');
  list.className = 'choices';
  pane.append(list);
  const order = game?.initial.optionOrders[question.id] ?? [0,1,2,3];
  const choices = concepts[question.id].slice(1);
  for (const [index, choice] of order.entries()) {
    const button = document.createElement('button');
    button.textContent = `${index+1}. ${choices[choice]}`;
    button.onclick = () => answer(index);
    list.append(button);
  }
  list.firstElementChild.focus({preventScroll:true});
}

function answer(response) {
  if (phase!=='question') return;
  const {id} = currentQuestion;
  savedAnswers[id] = game?.initial.optionOrders[id]?.[response] ?? response;
  draft = null;
  game?.update({concepts:savedAnswers,conceptDraft:draft});
  overlay.replaceChildren();
  controls(true);
  canvas.focus({preventScroll:true});
  phase = 'walk';
  status.textContent = 'Svar sparat. Jessika fortsätter.';
}

function crash() {
  phase = 'hit';
  crouching = false;
  controls(false);
  status.textContent = 'Jessika krockade. Dina svar är sparade.';
  overlay.innerHTML = '<button>Försök igen</button>';
  overlay.firstElementChild.onclick = attempt;
  overlay.firstElementChild.focus({preventScroll:true});
}

function walk(step) {
  x += 47*step;
  speedY += 170*step;
  y = Math.min(floor,y+speedY*step);
  if (y===floor) speedY = 0;
  const top = y-(crouching && y===floor ? limboHeight-2 : standingHeight-3);
  const collided = course.obstacles.some(obstacle => x+3>obstacle.left && x-5<obstacle.right &&
    (obstacle.kind === 's' ? y>obstacle.top : top<obstacle.bottom));
  if (collided) {
    crash();
    return;
  }
  const question = course.questions[questionIndex];
  if (question && x>=question.x-questionDistance) {
    questionIndex++;
    if (!Object.hasOwn(savedAnswers,question.id)) showQuestion(question);
  } else if (x>=course.exit) {
    phase = 'done';
    controls(false);
    status.textContent = 'Jessika är framme vid dörren.';
    game?.complete();
  }
}

function frame(now) {
  const step = Math.min((now-last)/1000,.04);
  last = now;
  if (phase==='walk') walk(step);
  draw();
  requestAnimationFrame(frame);
}

document.querySelector('#begin').onclick = attempt;
jump.onclick = hop;
duck.onpointerdown = event => {
  event.preventDefault();
  duck.setPointerCapture(event.pointerId);
  if (phase==='walk') crouching = true;
};
duck.onlostpointercapture = () => { crouching = false; };
window.addEventListener('keydown',event => {
  if (phase==='question' && !currentQuestion.written && /^[1-4]$/.test(event.key)) {
    event.preventDefault();
    answer(Number(event.key)-1);
  }
  if (phase!=='walk' || !['ArrowUp','ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  if (event.key==='ArrowDown') crouching = true;
  else if (!event.repeat) hop();
});
window.addEventListener('keyup',event => {
  if (event.key==='ArrowDown') crouching = false;
});
window.addEventListener('blur',() => { crouching = false; });
if (game) attempt();
requestAnimationFrame(frame);
