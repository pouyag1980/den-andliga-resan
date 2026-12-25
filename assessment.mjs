import {concepts,conceptPrompts,levelOneConceptIds,mixedConceptIds,writtenConceptIds,
  writtenConceptPrompts,dates,history,stations,essays} from './questions.js';

const teacher=process.env.GAME_RESULTS_RECIPIENT ?? null;
const options=concepts.map(([term,...choices],i) => {
  const offset=(i*3+1)%choices.length;
  return [term,...choices.slice(offset),...choices.slice(0,offset)];
});
const activeConceptIds = new Set(levelOneConceptIds);
export const publicContent={
  concepts:options.map((entry,id) => activeConceptIds.has(id) ? entry : null),
  conceptPrompts:conceptPrompts.map((prompt,id) => activeConceptIds.has(id) ? prompt : null),
  levelOneConceptIds,mixedConceptIds,writtenConceptIds,writtenConceptPrompts,dates,history:history.map(([card])=>[card]),
  stations:stations.map(({question,cards})=>({question,cards})),essays
};


export function result(data,hotmailTest = null) {
  const validName=(value,max) => typeof value==='string' && value.trim().length>0 &&
    value.length<=max && !/[\r\n]/.test(value);
  const name=validName(data?.firstName,70) && validName(data?.lastName,70)
    ? `${data.firstName.trim()} ${data.lastName.trim()}`
    : validName(data?.name,140) ? data.name.trim() : null;
  if (!data || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(data.id ?? '') ||
      !name) {
    throw Object.assign(new Error('Ogiltiga elevuppgifter'),{status:400});
  }
  if (hotmailTest && (data.firstName!==hotmailTest.firstName || data.lastName!==hotmailTest.lastName)) {
    throw Object.assign(new Error('Mejltestet tar bara emot det förvalda fiktiva namnet.'),{status:400});
  }
  const entries=[];
  const isMixed = data.assessmentVersion === 2;
  for (const id of isMixed ? mixedConceptIds : levelOneConceptIds) {
    const answer = data.concepts?.[id];
    if (isMixed && writtenConceptIds.includes(id)) {
      const draft = data.conceptDraft?.id === id ? data.conceptDraft.text : null;
      entries.push([writtenConceptPrompts[id],answer ?? draft]);
    } else {
      const [,correct]=concepts[id];
      entries.push([conceptPrompts[id],Number.isInteger(answer) && answer>=0 && answer<4 ? options[id][answer+1] : null,correct]);
    }
  }
  history.forEach(([card,date],i) => {
    const position=Array.isArray(data.slots)?data.slots.indexOf(i):-1;
    entries.push([`Vid vilken tid hör kortet ”${card}” hemma?`,position>=0?dates[position%4]:null,dates[date]]);
  });
  stations.forEach((station,i) => {
    const response=data.stations?.[i];
    const chosen=Array.isArray(response?.cards)?response.cards.slice(0,2).map(index => station.cards[index]).filter(Boolean):[];
    entries.push([station.question,chosen.join(' + '),station.correct.map(index => station.cards[index]).join(' + ')]);
    entries.push([`Hur hör korten ihop? (Station ${i+1})`,response?.text]);
  });
  const writingQuestions = isMixed ? essays : essays.slice(0,2);
  writingQuestions.forEach((question,i) => entries.push([question,data.essays?.[i]]));
  const header=`Elev: ${name}\n\n`;
  const record=Number.isSafeInteger(data.record)&&data.record>=0?`Molnrekord: ${data.record}`:'Molnspelet ej spelat';
  const text=header+entries.map(([question,answer,key]) => [
    question,
    `Elevens svar: ${typeof answer==='string' && answer.trim() ? answer : 'Ej besvarad'}`,
    ...(key ? [`Facit: ${key}`] : [])
  ].join('\n')).join('\n\n')+`\n\n${record}\n`;
  return {
    id:data.id, mode:'testutskick',
    teacher:{to:teacher,subject:`Elevsvar i Den ”andliga” resan – ${name}`,text}
  };
}

