import * as content from './content.js';
import {cloudGoalHeight,mixedQuestionOrder} from './game-level.js';

const {concepts, mixedConceptIds, writtenConceptIds, levelOneConceptIds, history, stations, essays, hotmailTest} = content;
const KEY = hotmailTest ? `andliga-resan-sites-test-${hotmailTest.id}` : 'andliga-resan-v1';
const root = document.querySelector('#game');
const cover = 'den-andliga-resan-8bit.png';
const ending = 'den-andliga-resan-slutbild-tummar-upp.png';
const shuffled = values => {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
};
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[c]);
let state;
try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
if (state && 'email' in state) {
  delete state.email;
  save();
}
let clockTimer;

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function screen(html, caption = '') {
  root.innerHTML = (state?.phase && state.phase !== 'done'
    ? `<header class="timer"><span>${safe(caption)}</span><time id="clock" aria-label="Tid kvar"></time></header>` : '') + html;
  updateClock();
}

function active() {
  if (!state || state.phase === 'done') return false;
  if (Date.now() >= state.deadline) {
    finish();
    return false;
  }
  return true;
}

function updateClock() {
  const clock = document.querySelector('#clock');
  if (!clock || !state) return;
  const seconds = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
  clock.textContent = [Math.floor(seconds / 60),seconds % 60].map(n => String(n).padStart(2,'0')).join(':');
}

function start() {
  screen(`<div class="home"><img class="hero" src="${cover}" alt="Den andliga resan">
    <form class="panel" id="start"><h1>${hotmailTest ? 'Börja provtestet' : 'Börja provet'}</h1>
    ${hotmailTest ? `<p>Provtest. Du har ${hotmailTest.durationSeconds} sekunder och spelar som en fiktiv elev. Skriv bara påhittade svar.</p>` :
      '<p>Skriv ditt förnamn och efternamn. Du har 45 minuter när spelet börjar.</p>'}
    <label>Förnamn<input name="firstName" autocomplete="given-name" required maxlength="70"${hotmailTest ? ` value="${safe(hotmailTest.firstName)}" readonly` : ''}></label>
    <label>Efternamn<input name="lastName" autocomplete="family-name" required maxlength="70"${hotmailTest ? ` value="${safe(hotmailTest.lastName)}" readonly` : ''}></label>
    <button>Starta</button><p id="start-error" role="alert"></p></form></div>`);
  document.querySelector('#start').onsubmit = event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const firstName = fields.get('firstName').trim();
    const lastName = fields.get('lastName').trim();
    if (!firstName || !lastName) {
      document.querySelector('#start-error').textContent = 'Skriv både förnamn och efternamn.';
      return;
    }
    state = {
      firstName, lastName, id: crypto.randomUUID(), deadline: Date.now() + (hotmailTest?.durationSeconds ?? 45*60)*1000,
      phase:'map', next:1, assessmentVersion:2, concepts:{}, conceptDraft:null,
      conceptOrder:mixedQuestionOrder(mixedConceptIds,writtenConceptIds),
      optionOrders:concepts.map(() => shuffled([0,1,2,3])), slots:Array(8).fill(null),
      cardOrder:shuffled(history.map((_,i) => i)), station:0,
      stations:stations.map(() => ({cards:[],text:''})), essay:0, essays:essays.map(() => ''),
      record:null, balloonLanded:false
    };
    try { save(); } catch {
      state = null;
      document.querySelector('#start-error').textContent = 'Spelet behöver kunna spara i den här webbläsarprofilen.';
      return;
    }
    render();
  };
}

function go(phase) {
  if (!active()) return;
  state.phase = phase;
  save();
  render();
}

function nextLevel() {
  if (!active()) return;
  state.next++;
  go('map');
}

const levels = {
  map: {title:'Världskarta', file:'karta.html', keys:['next']},
  level1: {title:'Bana 1', file:'bana-1.html', keys:['assessmentVersion','concepts','conceptDraft','conceptOrder','optionOrders'],
    steps:['Jessika går själv. Tryck ↑ för att hoppa över stenar. Håll ned ↓ under grenarna.',
      `Svara på ${mixedConceptIds.length} frågor. Välj ett svar eller skriv med egna ord.`,
      'Om Jessika krockar fortsätter hon från frågan du senast svarade på.']},
  level2: {title:'Bana 2 · Tidslinjen', file:'bana-2.html', keys:['slots','cardOrder'],
    steps:['Lägg två kort vid varje tid. Klicka först på ett kort och sedan på en ruta.',
      'Vill du byta plats på två kort? Klicka på den ena rutan och sedan på den andra.',
      'Klicka på Klar när alla åtta kort ligger på tidslinjen.']},
  level3: {title:'Bana 3 · Kortparen', file:'bana-3.html', keys:['station','stations'],
    steps:['Välj de 2 korten som hör ihop. Det är endast 2 som gör det.',
      'Skriv hur de hör ihop!']},
  level4: {title:'Bana 4 · Skrivstugan', file:'bana-4.html', keys:['essay','essays'],
    steps:['Skriv ett svar på varje fråga. Använd skrivstödet om du vill.',
      'När du har bekräftat kan du inte gå tillbaka och ändra svaret.']},
  clouds: {title:'Slottet · Molnspelet', file:'molnspelet.html', keys:['deadline','record','balloonLanded'],
    steps:['Jessika hoppar själv. Tryck ← eller → för att flytta ett steg mot nästa moln.',
      'Missar du ett moln börjar klättringen om. Ditt rekord sparas.',
      `Landa i ballongen på höjd ${cloudGoalHeight} eller spela tills tiden tar slut.`]}
};

