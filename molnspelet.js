import {graphics,loop} from './motion.js';
import {cloudGoalHeight,connectLevel} from './game-level.js';

const game = connectLevel('clouds');
const canvas = document.querySelector('canvas');
const heightCounter = document.querySelector('#height');
const recordCounter = document.querySelector('#record');
const clock = document.querySelector('#clock');
const start = document.querySelector('#start');
const overlay = document.querySelector('#cloud-overlay');
const status = document.querySelector('#cloud-status');
const left = document.querySelector('#left');
const right = document.querySelector('#right');
const {rect,hero} = graphics(canvas,'jessika-kartfigur.png');
const context = canvas.getContext('2d');
const flapSheet = new Image();
flapSheet.src = 'molnspelet-jessika-flax.png';
const balloon = new Image();
balloon.src = 'molnspelet-ballong-67.png';

const sky = '#079adb';
const ink = '#121737';
const cloudGap = 48;
const footLine = 209;
const flapFrameSeconds = .14;
const testSeconds = 137;
const centerLane = 2;
const laneX = lane => 72+84*lane;
let cloudLanes, targetLane, playerX, altitude, elapsed, fallingFor;
let highest = 0;
let deadline = 0;
let balloonFlight = null;

export function nextCloudLane(lanes,random = Math.random) {
  const stepsToBalloon = cloudGoalHeight-lanes.length;
  if (stepsToBalloon<=0) return centerLane;
  const last = lanes.at(-1);
  const recent = lanes.slice(-6);
  const previousStep = last-lanes.at(-2);
  const earlierStep = lanes.at(-2)-lanes.at(-3);
  const choices = [last-1,last,last+1]
    .filter(lane => lane>=0 && lane<=4 && Math.abs(lane-centerLane)<=stepsToBalloon)
    .map(lane => {
      const step = lane-last;
      if (step===0) {
        const weight = previousStep===0 ? earlierStep===0 ? 0 : .015 : .12;
        return {lane,weight};
      }

      const inLine = step===previousStep && step===earlierStep;
      const tail = [...recent,lane];
      const repeats = [2,3].some(period => tail.length>=2*period &&
        tail.slice(-period).every((value,i)=>value===tail.at(i-2*period)));
      return {lane,weight:inLine || repeats ? .08 : 1};
    });

  let draw = random()*choices.reduce((sum,{weight})=>sum+weight,0);
  return choices.find(({weight}) => (draw-=weight)<0).lane;
}

function extendClouds() {
  if (cloudLanes.length<=cloudGoalHeight) cloudLanes.push(nextCloudLane(cloudLanes));
}

function restartClimb() {
  cloudLanes = [centerLane];
  while (cloudLanes.length<7) extendClouds();
  targetLane = centerLane;
  playerX = laneX(targetLane);
  altitude = 0;
  elapsed = 0;
  fallingFor = null;
  heightCounter.textContent = altitude;
}

function move(direction) {
  if (!deadline || fallingFor!==null || balloonFlight!==null) return;
  targetLane = Math.min(4,Math.max(0,targetLane+direction));
}

function cloud(x,y) {
  const white = '#fffcf0';
  const shade = '#c6e7fa';
  y = Math.round(y);

  rect(ink,x-8,y-2,16,24);
  rect(ink,x-12,y+1,24,21);
  rect(ink,x-15,y+4,30,18);
  rect(ink,x-25,y+4,10,16);
  rect(ink,x-29,y+7,17,13);
  rect(ink,x+17,y+6,10,14);
  rect(ink,x+13,y+9,17,11);
  rect(ink,x-32,y+10,64,7);

  rect(shade,x-27,y+13,54,5);
  rect(shade,x-21,y+17,42,3);
  rect(white,x-8,y,16,16);
  rect(white,x-11,y+3,22,13);
  rect(white,x-14,y+6,28,10);
  rect(white,x-25,y+6,9,10);
  rect(white,x-27,y+9,14,7);
  rect(white,x+18,y+8,8,8);
  rect(white,x+14,y+11,15,5);
  rect(white,x-30,y+12,60,3);
}

function drawCastle(scroll) {
  const top = 239+scroll;
  if (top>=canvas.height+6) return;
  rect(ink,121,top,238,38);
  rect('#777a8b',124,top+3,232,34);
  for (let x=124;x<355;x+=24) {
    rect(ink,x,top-8,15,12);
    rect('#b4b8c5',x+2,top-6,11,8);
    rect('#4a4b63',x+2,top+13,20,2);
    rect('#9fa6bc',x+12,top+18,10,8);
  }
}

function drawJessika(x,y,airTime) {
  const height = 38;
  if (!flapSheet.complete || !flapSheet.naturalWidth) {
    hero(x,y,height);
    return;
  }
  // Both crops share the same scale and register to the same point beneath her feet.
  const armsUp = Math.floor(airTime/flapFrameSeconds)%2===1;
  const frameX = armsUp ? 796 : 80;
  const frameWidth = 680;
  const frameHeight = 944;
  const width = Math.round(height*frameWidth/frameHeight);
  context.drawImage(flapSheet,frameX,36,frameWidth,frameHeight,
    Math.round(x-width/2),Math.round(y-height),width,height);
}

