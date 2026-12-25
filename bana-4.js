import {essays} from './content.js';
import {connectLevel} from './game-level.js';

const game = connectLevel('level4');
const number = document.querySelector('#question-number');
const question = document.querySelector('#question');
const answer = document.querySelector('#answer');
const next = document.querySelector('#continue');
const restart = document.querySelector('#restart');
const finished = document.querySelector('#finished');
const dialog = document.querySelector('#confirmation');
const confirmTitle = document.querySelector('#confirm-title');
const drafts = game?.initial.essays ?? essays.map(()=>'');
const questionCount = drafts.length;
let current = game?.initial.essay ?? 0;

function resizeAnswer() {
  if (CSS.supports('field-sizing','content')) return;
  answer.style.height = 'auto';
  answer.style.height = `${answer.scrollHeight+answer.offsetHeight-answer.clientHeight}px`;
}

function showQuestion() {
  number.textContent = `Fråga ${current+1} av ${questionCount}`;
  question.textContent = essays[current];
  answer.value = drafts[current];
  answer.readOnly = false;
  next.hidden = false;
  next.textContent = current+1===questionCount ? 'Klar' : 'Nästa';
  finished.hidden = true;
  resizeAnswer();
}

answer.oninput = () => {
  drafts[current] = answer.value;
  game?.update({essays:drafts});
  resizeAnswer();
};
next.onclick = () => {
  confirmTitle.textContent = current+1===questionCount
    ? 'Är du säker på att du vill avsluta banan?'
    : 'Är du säker på att du vill gå vidare?';
  dialog.returnValue = '';
  dialog.showModal();
};
dialog.onclose = () => {
  if (dialog.returnValue!=='go') {
    answer.focus();
    return;
  }
  drafts[current] = answer.value;
  game?.update({essays:drafts});
  if (current+1<questionCount) {
    current++;
    game?.update({essay:current});
    showQuestion();
    question.focus();
    return;
  }
  if (game) return game.complete();
  answer.readOnly = true;
  next.hidden = true;
  finished.hidden = false;
  restart.focus();
};
restart.onclick = () => {
  drafts.fill('');
  current = 0;
  showQuestion();
  question.focus();
};
showQuestion();
