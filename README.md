# Den ”andliga” resan

Ett digitalt prov i religion som jag skapade med hjälp av Codex. Eleverna följer Jessika genom fyra provbanor med begreppsfrågor, en tidslinje, kortpar och fritextsvar. Äventyret avslutas med molnspelet och ballong 67.

## Spela lokalt

Kör `node server.mjs` med Node.js 22 eller senare. Öppna [http://127.0.0.1:4173](http://127.0.0.1:4173/) och använd ett påhittat elevnamn. Provtiden är 45 minuter.

Ange vid behov en egen kod i miljövariabeln `GAME_UNLOCK_PASSWORD` före start. Den används för att låsa upp en ny omgång i samma webbläsarprofil.

## Provsvar

Den lokala servern sparar en JSON-fil per inlämning i systemets temporärmapp under `den-andliga-resan-testutskick`. Ange `GAME_OUTBOX` för att välja en annan mapp. Automatiska mejl kräver en separat driftkonfiguration.
