# SMSOTP Gateway — Istruzioni uniche per Cowork / Codex

## 0. Regola generale per l'agente AI

Rispondi sempre in italiano.
Prima di modificare codice o creare file, leggi questo documento integralmente e usalo come unica fonte di progetto.
Non rileggere inutilmente tutti i file del repository a ogni step: prima consulta la struttura, poi apri solo i file realmente necessari.
Se il progetto contiene `CLAUDE.md`, `README.md`, `remember.md`, `package.json`, `schema.sql`, `drizzle.config.*`, `src/server.*`, `src/app.*`, consultali solo quando servono allo step corrente.
Ogni modifica deve essere piccola, verificabile e coerente con l'architettura descritta qui.
Alla fine di ogni blocco di lavoro aggiorna `remember.md` con: data, attività svolta, file modificati, decisioni tecniche, prossimi step.
Se manca `remember.md`, crealo.
Se manca un documento tecnico di progetto, crea `SMSOTP_GATEWAY_MANUALE.md` copiando e mantenendo aggiornata la presente specifica.
Non inserire mai chiavi, token, API key reali o segreti in codice, commit, log o documentazione.
Usa sempre variabili ambiente e placeholder sicuri.

---

## 1. Nome progetto

**SMSOTP Gateway**

La piattaforma è un servizio SaaS multilivello per fornire invio e verifica OTP via SMS a clienti terzi.

Il provider sottostante è **Openapi SMS v2**, usando l'endpoint OTP:

```http
POST /otp
```

Openapi genera automaticamente il codice OTP, compone il testo SMS, lo traduce in base al paese del destinatario e invia il messaggio.

SMSOTP Gateway aggiunge sopra Openapi:

- gestione tenant / clienti;
- dashboard cliente;
- dashboard admin;
- API key interne per i clienti;
- wallet / credito;
- invio OTP;
- verifica OTP;
- log e audit;
- sicurezza;
- rate limit;
- billing;
- statistiche;
- webhook;
- separazione sandbox / produzione.

---

## 2. Obiettivo funzionale

La piattaforma deve permettere a un cliente di integrare nel proprio applicativo un flusso di autenticazione OTP.

Esempio:

1. L'utente finale prova ad accedere all'app del cliente.
2. L'app del cliente chiama l'endpoint SMSOTP `/api/v1/otp/send`.
3. SMSOTP verifica tenant, API key, credito, limiti e numero.
4. SMSOTP chiama Openapi `POST /otp`.
5. Openapi genera e invia il codice OTP.
6. SMSOTP salva l'hash del codice OTP.
7. L'utente finale inserisce il codice ricevuto.
8. L'app del cliente chiama `/api/v1/otp/verify`.
9. SMSOTP verifica il codice.
10. SMSOTP restituisce esito positivo o negativo.
11. Dashboard e credito vengono aggiornati.

Il cliente non deve mai usare direttamente Openapi.
Il cliente non deve mai vedere il token Openapi.
Il cliente non deve mai ricevere il codice OTP nella response.

---

## 3. Architettura multilivello

```text
Owner / Admin piattaforma
│
├── Tenant / Cliente
│   │
│   ├── Applicazioni del cliente
│   │   ├── API Key SMSOTP Sandbox
│   │   ├── API Key SMSOTP Produzione
│   │   └── Configurazioni OTP
│   │
│   ├── Utenti dashboard
│   │   ├── Admin cliente
│   │   ├── Operatore
│   │   └── Viewer
│   │
│   ├── Wallet / Credito
│   │
│   └── Log OTP / Messaggi / Verifiche
```

Livelli:

- **Owner/Admin piattaforma**: Netlab o gestore del servizio.
- **Tenant/Cliente**: azienda cliente che usa il servizio OTP.
- **Utente dashboard tenant**: persona autorizzata a vedere consumi e API.
- **Applicazione cliente**: sistema esterno che chiama gli endpoint SMSOTP.
- **Utente finale**: persona che riceve il codice OTP via SMS.

---

## 4. Ambienti

Openapi ha due ambienti:

| Ambiente | Base URL |
|---|---|
| Sandbox | `https://test.sms.openapi.com` |
| Produzione | `https://sms.openapi.com` |

