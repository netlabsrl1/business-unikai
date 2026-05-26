# Istruzioni deploy beta Coolify - business.unikai.it

## 1. Obiettivo

Pubblicare la beta di `business.unikai.it` su Coolify.

Il primo modulo disponibile è `SMSOTP Gateway`, per vendita e gestione OTP SMS sopra Openapi.

## 2. DNS

Nel pannello DNS del dominio `unikai.it` aggiungere:

```text
Tipo: A
Host/Nome: business
Valore/IP: 142.132.130.144
TTL: 300
```

Risultato atteso:

```text
business.unikai.it -> 142.132.130.144
```

Opzionale per `www.business.unikai.it`:

```text
Tipo: CNAME
Host/Nome: www.business
Valore: business.unikai.it
TTL: 300
```

## 3. Coolify

Accedere a Coolify:

```text
https://web20.netlab.it
```

Creare un progetto:

```text
Projects -> New Project
Nome: business.unikai.it
```

Creare una risorsa:

```text
New Resource -> Application
```

## 4. Sorgente codice

Coolify deve poter leggere questo repository, perché il progetto contiene un `Dockerfile`.

Opzioni possibili:

```text
GitHub / GitLab repo privato
GitHub / GitLab repo pubblico temporaneo
Repository Git self-hosted
Deploy webhook collegato a repository
```

Quando Coolify chiede la sorgente, selezionare il repository che contiene questi file:

```text
Dockerfile
package.json
server/
src/
index.html
vite.config.ts
```

## 5. Configurazione applicazione Coolify

Impostazioni consigliate:

```text
Build Pack: Dockerfile
Dockerfile path: ./Dockerfile
Porta interna / Exposed port: 3001
Healthcheck path: /health
Dominio: business.unikai.it
HTTPS / SSL: abilitare Let's Encrypt
```

## 6. Volume persistente

La beta attuale usa ancora uno store JSON locale.

Creare un volume persistente:

```text
Mount path: /app/data
```

Senza volume persistente, tenant, wallet, API key e log OTP possono andare persi a ogni redeploy.

## 7. Variabili ambiente

In Coolify, nella sezione Environment Variables, aggiungere:

```env
NODE_ENV=production
PORT=3001
APP_URL=https://business.unikai.it
APP_BRAND=business.unikai.it
OPENAPI_MCP_SERVER_URL=https://mcp.openapi.com/

OPENAPI_SMS_SANDBOX_BASE_URL=https://test.sms.openapi.com
OPENAPI_SMS_PRODUCTION_BASE_URL=https://sms.openapi.com

OPENAPI_SMS_SANDBOX_TOKEN=INSERIRE_TOKEN_SANDBOX_SCOPED
OPENAPI_SMS_PRODUCTION_TOKEN=INSERIRE_TOKEN_PRODUZIONE_SCOPED

OTP_HASH_SECRET=INSERIRE_SECRET_FORTE
API_KEY_HASH_SECRET=INSERIRE_SECRET_FORTE
JWT_SECRET=INSERIRE_SECRET_FORTE
ADMIN_TOKEN=INSERIRE_SECRET_FORTE
WEBHOOK_SECRET=INSERIRE_SECRET_FORTE

DEFAULT_OTP_LENGTH=5
DEFAULT_OTP_TTL_SECONDS=300
DEFAULT_MAX_ATTEMPTS=3
DEFAULT_MARKUP_MULTIPLIER=1.35
DEFAULT_MINIMUM_PRICE=0.06
```

Non usare mai la API Key master Openapi.

Usare solo token Openapi scoped:

```text
Sandbox: POST https://test.sms.openapi.com/otp
Produzione: POST https://sms.openapi.com/otp
```

Per la prima beta usare solo sandbox.

## 8. Generare secret forti

Su Windows PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Eseguire il comando più volte e usare valori diversi per:

```text
OTP_HASH_SECRET
API_KEY_HASH_SECRET
JWT_SECRET
ADMIN_TOKEN
WEBHOOK_SECRET
```

Non salvare questi valori nel repository.

## 9. Deploy

Dopo aver configurato sorgente, dominio, variabili e volume:

```text
Deploy
```

Coolify dovrebbe:

```text
1. leggere il Dockerfile
2. installare dipendenze con npm ci
3. eseguire npm run build
4. avviare npm start
5. esporre la porta 3001
6. verificare /health
7. generare certificato SSL per business.unikai.it
```

## 10. Verifiche post deploy

Aprire:

```text
https://business.unikai.it/health
```

Risposta attesa:

```json
{
  "ok": true,
  "service": "business.unikai.it",
  "module": "smsotp-gateway"
}
```

Aprire:

```text
https://business.unikai.it
```

La dashboard deve caricarsi.

## 11. Dati da comunicare a Codex dopo la configurazione

Non comunicare token, chiavi private o secret in chat.

Comunicare solo:

```text
1. URL repository Git collegato a Coolify
2. nome progetto Coolify
3. nome applicazione Coolify
4. eventuale deploy webhook, se non contiene segreti visibili
5. conferma che il dominio business.unikai.it è collegato
```

## 12. Sicurezza importante

La beta attuale protegge gli endpoint `/api/admin/*` con `ADMIN_TOKEN`, ma non ha ancora login completo con utenti e JWT.

Prima di esporre stabilmente il servizio, aggiungere almeno:

```text
login admin con JWT
```

Regole obbligatorie:

```text
Non incollare chiavi private in chat
Non committare .env
Non committare claude_desktop_config.json
Non usare API Key master Openapi
Non mostrare token Openapi nella dashboard
Non passare token Openapi ai clienti
```

## 13. Stato tecnico release

La beta è già pronta per Coolify.

Verifiche locali completate:

```text
npm run build: OK
npm audit: 0 vulnerabilità
npm start: OK
GET /health: OK
Homepage production: HTTP 200
```

## 14. Prossimi step consigliati

Prima di produzione commerciale:

```text
1. proteggere /api/admin/*
2. aggiungere login admin/JWT
3. migrare store JSON a PostgreSQL/Supabase
4. separare dashboard admin e cliente
5. aggiungere backup e log centralizzati
6. configurare monitoraggio uptime
```
