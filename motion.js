export function loop(step) {
  let frame;
  let running = true;
  let last = performance.now();
  function tick(now) {
    step(Math.min((now-last)/1000,.04));
    last = now;
    if (running) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => { running = false; cancelAnimationFrame(frame); };
}

export function graphics(canvas, src) {
  const c = canvas.getContext('2d');
  const image = new Image();
  image.src = src;
  c.imageSmoothingEnabled = false;
  function rect(color,x,y,w,h) {
    c.fillStyle = color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function hero(x,y,h,flap = false) {
    if (flap) {
      rect('#432d31',x-24,y-25,48,9);
      rect('#6954a7',x-22,y-24,44,5);
      rect('#e6d3ac',x-25,y-27,9,6);
      rect('#e6d3ac',x+16,y-27,9,6);
    }
    if (image.complete && image.naturalWidth) {
      const w = h * image.naturalWidth / image.naturalHeight;
      c.drawImage(image,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h));
    } else rect('#be7843',x-10,y-h,20,h);
  }
  return {rect,hero};
}

export function platform(canvas, sprite, handlers) {
  const {rect,hero} = graphics(canvas,sprite);
  const keys = new Set();
  const floor = 174;
  const stride = 230;
  const end = 16*stride+110;
  let x = 26, y = floor, velocity = 0, paused = false, complete = false;
  let banner = 0;
  const engine = {answer:null,resume(){paused = false;keys.clear();}};
  engine.control = (key,down) => {
    if (!down) { keys.delete(key); return; }
    if (paused || complete) return;
    if ((key === 'ArrowUp' || key === ' ') && y === floor && !keys.has('ArrowDown')) velocity = -310;
    keys.add(key);
  };
  const keydown = event => {
    const key = event.key;
    if (paused && /^[1-4]$/.test(key)) { event.preventDefault();engine.answer?.(Number(key)-1);return; }
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(key)) return;
    if (paused) return;
    event.preventDefault();
    if (!event.repeat || key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowDown') engine.control(key,true);
  };
  const keyup = event => engine.control(event.key,false);
  const blur = () => keys.clear();
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',keyup);
  window.addEventListener('blur',blur);
  function obstacle(index) {
    const rock = index%2 === 0;
    return {x:index*stride+92,y:rock?floor-24:floor-32,w:rock?22:47,h:rock?24:12,rock};
  }
  function draw() {
    const camera = Math.max(0,Math.min(end-425,x-137));
    rect('#fff1cd',0,0,480,215);
    rect('#4daed2',0,floor+21,480,20);
    rect('#714437',0,floor+4,480,19);
    rect('#8cca0c',0,floor,480,6);
    for (let i=Math.max(0,Math.floor(camera/stride)-1);i<16;i++) {
      const o=obstacle(i), left=o.x-camera;
      if (left>505) break;
      if (o.rock) {
        rect('#343341',left,o.y+5,o.w,o.h-5);
        rect('#8d8e9d',left+3,o.y,o.w-7,o.h-3);
        rect('#bec1c8',left+5,o.y+3,9,5);
      } else {
        rect('#443c35',left+o.w-7,75,8,56);
        rect('#667c2e',left+o.w-22,71,35,13);
        rect('#714437',left,o.y,o.w,o.h);
        rect('#8cc11b',left-6,o.y-3,13,7);
      }
      const npc=i*stride+185-camera;
      rect('#422b24',npc-5,floor-12,9,12);
      rect('#385a75',npc-10,floor-31,20,20);
      rect('#f8ebd1',npc-6,floor-35,12,16);
      rect('#ed8f31',npc-12,floor-32,8,4);
    }
    if (end-camera < 500) {
      rect('#646071',end-camera-8,floor-49,34,49);
      rect('#222745',end-camera,floor-40,18,40);
    }
    hero(x-camera,y,keys.has('ArrowDown') && y===floor?17:39);
    const count = 16 - handlers.remaining();
    const c=canvas.getContext('2d');
    c.fillStyle='#182038'; c.font='bold 14px monospace';c.fillText(`${count}/16`,425,21);
    if (banner>0) c.fillText('Försök igen',13,21);
  }
  const stop = loop(dt => {
    banner -= dt;
    if (!paused && !complete) {
      const previous = x;
      x = Math.max(20,Math.min(end+5,x+((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*126*dt));
      velocity += 650*dt;
      y += velocity*dt;
      if (y >= floor) { y = floor;velocity = 0; }
      const h=keys.has('ArrowDown')&&y===floor?17:39;
      const index=Math.min(15,Math.floor(x/stride));
      const o=obstacle(index);
      if (x+8>o.x && x-8<o.x+o.w && y>o.y && y-h<o.y+o.h) {
        x=26;y=floor;velocity=0;keys.clear();banner=1.2;
      } else {
        const npc=index*stride+168;
        if (previous<npc && x>=npc && handlers.ask(index)) { paused=true;keys.clear(); }
        if (x>=end && !handlers.remaining()) { complete=true;handlers.done(); }
      }
    }
    draw();
  });
  engine.stop = () => {
    stop();
    window.removeEventListener('keydown',keydown);
    window.removeEventListener('keyup',keyup);
    window.removeEventListener('blur',blur);
  };
  return engine;
}

export function clouds(canvas,sprite,onHeight) {
  const {rect,hero} = graphics(canvas,sprite);
  const laneX = lane => 80+lane*80;
  const gap = 48;
  let lanes, lane, visualLane, height, elapsed, falling;
  function extend() {
    const current=lanes.at(-1);
    const candidates=[current-1,current,current+1].filter(n => n>=0 && n<=4);
    lanes.push(candidates[Math.floor(Math.random()*candidates.length)]);
  }
  function restart() {
    lanes=[2];lane=2;visualLane=2;height=0;elapsed=0;falling=false;
    while (lanes.length<7) extend();
    onHeight(0);
  }
  function move(direction) {
    if (!falling) lane=Math.max(0,Math.min(4,lane+direction));
  }
  const keys=event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) move(event.key==='ArrowLeft'?-1:1);
  };
  window.addEventListener('keydown',keys);
  restart();
  const stop=loop(dt => {
    elapsed+=dt;
    const duration=Math.max(.31,.92-height*.018);
    let t=Math.min(1,elapsed/duration);
    if (!falling && t===1 && Math.abs(visualLane-lanes[height+1])<.24 && lane===lanes[height+1]) {
      height++;elapsed=0;t=0;extend();onHeight(height);
    } else if (!falling && t===1) {
      falling=true;elapsed=0;
    } else if (falling && elapsed>.65) {
      restart();t=0;
    }
    visualLane+=(lane-visualLane)*Math.min(1,dt*22);
    rect('#078ad6',0,0,480,260);
    rect('#192653',0,0,38,260);
    rect('#192653',442,0,38,260);
    const climb=falling?1:t;
    for (let i=Math.max(0,height-2);i<Math.min(lanes.length,height+6);i++) {
      const x=laneX(lanes[i]), y=214-(i-height-climb)*gap;
      rect('#172538',x-30,y-2,60,13);
      rect('#172538',x-22,y-7,42,19);
      rect('white',x-27,y,54,8);
      rect('white',x-19,y-5,36,13);
    }
    if (height<2 && !falling) {
      const base=238+(height+t)*gap;
      rect('#5b607d',125,base,230,30);
      for (let column=127;column<355;column+=22) rect('#8c92aa',column,base-6,13,9);
    }
    const arc=Math.sin(t*Math.PI)*23;
    hero(laneX(visualLane),falling?214+230*elapsed*elapsed:214-arc,39,!falling&&t<.22);
  });
  return {move,stop(){stop();window.removeEventListener('keydown',keys);}};
}