SMSOTP Gateway deve replicare questa distinzione:

| Ambiente SMSOTP | Uso |
|---|---|
| Sandbox | Test cliente senza invio reale |
| Produzione | Invio reale SMS |

Regole:

- Sandbox e produzione devono usare API key SMSOTP diverse.
- Sandbox e produzione devono usare token Openapi diversi.
- Gli SMS inviati tramite sandbox Openapi non vengono recapitati realmente.
- L'ambiente deve essere registrato in ogni richiesta OTP.

---

## 5. Credenziali Openapi: API Key master e token scoped

### 5.1 Distinzione fondamentale

Openapi fornisce due categorie di credenziali:

| Credenziale | Uso | Rischio |
|---|---|---|
| API Key master | Accesso completo all'account Openapi | Molto alto |
| Token scoped | Accesso limitato per endpoint e ambiente | Controllato |

### 5.2 API Key master

La API Key master è la chiave lunga principale dell'account Openapi.

Regole:

- Non usarla nel normale flusso applicativo OTP.
- Non inserirla nel codice.
- Non inserirla nel frontend.
- Non condividerla con clienti.
- Non scriverla nei log.
- Non salvarla nel database applicativo.
- Conservarla solo in vault sicuro o ambiente amministrativo.

### 5.3 Token scoped

Nel progetto SMSOTP si devono usare token scoped, non la API Key master.

Creare almeno due token Openapi:

1. **Token Produzione** con scope solo:

```http
POST https://sms.openapi.com/otp
```

2. **Token Sandbox** con scope solo:

```http
POST https://test.sms.openapi.com/otp
```

I token devono essere revocabili, separati per ambiente e salvati solo in variabili ambiente o vault.

### 5.4 Variabili ambiente Openapi

```env
OPENAPI_SMS_PRODUCTION_BASE_URL=https://sms.openapi.com
OPENAPI_SMS_SANDBOX_BASE_URL=https://test.sms.openapi.com
OPENAPI_SMS_PRODUCTION_TOKEN=token_produzione_scoped_solo_post_otp
OPENAPI_SMS_SANDBOX_TOKEN=token_sandbox_scoped_solo_post_otp
```

Non usare `OPENAPI_API_KEY_MASTER` nel flusso OTP ordinario.

---

## 6. Autenticazione verso Openapi

Ogni richiesta server-to-server verso Openapi deve includere:

```http
Authorization: Bearer OPENAPI_TOKEN
Content-Type: application/json
```

Dove `OPENAPI_TOKEN` è il token scoped corretto per l'ambiente.

Se la richiesta SMSOTP è sandbox, usare `OPENAPI_SMS_SANDBOX_TOKEN`.
Se la richiesta SMSOTP è produzione, usare `OPENAPI_SMS_PRODUCTION_TOKEN`.

---

## 7. Endpoint Openapi OTP

### 7.1 Endpoint produzione

```http
POST https://sms.openapi.com/otp
```

### 7.2 Endpoint sandbox

```http
POST https://test.sms.openapi.com/otp
```

### 7.3 Body verso Openapi

```json
{
  "recipient": "+393331234567",
  "alphanumeric": false,
  "length": 5,
  "cacheSeconds": 300,
  "options": {
    "dryRun": false,
    "failOnMultipleMessages": false
  },
  "callback": {
    "method": "JSON",
    "field": "data",
    "url": "https://smsotp.tuodominio.it/api/webhooks/openapi/otp",
    "retry": 3,
    "custom": {
      "tenant_id": "tenant_001",
      "external_user_id": "user_12345",
      "purpose": "login"
    }
  }
}
```

### 7.4 Campi principali

| Campo | Descrizione |
|---|---|
| `recipient` | Numero destinatario in formato E.164 |
| `alphanumeric` | Se true, OTP con lettere e numeri |
| `length` | Lunghezza codice, da 4 a 10 |
| `cacheSeconds` | Secondi entro cui riusare lo stesso OTP per stesso destinatario, max 600 |
| `options.dryRun` | Simulazione senza invio reale |
| `options.failOnMultipleMessages` | Errore se il messaggio richiede più SMS |
| `callback` | Webhook per aggiornamenti stato |

