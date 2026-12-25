export const cloudGoalHeight = 67;

export function connectLevel(phase) {
  if (window.parent === window) return null;
  const game = window.parent.connectGameLevel?.(window,phase);
  if (game) document.documentElement.classList.add('in-game');
  return game ?? null;
}

export function mixedQuestionOrder(questionIds, writtenIds, random = Math.random) {
  const writing = [...writtenIds];
  const choices = questionIds.filter(id => !writtenIds.includes(id));
  const take = items => items.splice(Math.floor(random()*items.length),1)[0];
  // One of each per pair allows a varied order with at most two of either type in a row.
  return Array.from({length:writing.length},() => {
    const text = take(writing);
    const choice = take(choices);
    return random()<.5 ? [text,choice] : [choice,text];
  }).flat();
}
