import {createServer} from 'node:http';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {publicContent,result} from './assessment.mjs';

const port=Number(process.env.PORT ?? 4173);
const password=process.env.GAME_UNLOCK_PASSWORD;
const outbox=process.env.GAME_OUTBOX ?? join(tmpdir(),'den-andliga-resan-testutskick');
const hotmailTest = process.env.GAME_HOTMAIL_TEST === '1' ? {
  firstName:'Fiktiv', lastName:'Testeleven', durationSeconds:90, id:randomUUID()
} : null;
const assets=new Map([
  ...['index.html','karta.html','bana-1.html','bana-2.html','bana-3.html','bana-4.html','molnspelet.html'].map(file => [file,'text/html; charset=utf-8']),
  ...['game.css','karta.css','bana-1.css','bana-2.css','bana-3.css','bana-4.css','molnspelet.css'].map(file => [file,'text/css; charset=utf-8']),
  ...['game.js','game-level.js','motion.js','karta.js','bana-1.js','bana-2.js','bana-3.js','bana-4.js','molnspelet.js'].map(file => [file,'text/javascript; charset=utf-8']),
    ['bana-1-bakgrund.png', {type:'image/webp', file:'bana-1-bakgrund.webp'}],
    ['bana-1-baver.png', {type:'image/webp', file:'bana-1-baver.webp'}],
    ['bana-1-rav.png', {type:'image/webp', file:'bana-1-rav.webp'}],
    ['bana-4-skrivstuga.png', {type:'image/webp', file:'bana-4-skrivstuga.webp'}],
    ['den-andliga-resan-8bit.png', {type:'image/webp', file:'den-andliga-resan-8bit.webp'}],
    ['den-andliga-resan-slutbild-tummar-upp.png', {type:'image/webp', file:'den-andliga-resan-slutbild-tummar-upp.webp'}],
    ['jessika-kartfigur.png', {type:'image/webp', file:'jessika-kartfigur.webp'}],
    ['jessika-limbo.png', {type:'image/webp', file:'jessika-limbo.webp'}],
    ['jessika-v-tecken-8bit.png', {type:'image/webp', file:'jessika-v-tecken-8bit.webp'}],
    ['karta-bakgrund.png', {type:'image/webp', file:'karta-bakgrund.webp'}],
    ['molnspelet-ballong-67.png', {type:'image/webp', file:'molnspelet-ballong-67.webp'}],
    ['molnspelet-jessika-flax.png', {type:'image/webp', file:'molnspelet-jessika-flax.webp'}]
]);
function respond(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

async function body(req) {
  let length=0;
  const chunks=[];
  for await (const chunk of req) {
    length+=chunk.length;
    if (length>192_000) throw Object.assign(new Error('För stort svar'),{status:413});
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Ogiltiga data'),{status:400}); }
}

export async function handleRequest(req,res) {
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    if (req.method==='POST' && path==='/api/las-upp') {
      if (!password) return respond(res,503,{error:'Upplåsningslösenord saknas på servern.'});
      const {password:attempt}=await body(req);
      const supplied=Buffer.from(typeof attempt==='string'?attempt:'');
      const expected=Buffer.from(password);
      if (supplied.length!==expected.length || !timingSafeEqual(supplied,expected)) return respond(res,403,{error:'Fel lösenord'});
      return respond(res,200,{ok:true});
    }
    if (req.method==='POST' && path==='/api/resultat') {
      const report=result(await body(req),hotmailTest);
      await mkdir(outbox,{recursive:true});
      try {
        await writeFile(join(outbox,`${report.id}.json`),JSON.stringify(report,null,2),{flag:'wx',mode:0o600});
      } catch (error) {
        if (error.code!=='EEXIST') throw error;
      }
      return respond(res,200,{ok:true,mode:'testutskick'});
    }
    if (req.method==='GET' && path==='/content.js') {
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','X-Content-Type-Options':'nosniff'});
      return res.end(Object.entries({...publicContent,hotmailTest}).map(([name,value]) => `export const ${name} = ${JSON.stringify(value)};`).join('\n'));
    }
    const file=path==='/'?'index.html':path.slice(1);
    if (req.method!=='GET'||!assets.has(file)) return respond(res,404,{error:'Sidan finns inte'});
    const asset=assets.get(file);
    const fileData=await readFile(new URL(asset.file ?? file,import.meta.url));
    res.writeHead(200,{'Content-Type':asset.type ?? asset,'X-Content-Type-Options':'nosniff'});
    res.end(fileData);
  } catch (error) {
    respond(res,error.status ?? 500,{error:error.status ? error.message : 'Serverfel'});
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createServer(handleRequest).listen(port,'127.0.0.1',() => console.log(`Den ”andliga” resan: http://127.0.0.1:${port}/ (testutskick)`));
}