### 7.5 Response Openapi

Openapi restituisce i dati del messaggio e il codice OTP generato.

Campo decisivo:

```json
"otp": "12345"
```

Regole:

- Il codice OTP deve essere usato solo lato server SMSOTP.
- Non restituire mai il codice OTP al cliente.
- Non salvare mai il codice OTP in chiaro.
- Salvare solo hash del codice OTP.

---

## 8. Stati messaggio

Stati Openapi da gestire:

| Stato | Significato |
|---|---|
| `NEW` | Messaggio creato o in coda |
| `PENDING` | In lavorazione |
| `DELIVERED` | Consegnato |
| `UNDELIVERABLE` | Non consegnabile |
| `EXPIRED` | Scaduto |
| `REJECTED` | Rifiutato |

Stati interni SMSOTP consigliati:

| Stato interno | Quando usarlo |
|---|---|
| `created` | Richiesta creata localmente |
| `sent_to_openapi` | Richiesta inviata a Openapi |
| `new` | Openapi ha creato messaggio |
| `pending` | Messaggio in lavorazione |
| `delivered` | Consegnato |
| `undeliverable` | Non consegnabile |
| `expired` | Scaduto |
| `rejected` | Rifiutato da Openapi |
| `failed` | Errore applicativo o provider |
| `verified` | OTP verificato correttamente |

---

## 9. API pubbliche SMSOTP per i clienti

I clienti devono integrare solo gli endpoint SMSOTP.

Tutti gli endpoint cliente devono usare API key SMSOTP.

Header richiesti:

```http
Authorization: Bearer CLIENT_SMSOTP_API_KEY
Content-Type: application/json
```

Le API key SMSOTP sono diverse dai token Openapi.

---

## 10. Endpoint cliente: invio OTP

```http
POST /api/v1/otp/send
```

### 10.1 Request

```json
{
  "recipient": "+393331234567",
  "external_user_id": "user_12345",
  "purpose": "login"
}
```

### 10.2 Campi request

| Campo | Obbligatorio | Descrizione |
|---|---:|---|
| `recipient` | Sì | Numero telefono in formato E.164 |
| `external_user_id` | No | ID utente nel sistema del cliente |
| `purpose` | No | Motivo OTP: login, signup, reset_password, payment |

### 10.3 Controlli prima dell'invio

Prima di chiamare Openapi, il backend deve verificare:

- API key SMSOTP valida;
- API key non revocata;
- tenant esistente;
- tenant attivo;
- ambiente coerente con API key;
- credito sufficiente;
- numero in formato E.164;
- rate limit per API key;
- rate limit per tenant;
- rate limit per numero;
- configurazione OTP valida;
- token Openapi disponibile per l'ambiente.

### 10.4 Response positiva

```json
{
  "success": true,
  "request_id": "otp_req_abc123",
  "state": "NEW",
  "recipient": "+393331234567",
  "expires_in": 300
}
```

### 10.5 Response credito insufficiente

```json
{
  "success": false,
  "error": "insufficient_credit",
  "message": "Credito insufficiente per inviare OTP"
}
```

### 10.6 Response numero non valido

```json
{
  "success": false,
  "error": "invalid_recipient",
  "message": "Numero non valido. Usare formato E.164, es. +393331234567"
}
```

---

## 11. Endpoint cliente: verifica OTP

```http
POST /api/v1/otp/verify
```

### 11.1 Request

```json
{
  "recipient": "+393331234567",
  "code": "12345",
  "external_user_id": "user_12345",
  "purpose": "login"
}
```

### 11.2 Controlli verifica

Il backend deve verificare:

- API key SMSOTP valida;
- tenant attivo;
- OTP esistente;
- OTP associato allo stesso tenant;
- OTP associato allo stesso numero;
- OTP non scaduto;
- OTP non già verificato;
- tentativi sotto soglia;
- codice coerente con hash salvato.

### 11.3 Response positiva

```json
{
  "success": true,
  "status": "verified",
  "verified_at": "2026-05-25T15:20:00Z"
}
```

