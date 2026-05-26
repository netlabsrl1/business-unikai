# Remember

## 2026-05-25

Attività svolta:

- Creato MVP fullstack SMSOTP Gateway da repository vuoto.
- Implementate API pubbliche cliente per invio OTP, verifica OTP, stato richiesta, lista OTP e credito residuo.
- Implementate API admin minime per panoramica, creazione tenant, ricarica credito e generazione API key.
- Implementato client Openapi server-side con selezione sandbox/produzione e mock sandbox locale quando il token scoped non è configurato.
- Implementati hashing OTP, hashing API key, validazione E.164, rate limit in memoria, wallet e movimenti credito.
- Creata dashboard React/Vite per tenant, credito, API key e log OTP.
- Creato `schema.sql` PostgreSQL/Supabase.
- Creato `SMSOTP_GATEWAY_MANUALE.md`.

File modificati:

- `package.json`
- `tsconfig.json`
- `vite.config.ts`
- `index.html`
- `.env.example`
- `.gitignore`
- `server/*`
- `src/*`
- `schema.sql`
- `SMSOTP_GATEWAY_MANUALE.md`
- `remember.md`

Decisioni tecniche:

- Persistenza MVP su `data/store.json` per consentire test immediati senza database esterno.
- Schema SQL mantenuto separato per migrazione successiva a Supabase/PostgreSQL.
- API key SMSOTP mostrate una sola volta alla creazione e poi salvate come hash.
- OTP mai esposto in response e mai salvato in chiaro.
- Endpoint admin lasciati senza autenticazione solo per MVP locale.

Prossimi step:

- Installare dipendenze e verificare build.
- Proteggere dashboard/admin con login e JWT.
- Migrare persistenza da JSON a PostgreSQL/Supabase.
- Aggiungere test automatici per invio/verifica/errori.
- Integrare webhook cliente opzionale.

Verifiche eseguite:

- `npm install --cache .npm-cache` completato usando `NODE_OPTIONS=--use-system-ca`.
- `npm run build` completato con successo.
- Backend verificato su `GET /health`.
- Frontend verificato su `http://localhost:5173` con browser integrato.
- Test API cliente: `POST /api/v1/otp/send` sandbox OK, `POST /api/v1/otp/verify` con codice errato OK, credito scalato correttamente.

## 2026-05-25 - Integrazione MCP Openapi e naming business.unikai.it

Attività svolta:

- Letto `SMSOTP_MCP_Openapi_UNICO.md`.
- Allineato il progetto al nome soluzione `business.unikai.it`, mantenendo SMSOTP Gateway come primo modulo.
- Aggiunta documentazione MCP Openapi nel manuale tecnico.
- Aggiunto esempio sicuro di configurazione Claude Desktop in `docs/openapi-mcp-claude-desktop.example.json`.
- Aggiornato `.env.example` con `APP_URL=https://business.unikai.it`, `APP_BRAND` e `OPENAPI_MCP_SERVER_URL`.
- Aggiornato `.gitignore` per evitare commit di `claude_desktop_config.json` e `web.log`.

Decisioni tecniche:

- MCP Openapi resta strumento di supporto allo sviluppo e non viene usato dal backend runtime.
- Il backend continua a usare solo variabili ambiente e token Openapi scoped.
- Nessun token reale è stato scritto in codice o documentazione.

Prossimi step:

- Preparare una sezione modulare per altri servizi Openapi oltre SMS OTP.
- Aggiungere autenticazione admin/JWT prima di esporre `business.unikai.it`.
- Valutare una pagina dashboard "Catalogo API" per elencare moduli disponibili e futuri.

## 2026-05-25 - Preparazione beta release Coolify

Attività svolta:

- Preparata app per deploy production su Coolify.
- Aggiunto serving del frontend compilato direttamente dal backend Express.
- Aggiunto build backend con `esbuild` in `dist-server/index.js`.
- Aggiunti `Dockerfile` e `.dockerignore`.
- Aggiunta guida deploy beta in `docs/coolify-beta-release.md`.
- Aggiornato `.gitignore` con `prod.log`.
- Aggiornato `esbuild` alla versione senza advisory npm.