function showLevel() {
  const phase = state.phase;
  const level = levels[phase];
  const openLevel = () => {
    if (!active()) return;
    if (phase === 'clouds' && state.record === null) {
      state.record = 0;
      save();
    }
    screen(`<iframe class="game-level" title="${level.title}" src="${level.file}"></iframe>`,level.title);
  };
  if (!level.steps || (phase === 'clouds' && state.balloonLanded)) return openLevel();
  const steps = [...level.steps];
  if (phase === 'level1' && state.assessmentVersion !== 2) {
    steps[1] = `Svara på ${levelOneConceptIds.length} frågor. Klicka på ett svar eller tryck 1–4.`;
  }
  screen(`<section class="panel level-intro">
    <img src="jessika-v-tecken-8bit.png" alt="">
    <div><h1>${level.title}</h1>
    <ul>${steps.map(step => `<li>${safe(step)}</li>`).join('')}</ul>
    <button id="open-level">Starta banan</button></div></section>`,level.title);
  const button = root.querySelector('#open-level');
  button.onclick = openLevel;
  button.focus();
}

window.connectGameLevel = (source, phase) => {
  const frame = root.querySelector('.game-level');
  if (state?.phase !== phase || source !== frame?.contentWindow) return null;
  const current = () => state?.phase === phase && frame.isConnected;
  const keys = levels[phase].keys;
  const initial = structuredClone(Object.fromEntries(keys.map(key => [key,state[key]])));
  return {
    initial,
    update(values) {
      if (!current()) return;
      for (const key of keys) {
        if (Object.hasOwn(values,key)) state[key] = structuredClone(values[key]);
      }
      save();
    },
    complete() {
      if (!current()) return;
      if (phase === 'map') go(state.next === 5 ? 'clouds' : `level${state.next}`);
      else if (phase === 'clouds') {
        if (state.balloonLanded || Date.now() >= state.deadline) finish();
      } else nextLevel();
    }
  };
};

function finish() {
  if (!state || state.phase === 'done') return;
  state.phase = 'done';
  save();
  showEnd();
  void submitResult();
}

async function submitResult() {
  const attempt = state;
  if (!attempt || attempt.phase !== 'done' || attempt.sent) return;
  try {
    const response = await fetch('/api/resultat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(attempt)
    });
    if (!response.ok) return;
    if (state === attempt) {
      state = {phase:'done',sent:true};
      save();
    }
  } catch {
    // Keep an unsent local attempt available for retry on the next visit.
  }
}

function showEnd() {
  screen(`<div class="end-screen">
    <img class="end" src="${ending}" alt="Bra kämpat! Jessika ger två tummar upp.">
    <form class="panel end-unlock" id="unlock" aria-labelledby="unlock-title">
      <h1 id="unlock-title">Ny omgång</h1>
      <label>Upplåsningskod<input name="password" type="password" autocomplete="off" required></label>
      <button>Lås upp</button>
      <p id="unlock-error" role="alert"></p>
    </form>
  </div>`);
  const form = root.querySelector('#unlock');
  const button = form.querySelector('button');
  const error = form.querySelector('#unlock-error');
  form.onsubmit = async event => {
    event.preventDefault();
    if (button.disabled) return;
    const password = new FormData(form).get('password');
    button.disabled = true;
    error.textContent = '';
    try {
      const response = await fetch('/api/las-upp',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})
      });
      if (!response.ok) {
        error.textContent = response.status === 403 ? 'Fel kod.' : 'Upplåsningen kunde inte kontrolleras.';
        return;
      }
      await submitResult();
      if (!state?.sent) {
        error.textContent = 'Resultatet väntar fortfarande på att sparas.';
        return;
      }
      localStorage.removeItem(KEY);
      state = null;
      start();
    } catch {
      error.textContent = 'Upplåsningen kunde inte slutföras.';
    } finally {
      button.disabled = false;
    }
  };
}

function render() {
  if (!state) return start();
  if (state.phase === 'done') return showEnd();
  if (!active()) return;
  showLevel();
}

clockTimer = setInterval(() => { if (active()) updateClock(); },200);
window.addEventListener('pagehide',event => { if (!event.persisted) clearInterval(clockTimer); });
render();
void submitResult();