### 11.4 Response codice errato

```json
{
  "success": false,
  "status": "invalid_code",
  "remaining_attempts": 2
}
```

### 11.5 Response OTP scaduto

```json
{
  "success": false,
  "status": "expired",
  "message": "Il codice OTP è scaduto"
}
```

### 11.6 Response troppi tentativi

```json
{
  "success": false,
  "status": "max_attempts_exceeded",
  "message": "Numero massimo di tentativi superato"
}
```

---

## 12. Endpoint cliente: stato OTP

```http
GET /api/v1/otp/{request_id}
```

### Response

```json
{
  "request_id": "otp_req_abc123",
  "recipient": "+393331234567",
  "state": "DELIVERED",
  "verified": true,
  "created_at": "2026-05-25T15:00:00Z",
  "verified_at": "2026-05-25T15:03:00Z"
}
```

---

## 13. Endpoint cliente: credito residuo

```http
GET /api/v1/account/balance
```

### Response

```json
{
  "balance_eur": 72.40,
  "estimated_italy_otp": 1470,
  "environment": "production"
}
```

---

## 14. Endpoint cliente: lista OTP

```http
GET /api/v1/otp
```

### Query params

| Parametro | Descrizione |
|---|---|
| `from` | Data inizio |
| `to` | Data fine |
| `recipient` | Numero telefono |
| `state` | Stato messaggio |
| `verified` | true/false |
| `purpose` | login/signup/reset_password/payment |
| `limit` | Numero risultati |
| `offset` | Paginazione |

### Response

```json
{
  "data": [
    {
      "request_id": "otp_req_abc123",
      "recipient": "+393331234567",
      "state": "DELIVERED",
      "verified": true,
      "purpose": "login",
      "created_at": "2026-05-25T15:00:00Z",
      "price_charged": 0.06
    }
  ],
  "pagination": {
    "limit": 50,
    "offset": 0,
    "total": 1
  }
}
```

---

## 15. Webhook Openapi verso SMSOTP

SMSOTP deve esporre un endpoint interno:

```http
POST /api/webhooks/openapi/otp
```

Funzioni:

- ricevere payload Openapi;
- leggere ID messaggio Openapi;
- individuare `otp_request` collegata;
- aggiornare stato;
- aggiornare `sentAt`, `deliveredAt`, `updatedAt` se presenti;
- salvare payload originale;
- creare record in `otp_events`;
- aggiornare prezzo reale se disponibile;
- creare eventuale adjustment credito;
- non esporre dati sensibili.

Sicurezza webhook:

- se possibile usare header segreto;
- validare origine richiesta;
- non fidarsi di payload incompleto;
- salvare sempre raw payload per audit;
- rispondere 200 solo dopo salvataggio corretto.

---

## 16. Webhook opzionale verso cliente

In fase avanzata, ogni tenant può configurare un webhook.

Esempio:

```http
POST https://cliente.it/webhooks/smsotp
```

Payload:

```json
{
  "event": "otp.verified",
  "request_id": "otp_req_abc123",
  "recipient": "+393331234567",
  "external_user_id": "user_12345",
  "purpose": "login",
  "verified": true,
  "verified_at": "2026-05-25T15:20:00Z"
}
```

Eventi possibili:

- `otp.created`
- `otp.sent`
- `otp.delivered`
- `otp.failed`
- `otp.expired`
- `otp.verified`
- `otp.invalid_attempt`

---

## 17. Sicurezza

La sicurezza è prioritaria.

### 17.1 Regole generali

- Non salvare OTP in chiaro.
- Non salvare API key SMSOTP in chiaro.
- Non salvare token Openapi in database se non strettamente necessario.
- Non mostrare token Openapi nella dashboard.
- Non loggare token, API key, OTP o segreti.
- Separare sandbox e produzione.
- Applicare rate limit.
- Applicare massimo tentativi.
- Validare formato numero.
- Salvare audit trail.

### 17.2 API key SMSOTP clienti

Le API key SMSOTP devono essere mostrate al cliente una sola volta alla creazione.

Nel database salvare:

- `key_prefix`;
- `key_hash`;
- ambiente;
- stato;
- data creazione;
- ultimo utilizzo;
- data revoca.

Esempi formato:

```text
smsotp_live_9f3sxxxxxxxxxxxxxxxx
smsotp_test_82jdxxxxxxxxxxxxxxxx
```

### 17.3 Hash OTP

Il codice OTP ricevuto da Openapi va trasformato in hash.

Formula logica:

```text
otp_hash = hash(otp + OTP_HASH_SECRET)
```

In verifica:

```text
hash(code_inserito + OTP_HASH_SECRET) == otp_hash_salvato
```

### 17.4 Tentativi

Default consigliati:

```text
max_attempts = 3
otp_ttl_seconds = 300
```

Dopo superamento tentativi:

- segnare OTP come bloccato o fallito;
- non consentire ulteriori verifiche;
- richiedere nuovo invio OTP.

### 17.5 Rate limit

Default consigliati:

```text
max 5 OTP per numero ogni 10 minuti
max 20 OTP per numero ogni 24 ore
max 60 richieste/minuto per API key
max giornaliero configurabile per tenant
```

### 17.6 Validazione numero E.164

Formato valido:

```text
+393331234567
```

Formati non validi:

```text
3331234567
00393331234567
+39 333 1234567
```

---

## 18. Modello credito

### 18.1 Credito a numero di SMS

Esempio:

```text
Cliente Alfa acquista 1.000 OTP.
Ogni invio OTP scala 1 credito.
```

Vantaggio: semplice.
Svantaggio: rischio margine negativo su paesi costosi.

### 18.2 Credito economico

Esempio:

```text
Cliente Alfa acquista 100 euro.
Ogni OTP scala costo reale + markup.
```

Vantaggio: margine controllato.
Svantaggio: meno immediato.

### 18.3 Soluzione consigliata

Usare internamente credito economico, ma mostrare stima OTP.

Esempio dashboard:

```text
Credito residuo: €72,40
OTP Italia stimati: circa 1.470
```

### 18.4 Formula prezzo

```text
price_charged = max(price_openapi * markup_multiplier, minimum_price)
```

Esempio:

```text
price_openapi = 0,049
markup_multiplier = 1,35
minimum_price = 0,06
price_charged = max(0,049 * 1,35, 0,06) = 0,06615
```

Arrotondare secondo configurazione commerciale.

---

## 19. Database schema consigliato

Usare PostgreSQL/Supabase.

### 19.1 tenants

```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  billing_mode TEXT NOT NULL DEFAULT 'prepaid',
  default_environment TEXT NOT NULL DEFAULT 'sandbox',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

Valori `status`:

```text
active
suspended
test
deleted
```

Valori `billing_mode`:

```text
prepaid
postpaid
```

### 19.2 tenant_users

```sql
CREATE TABLE tenant_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

Ruoli:

```text
admin
operator
viewer
```

### 19.3 api_keys

```sql
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'sandbox',
  status TEXT NOT NULL DEFAULT 'active',
  last_used_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  revoked_at TIMESTAMP
);
```

### 19.4 wallets

```sql
CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  balance_eur NUMERIC(12,4) NOT NULL DEFAULT 0,
  balance_sms_units INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EUR',
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 19.5 wallet_transactions

```sql
CREATE TABLE wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  type TEXT NOT NULL,
  amount_eur NUMERIC(12,4) DEFAULT 0,
  sms_units INTEGER DEFAULT 0,
  description TEXT,
  reference_id TEXT,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW()
);
```

Tipi transazione:

```text
recharge
debit
refund
adjustment
bonus
```

### 19.6 otp_requests

```sql
CREATE TABLE otp_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  api_key_id UUID REFERENCES api_keys(id),
  environment TEXT NOT NULL,
  recipient TEXT NOT NULL,
  external_user_id TEXT,
  purpose TEXT,
  openapi_message_id TEXT,
  state TEXT NOT NULL DEFAULT 'created',
  otp_hash TEXT,
  otp_length INTEGER DEFAULT 5,
  expires_at TIMESTAMP,
  verified_at TIMESTAMP,
  attempt_count INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,
  price_openapi NUMERIC(12,4) DEFAULT 0,
  price_charged NUMERIC(12,4) DEFAULT 0,
  message_count INTEGER DEFAULT 1,
  country_code TEXT,
  error_code TEXT,
  error_message TEXT,
  raw_openapi_response JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 19.7 otp_events