Verifiche eseguite:

- `npm run build` completato con frontend e backend.
- `npm audit --cache .npm-cache --json` completato con 0 vulnerabilità.
- `npm start` verificato su `PORT=3002`.
- `GET /health` OK.
- Homepage production servita con HTTP 200.

Decisioni tecniche:

- Coolify deve usare Dockerfile dalla root.
- Porta interna container: `3001`.
- Healthcheck: `/health`.
- Volume persistente beta consigliato: `/app/data`.
- La beta resta su store JSON locale; prima della produzione commerciale serve migrare a PostgreSQL/Supabase.

Prossimi step:

- Pubblicare su Coolify appena disponibili token/API endpoint e identificativo progetto/app.
- Configurare variabili ambiente reali in Coolify senza committarle.
- Puntare dominio `business.unikai.it` alla app beta.

## 2026-05-25 - Guida deploy Coolify

Attività svolta:

- Creata guida completa per configurare Coolify, DNS, variabili ambiente, volume persistente e verifiche post deploy.

File modificati:

- `docs/ISTRUZIONI_DEPLOY_COOLIFY.md`
- `remember.md`

Decisioni tecniche:

- La guida ribadisce di non incollare chiavi private, token o secret in chat.
- La guida indica `business.unikai.it` come dominio beta e `142.132.130.144` come IP del server `web20.netlab.it`.

## 2026-05-26 - Hardening beta e repository locale

Attività svolta:

- Aggiunta protezione `ADMIN_TOKEN` sugli endpoint `/api/admin/*`.
- Aggiornata dashboard per inviare `X-Admin-Token` salvato nel browser tramite `localStorage`.
- Verificata build production.
- Verificato comportamento production: `/api/admin/overview` risponde 401 senza token e 200 con token corretto.
- Inizializzato repository Git locale.
- Creato commit beta locale `8bbc590` con messaggio `Prepare business.unikai.it beta release`.

File modificati:

- `server/adminAuth.ts`
- `server/config.ts`
- `server/routes.ts`
- `src/main.tsx`
- `src/styles.css`
- `.env.example`
- `docs/ISTRUZIONI_DEPLOY_COOLIFY.md`
- `docs/coolify-beta-release.md`
- `remember.md`

Decisioni tecniche:

- In produzione `ADMIN_TOKEN` è obbligatorio.
- In sviluppo locale, se `ADMIN_TOKEN` non è impostato, le API admin restano accessibili per non bloccare test rapidi.
- Il deploy è pronto lato codice, ma serve ancora un canale di pubblicazione: remote Git o deploy webhook Coolify.

## 2026-05-26 - Tentativo deploy da AGENTS.md

Attività svolta:

- Letto `AGENTS.md`.
- Letto `remember.md` come fonte stato progetto.
- Verificato che non esiste remote Git configurato.
- Verificato che non esistono variabili ambiente `COOLIFY_TOKEN`, `COOLIFY_URL`, webhook o credenziali deploy disponibili.
- Consultata Netlab Memory: nessun progetto o procedura esistente trovata per `business.unikai.it`, `web20.netlab.it` o Coolify deploy.
- Creato pacchetto release pulito `business-unikai-beta.zip` dal commit Git `HEAD`.

Decisioni tecniche:

- Non usata la chiave privata incollata in chat: da trattare come compromessa.
- Non possibile pubblicare direttamente senza remote Git, deploy webhook Coolify o token API Coolify configurato fuori chat.

Prossimi step:

1. Configurare repository Git remoto e fare push del commit locale.
2. Oppure creare app Coolify e fornire deploy webhook.
3. Oppure impostare localmente `COOLIFY_URL` e `COOLIFY_TOKEN` come variabili ambiente, senza scriverle nel repository o in chat.
