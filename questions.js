// Content follows pages 5–12 of the study booklet.
export const concepts = [
  ['Ritual','En religiös handling','En religiös berättelse','En regel för hur man bör leva','En religiös symbol'],
  ['Rituell dimension','Det människor gör i sin religion','Det människor känner inför sin religion','Det en religion lär om livet','Saker och platser som hör till religionen'],
  ['Känslodimension','Känslor inför religionen','Gemenskap i en religiös grupp','Religiösa ceremonier','Regler inom religionen'],
  ['Berättelsedimension','Religionens myter och berättelser','Religionens regler och lagar','Religionens högtider och ceremonier','Religionens föremål och platser'],
  ['Lärodimension','Vad en religion lär om livet och världen','Hur en religiös ceremoni går till','Vad gruppen gör tillsammans','Platser där man får lära sig om religion.'],
  ['Moral- och lagdimension','Regler för hur människor bör leva','Föreställningar om hur världen skapades','Känslor religionen väcker','Berättelser om viktiga personer'],
  ['Social dimension','Gemenskap i en religiös grupp','Känslor inför en religiös lära','Regler för religion på sociala medier','Regler för hur en ceremoni går till'],
  ['Materiell dimension','Religionens föremål, symboler och byggnader','Religionens högtider och ceremonier','Religionens myter och berättelser','Religionens gemenskap och grupper'],
  ['Religiöst samfund','En religiös församling eller förening','En religiös ceremoni','En lära om livet efter döden','En samling religiösa berättelser'],
  ['Mångreligiositet','Flera religioner finns i samma samhälle','Religion får mindre plats i samhället','En person väljer sin egen tro','En kyrka byter religiös inriktning'],
  ['Reformationen','Sverige gick från katolsk till protestantisk kristendom','Svenska kyrkan skiljs från staten','Sverige inför en ny lag om religionsfrihet','Klostren får ansvar för skolor och sjukvård'],
  ['Protestantisk / evangelisk-luthersk','Den kristna inriktning som växte fram ur reformationen','Den katolska kyrkans inriktning under påven','Rätten att själv välja religion','En rörelse för att kyrkan ska styra staten'],
  ['Sekularisering','Religion får mindre plats i samhället','Flera religioner finns i samma samhälle','Fler deltar i religiösa ceremonier','En statskyrka byter inriktning'],
  ['Religionsfrihet','Rätten att välja om och vilken religion man vill tillhöra','Att fler religioner finns i samhället','Att religion får mindre plats i samhället','Att en kyrka blir fristående från staten'],
  ['Individualism','Individens egna val sätts i centrum','Gruppens gemenskap sätts i centrum','Lydnad mot Ledarens individ sätts i centrum','Religiösa traditioner sätts i centrum'],
  ['Gyllene regeln','Behandla andra som du själv vill bli behandlad','Behandla andra som de behandlar dig','Följ alltid gruppens traditioner','Gör det som hjälper dig själv först']
];

const customPrompts = {
  Ritual: 'Vad är en ritual?',
  'Religiöst samfund': 'Vad är ett religiöst samfund?',
  Reformationen: 'Vad hände vid reformationen i Sverige?',
  'Protestantisk / evangelisk-luthersk': 'Vad betyder protestantisk eller evangelisk-luthersk i häftet?',
  'Gyllene regeln': 'Vad betyder den gyllene regeln?'
};
export const conceptPrompts = concepts.map(([term]) =>
  customPrompts[term] ?? `Vad betyder ${term.toLocaleLowerCase('sv-SE')}?`);

// Keep existing question IDs stable for attempts saved before the question was removed.
export const levelOneConceptIds = concepts
  .map(([term], id) => term === 'Protestantisk / evangelisk-luthersk' ? null : id)
  .filter(id => id !== null);
export const writtenConceptIds = [1,2,3,4,5,6,7];
export const mixedConceptIds = levelOneConceptIds.filter(id => concepts[id][0] !== 'Gyllene regeln');
export const writtenConceptPrompts = Object.fromEntries(writtenConceptIds.map(id =>
  [id,`${conceptPrompts[id]} Ge minst ett exempel!`]));

export const dates = ['Medeltiden','1500-talet','1951','2000'];
export const history = [
  ['Munkar bygger kloster',0],['Klostren sprider kunskap',0],
  ['Sverige bryter med den katolska kyrkan',1],['Sverige får en protestantisk statskyrka',1],
  ['Ny lag om religionsfrihet',2],['Frivilligt att vara religiös',2],
  ['Svenska kyrkan och staten skiljs åt',3],['Svenska kyrkan upphör att vara statskyrka',3]
];

export const stations = [
  {
    question:'Vad behövdes för att fler skulle kunna läsa Bibeln själva?',
    cards:['Bibeln på latin','Fler lär sig läsa på svenska','Gudstjänster','Bibeln på svenska','Prästen läser högt'],
    correct:[1,3]
  },
  {
    question:'Hur märker man att Sverige är mer sekulariserat idag men ändå behåller kristna traditioner?',
    cards:['Fler religioner finns i Sverige','Många firar fortfarande jul','Fler går på gudstjänst','Färre går på gudstjänst','Fler barn döps'],
    correct:[1,3]
  }
];

export const essays = [
  'På vilka sätt har kristendomen påverkat det svenska samhället förr och i dag? Ge exempel från historia, traditioner och värderingar.',
  'Varför kan två personer som tillhör samma religion ändå leva på väldigt olika sätt?',
  'Vad innebär den gyllene regeln? Ge ett exempel på hur du kan använda den i vardagen. Förklara varför exemplet passar.'
];