```sql
CREATE TABLE otp_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  otp_request_id UUID REFERENCES otp_requests(id),
  event_type TEXT NOT NULL,
  payload_json JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

Eventi:

```text
created
sent_to_openapi
openapi_response
delivered
failed
expired
verified
invalid_code
credit_debited
credit_refunded
```

### 19.8 tenant_settings

```sql
CREATE TABLE tenant_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  otp_length INTEGER DEFAULT 5,
  otp_alphanumeric BOOLEAN DEFAULT false,
  otp_ttl_seconds INTEGER DEFAULT 300,
  max_attempts INTEGER DEFAULT 3,
  daily_limit INTEGER DEFAULT 1000,
  per_number_limit_10min INTEGER DEFAULT 5,
  webhook_url TEXT,
  webhook_secret TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## 20. Dashboard cliente

### 20.1 Panoramica

Card:

- credito residuo;
- OTP inviati oggi;
- OTP inviati questo mese;
- OTP verificati;
- OTP falliti;
- tasso di verifica;
- costo medio OTP;
- ultimo invio.

### 20.2 Grafici

- invii per giorno;
- verifiche per giorno;
- stati messaggi;
- consumo credito;
- distribuzione per paese.

### 20.3 Tabella OTP

Colonne:

| Colonna | Descrizione |
|---|---|
| Data | Data invio |
| Numero | Destinatario |
| Stato | Stato consegna |
| Verificato | Sì/No |
| Purpose | Login, registrazione, reset |
| Tentativi | Numero tentativi |
| Costo | Prezzo scalato |
| Ambiente | Sandbox/Produzione |

### 20.4 Sezione API

Mostrare:

- API key SMSOTP attive;
- ambiente;
- nome chiave;
- prefisso chiave;
- data creazione;
- ultimo utilizzo;
- pulsante revoca;
- pulsante genera nuova chiave;
- documentazione endpoint;
- esempi cURL.

Non mostrare mai:

- token Openapi;
- API Key master Openapi;
- credenziali interne provider.

---

## 21. Dashboard admin

La dashboard admin deve mostrare:

- totale tenant;
- tenant attivi;
- tenant sospesi;
- credito totale assegnato;
- credito totale consumato;
- costo reale Openapi;
- ricavo stimato;
- margine stimato;
- messaggi inviati oggi;
- messaggi inviati mese;
- errori Openapi;
- tenant con credito basso.

Funzioni admin:

- crea tenant;
- modifica tenant;
- sospendi tenant;
- aggiungi credito;
- rimuovi credito;
- genera API key SMSOTP;
- revoca API key SMSOTP;
- consulta log;
- esporta report;
- configura prezzi;
- configura markup;
- configura token Openapi lato server tramite ambiente/vault, non da UI pubblica.

---

## 22. Errori da gestire

### 22.1 Errori cliente

| Errore | Descrizione |
|---|---|
| `invalid_api_key` | API key SMSOTP non valida |
| `revoked_api_key` | API key SMSOTP revocata |
| `invalid_recipient` | Numero non valido |
| `insufficient_credit` | Credito insufficiente |
| `tenant_suspended` | Tenant sospeso |
| `rate_limit_exceeded` | Troppe richieste |
| `otp_expired` | OTP scaduto |
| `invalid_code` | Codice errato |
| `max_attempts_exceeded` | Troppi tentativi |

### 22.2 Errori Openapi

| Errore | Gestione |
|---|---|
| 401 | Token Openapi non valido, scaduto o senza scope |
| 403 | Account blocklisted o accesso vietato |
| 422 | Dati non validi, numero errato, OTP length errata |
| 500 | Errore provider |
| Timeout | Ritentare o segnare pending |

---

## 23. Requisiti Openapi preliminari

Prima di usare la produzione Openapi, l'account deve avere:

- Two Factor Verification attiva;
- Identity Verification completata;
- SMS Contract attivo.

Finché questi requisiti non sono completati, il servizio può risultare inattivo.

---

## 24. Stack tecnico consigliato

Backend:

- Node.js;
- Express oppure Fastify;
- PostgreSQL / Supabase;
- JWT per dashboard;
- API key per clienti;
- Redis opzionale per rate limit;
- queue opzionale per webhook.

Frontend:

- React;
- TypeScript;
- Vite;
- Tailwind;
- dashboard responsive.

Servizi opzionali:

- Redis per rate limit;
- job queue per webhook;
- cron per riconciliazione stati;
- SMTP per alert credito basso.

---

## 25. Variabili ambiente complessive

```env
NODE_ENV=production
APP_URL=https://smsotp.tuodominio.it

DATABASE_URL=postgresql://...

OPENAPI_SMS_PRODUCTION_BASE_URL=https://sms.openapi.com
OPENAPI_SMS_SANDBOX_BASE_URL=https://test.sms.openapi.com
OPENAPI_SMS_PRODUCTION_TOKEN=token_produzione_scoped_solo_post_otp
OPENAPI_SMS_SANDBOX_TOKEN=token_sandbox_scoped_solo_post_otp

OTP_HASH_SECRET=change_me_with_secure_secret
API_KEY_HASH_SECRET=change_me_with_secure_secret
JWT_SECRET=change_me_with_secure_secret

DEFAULT_OTP_LENGTH=5
DEFAULT_OTP_TTL_SECONDS=300
DEFAULT_MAX_ATTEMPTS=3

DEFAULT_MARKUP_MULTIPLIER=1.35
DEFAULT_MINIMUM_PRICE=0.06
```

---

## 26. Esempi per sviluppatori clienti

### 26.1 cURL invio OTP

```bash
curl -X POST "https://smsotp.tuodominio.it/api/v1/otp/send" \
  -H "Authorization: Bearer smsotp_live_xxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "recipient": "+393331234567",
    "external_user_id": "user_12345",
    "purpose": "login"
  }'
```

### 26.2 cURL verifica OTP

```bash
curl -X POST "https://smsotp.tuodominio.it/api/v1/otp/verify" \
  -H "Authorization: Bearer smsotp_live_xxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "recipient": "+393331234567",
    "code": "12345",
    "external_user_id": "user_12345",
    "purpose": "login"
  }'
```

---

## 27. MVP operativo

### 27.1 Fase 1 — Core tecnico

Obiettivo: rendere funzionante invio e verifica OTP in sandbox.

Implementare:

- login admin;
- creazione tenant;
- creazione wallet;
- aggiunta credito;
- generazione API key SMSOTP;
- configurazione token Openapi sandbox da env;
- endpoint `/api/v1/otp/send`;
- endpoint `/api/v1/otp/verify`;
- client Openapi sandbox;
- salvataggio hash OTP;
- log OTP;
- scalamento credito;
- gestione errori base.

### 27.2 Fase 2 — Dashboard cliente

Implementare:

- login cliente;
- credito residuo;
- lista OTP inviati;
- lista verifiche;
- filtri;
- statistiche base;
- esportazione CSV;
- documentazione API.

### 27.3 Fase 3 — Produzione

Implementare:

- token Openapi produzione da env;
- switch ambiente produzione;
- webhook Openapi;
- aggiornamento stati messaggio;
- gestione prezzo reale;
- alert credito basso;
- sospensione tenant senza credito.

### 27.4 Fase 4 — Funzioni avanzate

Implementare:

- multi-app per tenant;
- webhook verso cliente;
- report mensili;
- fatturazione;
- white label;
- subaccount;
- limiti per applicazione;
- secondo provider SMS;
- fallback provider.

---

## 28. Ordine di implementazione consigliato per Cowork / Codex

### Step 1 — Analisi repository

- Leggere struttura progetto.
- Identificare stack reale.
- Non modificare nulla.
- Produrre breve piano.

### Step 2 — Modello dati