function drawBalloon(rim,occupied) {
  if (!balloon.complete || !balloon.naturalWidth) return;
  const sourceWidth = balloon.naturalWidth;
  const sourceHeight = balloon.naturalHeight;
  const width = 100;
  const height = Math.round(width*sourceHeight/sourceWidth);
  const center = laneX(centerLane);
  const x = center-width/2;
  const rimOffset = Math.round(height*.826);
  const top = Math.round(rim-rimOffset);
  if (occupied) {
    context.drawImage(balloon,x,top,width,height);
    return;
  }
  // Use the same envelope and basket before and after the landing.
  const envelope = Math.round(sourceHeight*.58);
  const basket = Math.round(sourceHeight*.855);
  const ropeTop = Math.round(height*.58);
  const basketTop = Math.round(height*.855);
  context.drawImage(balloon,0,0,sourceWidth,envelope,x,top,width,ropeTop);
  for (let y=ropeTop-1;y<rimOffset;y+=2) {
    const spread = 16+Math.round(11*(y-ropeTop)/(rimOffset-ropeTop));
    for (const sign of [-1,1]) {
      rect(ink,center+sign*spread-2,top+y,5,2);
      rect('#f6c575',center+sign*spread,top+y,2,2);
    }
  }
  rect(ink,center-30,top+rimOffset-1,60,6);
  rect('#df8527',center-28,top+rimOffset+1,56,3);
  context.drawImage(balloon,0,basket,sourceWidth,sourceHeight-basket,x,top+basketTop,width,height-basketTop);
}

function draw(progress) {
  rect('#101243',0,0,480,270);
  rect(sky,36,0,408,270);
  for (const [x,y] of [[15,29],[26,100],[12,196],[461,22],[471,119],[458,229]]) {
    rect('#fff4d3',x-3,y,7,1);
    rect('#fff4d3',x,y-3,1,7);
  }
  const scroll = (altitude+progress)*cloudGap;
  drawCastle(scroll);
  for (let lane=0;lane<5;lane++) rect('#eaf6ff',laneX(lane)-1,261,2,4);
  for (let i=Math.max(0,altitude-2);i<Math.min(cloudLanes.length,altitude+6);i++) {
    if (i<cloudGoalHeight) cloud(laneX(cloudLanes[i]),footLine-i*cloudGap+scroll);
  }
  if (balloonFlight!==null) {
    drawBalloon(footLine-Math.max(0,balloonFlight-.35)*163,true);
    return;
  }
  if (cloudLanes.length>cloudGoalHeight) {
    drawBalloon(footLine-cloudGoalHeight*cloudGap+scroll,false);
  }
  const foot = fallingFor===null ? footLine-Math.sin(Math.PI*progress)*30 : footLine+265*fallingFor**2;
  drawJessika(playerX,foot,fallingFor===null ? elapsed : elapsed+fallingFor);
}

function begin() {
  highest = game?.initial.record ?? 0;
  recordCounter.textContent = highest;
  restartClimb();
  balloonFlight = null;
  deadline = game?.initial.deadline ?? Date.now()+testSeconds*1000;
  overlay.hidden = true;
  left.disabled = right.disabled = false;
  canvas.setAttribute('tabindex','-1');
  canvas.focus({preventScroll:true});
  if (game?.initial.balloonLanded) enterBalloon();
}

function enterBalloon() {
  altitude = cloudGoalHeight;
  heightCounter.textContent = altitude;
  balloonFlight = 0;
  left.disabled = right.disabled = true;
}

function finishClimb(message) {
  deadline = 0;
  left.disabled = right.disabled = true;
  if (game) {
    game.complete();
    return;
  }
  status.textContent = message;
  start.textContent = 'Spela igen';
  overlay.hidden = false;
  start.focus({preventScroll:true});
}

start.onclick = begin;
left.onclick = () => move(-1);
right.onclick = () => move(1);
window.addEventListener('keydown',event => {
  if (!deadline || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  if (!event.repeat) move(event.key==='ArrowLeft'?-1:1);
});
restartClimb();
draw(0);
if (game) begin();

loop(dt => {
  if (!deadline) return;
  const remaining = Math.max(0,Math.ceil((deadline-Date.now())/1000));
  clock.textContent = [Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
  if (!remaining) {
    finishClimb(`Tiden är slut. Ditt rekord är ${highest}.`);
    return;
  }
  if (balloonFlight!==null) {
    balloonFlight += dt;
    draw(0);
    if (balloonFlight>=1.85) finishClimb(`Du landade i ballongen på höjd ${cloudGoalHeight}!`);
    return;
  }
  if (fallingFor!==null) {
    fallingFor += dt;
    if (fallingFor>=.58) restartClimb();
    draw(fallingFor===null?0:1);
    return;
  }
  const distance = laneX(targetLane)-playerX;
  playerX += Math.sign(distance)*Math.min(Math.abs(distance),dt*740);
  const duration = Math.max(.46,1.3-altitude*.011);
  elapsed += dt;
  if (elapsed>=duration) {
    const targetX = laneX(cloudLanes[altitude+1]);
    if (Math.abs(playerX-targetX)<=28) {
      altitude++;
      elapsed = 0;
      extendClouds();
      heightCounter.textContent = altitude;
      const reachedBalloon = altitude===cloudGoalHeight;
      if (altitude>highest || reachedBalloon) {
        highest = Math.max(highest,altitude);
        recordCounter.textContent = highest;
        game?.update({record:highest,balloonLanded:reachedBalloon});
      }
      if (reachedBalloon) enterBalloon();
    } else fallingFor = 0;
  }
  draw(fallingFor===null?elapsed/duration:1);
});
