# Den ”andliga” resan

Ett digitalt prov i religion som jag skapade med hjälp av Codex. Eleverna följer Jessika genom fyra provbanor med begreppsfrågor, en tidslinje, kortpar och fritextsvar. Äventyret avslutas med molnspelet och ballong 67.

## Se spelet på 30 sekunder

https://github.com/user-attachments/assets/1c09fae7-e875-472f-b7f7-5c2fdecb29d7

## Spela lokalt

Kör `node server.mjs` med Node.js 22 eller senare. Öppna [http://127.0.0.1:4173](http://127.0.0.1:4173/) och använd ett påhittat elevnamn. Provtiden är 45 minuter.

Ange vid behov en egen kod i miljövariabeln `GAME_UNLOCK_PASSWORD` före start. Den används för att låsa upp en ny omgång i samma webbläsarprofil.

## Få provresultat via mejl

När en elev lämnar in sparar servern en JSON-fil med elevens namn, frågor, svar, facit på uppgifter med fasta svar och molnrekord. Spelet samlar bara in elevens förnamn och efternamn. Resultatet är avsett för den mottagare du konfigurerar.

### Ställ in mottagare och resultatmapp

Exempel i PowerShell. Byt ut adressen mot den som ska ta emot resultaten.

```powershell
$env:GAME_RESULTS_RECIPIENT = 'larare@example.org'
$env:GAME_OUTBOX = Join-Path (Get-Location) 'results'
node server.mjs
```

Servern skapar mappen vid första inlämningen. Utan `GAME_OUTBOX` sparas filerna i `den-andliga-resan-testutskick` i systemets temporärmapp. `GAME_RESULTS_RECIPIENT` anger mottagaren i rapporten.

### Skicka ett resultat manuellt

Öppna elevens JSON-fil i resultatmappen och använd `teacher.to` som mottagare, `teacher.subject` som ämnesrad och `teacher.text` som mejltext. Följande kopierar mejltexten från den senaste inlämningen i mappen `results` till urklipp.

```powershell
$fil = Get-ChildItem -LiteralPath 'results' -Filter '*.json' -File |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
$rapport = Get-Content -LiteralPath $fil.FullName -Raw -Encoding utf8 | ConvertFrom-Json
$rapport.teacher.text | Set-Clipboard
```

### Skicka automatiskt

För automatisk leverans behövs ett separat mejlprogram eller en automation. Anslut den till ett avsändarkonto och en mejltjänst som du har behörighet att använda, till exempel Microsoft Graph eller skolans SMTP-tjänst.

1. Låt integrationen läsa resultatmappen och plocka upp nya JSON-filer efter hand.
2. Skicka ett mejl per fil med fälten `teacher.to`, `teacher.subject` och `teacher.text`. Avsändaren är kontot som använts för att ansluta till mejltjänsten.
3. Spara filens `id` som skickat när mejltjänsten bekräftar att den tagit emot meddelandet. Lämna kvar resultatet för ett nytt försök vid fel.

Testa flödet med en påhittad elev. För ett kort lokalt test kan du sätta `$env:GAME_HOTMAIL_TEST = '1'` före serverstart. Då fylls ett fiktivt namn i och provtiden blir 90 sekunder.