- Creare migration SQL o schema ORM.
- Aggiungere tabelle: `tenants`, `tenant_users`, `api_keys`, `wallets`, `wallet_transactions`, `otp_requests`, `otp_events`, `tenant_settings`.
- Aggiungere indici utili.
- Evitare dati demo reali con segreti.

### Step 3 — Utility sicurezza

Creare servizi per:

- generazione API key;
- hashing API key;
- verifica API key;
- hashing OTP;
- verifica OTP;
- validazione E.164;
- selezione ambiente.

### Step 4 — Client Openapi

Creare client server-side:

- `sendOtp()`;
- selezione base URL sandbox/produzione;
- selezione token scoped;
- gestione errori 401/403/422/500;
- logging senza segreti.

### Step 5 — Endpoint OTP

Implementare:

- `POST /api/v1/otp/send`;
- `POST /api/v1/otp/verify`;
- `GET /api/v1/otp/{request_id}`;
- `GET /api/v1/otp`;
- `GET /api/v1/account/balance`.

### Step 6 — Wallet

Implementare:

- controllo credito;
- addebito;
- transazioni;
- eventuale refund/adjustment;
- blocco se credito insufficiente.

### Step 7 — Dashboard admin

Implementare pagine minime:

- tenant list;
- tenant detail;
- credito;
- API key;
- log OTP.

### Step 8 — Dashboard cliente

Implementare pagine minime:

- overview;
- lista OTP;
- credito;
- API key;
- documentazione API.

### Step 9 — Webhook Openapi

Implementare:

- endpoint webhook;
- update stato;
- salvataggio payload;
- eventi.

### Step 10 — Test

Testare almeno:

- creazione tenant;
- generazione API key;
- invio OTP sandbox;
- verifica OTP corretta;
- verifica OTP errata;
- OTP scaduto;
- credito insufficiente;
- API key revocata;
- tenant sospeso;
- rate limit.

---

## 29. Regole anti-token per l'agente AI

Per risparmiare token:

1. Non leggere tutto il repository se non necessario.
2. Prima usa `ls`, `find` o tree sintetico.
3. Apri solo i file collegati allo step corrente.
4. Non ristampare file lunghi in chat.
5. Non generare spiegazioni ridondanti.
6. Non duplicare manuali se esistono già.
7. Aggiorna solo le sezioni necessarie.
8. Usa patch mirate.
9. Se devi creare molti file, prima crea una lista e poi procedi per blocchi.
10. Alla fine produci un riepilogo breve con file modificati e prossimi step.

---

## 30. Regole fondamentali da non violare

```text
Il cliente usa API key SMSOTP.
SMSOTP usa token Openapi scoped.
La API Key master Openapi resta fuori dal flusso applicativo ordinario.
Il cliente non vede mai token Openapi.
Il cliente non vede mai API Key master Openapi.
Il cliente non riceve mai il codice OTP nella response.
Il codice OTP non viene salvato in chiaro.
Le API key SMSOTP non vengono salvate in chiaro.
Ogni invio è collegato a un tenant.
Ogni invio produce un movimento credito.
Ogni verifica è loggata.
Ogni errore Openapi è salvato.
Sandbox e produzione sono separati.
```

---

## 31. Output atteso finale

A fine MVP la piattaforma deve permettere questo scenario:

```text
Admin crea tenant.
Admin assegna credito.
Admin genera API key sandbox.
Cliente integra /api/v1/otp/send e /api/v1/otp/verify.
Cliente invia OTP in sandbox.
SMSOTP chiama Openapi sandbox con token scoped.
SMSOTP salva hash OTP.
Cliente verifica codice.
Dashboard mostra log, stato, consumo e credito residuo.
```

Solo dopo la validazione sandbox si passa alla produzione.

---

## 32. Nota conclusiva

SMSOTP Gateway non è un semplice wrapper di Openapi.

È il livello applicativo e commerciale che aggiunge:

- multi-tenancy;
- credito;
- API key cliente;
- token Openapi scoped;
- dashboard;
- validazione OTP;
- sicurezza;
- audit;
- statistiche;
- billing;
- controllo dei consumi.

Openapi resta il provider tecnico sottostante.
SMSOTP Gateway diventa il gateway vendibile ai clienti.
