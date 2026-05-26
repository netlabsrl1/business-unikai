# business.unikai.it - Manuale tecnico MVP

## Stato corrente

Questo repository contiene il primo modulo di **business.unikai.it**, una piattaforma pensata per raccogliere e rivendere servizi basati sulle API Openapi. Il modulo attuale è **SMSOTP Gateway**, dedicato a invio e verifica OTP via SMS sopra Openapi SMS v2.

Stack implementato:

- backend Node.js + Express;
- frontend React + TypeScript + Vite;
- persistenza locale JSON in `data/store.json`;
- schema PostgreSQL/Supabase in `schema.sql`;
- client Openapi server-side con fallback sandbox locale se il token scoped non è configurato.
- supporto documentale al server MCP Openapi per agenti di sviluppo e client compatibili MCP.

## Regole di sicurezza applicate

- Il cliente usa solo API key SMSOTP.
- Le API key vengono salvate solo come hash SHA-256 con `API_KEY_HASH_SECRET`.
- L'OTP viene salvato solo come hash SHA-256 con `OTP_HASH_SECRET`.
- Le response cliente non includono mai il codice OTP.
- I token Openapi sono letti solo da variabili ambiente.
- La dashboard non mostra token Openapi, OTP o hash.
- Sandbox e produzione sono separati a livello di API key.

## Variabili ambiente

Copiare `.env.example` in `.env` e impostare valori reali solo in locale o vault:

```env
OPENAPI_SMS_SANDBOX_TOKEN=...
OPENAPI_SMS_PRODUCTION_TOKEN=...
OTP_HASH_SECRET=...
API_KEY_HASH_SECRET=...
```

In sandbox, se `OPENAPI_SMS_SANDBOX_TOKEN` è ancora un placeholder, il server usa un provider mock locale per permettere test end-to-end senza invio reale.

## Server MCP Openapi

Il server MCP ufficiale Openapi è uno strumento di supporto operativo per agenti come Claude Desktop, Cowork e Codex:

```text
https://mcp.openapi.com/
```

MCP serve per consultare servizi, endpoint e documentazione Openapi durante sviluppo e manutenzione. Non sostituisce il backend `business.unikai.it`, non entra nel flusso degli utenti finali e non deve contenere API Key master, token produzione usati impropriamente, password o secret applicativi.

Configurazione d'esempio per Claude Desktop:

```text
docs/openapi-mcp-claude-desktop.example.json
```

Il file reale `claude_desktop_config.json` non va committato. Usare solo token Openapi scoped e, per i test SMSOTP, preferire il token sandbox con scope su `POST https://test.sms.openapi.com/otp`.

## Comandi

```bash
npm install
npm run dev:server
npm run dev
npm run build
```

API locale:

```text
http://localhost:3001
```

Dashboard locale:

```text
http://localhost:5173
```

## Endpoint cliente

Tutti richiedono:

```http
Authorization: Bearer CLIENT_SMSOTP_API_KEY
Content-Type: application/json
```

- `POST /api/v1/otp/send`
- `POST /api/v1/otp/verify`
- `GET /api/v1/otp/:request_id`
- `GET /api/v1/otp`
- `GET /api/v1/account/balance`

## Endpoint admin MVP

Gli endpoint admin sono locali e non hanno ancora login/JWT. Prima di produzione vanno protetti.

- `GET /api/admin/overview`
- `POST /api/admin/tenants`
- `POST /api/admin/tenants/:tenantId/api-keys`
- `POST /api/admin/tenants/:tenantId/recharge`

## Limiti noti del MVP

- Persiste su JSON locale, non ancora su PostgreSQL.
- Login admin e login cliente non sono ancora implementati.
- Dashboard cliente/admin sono unite in una console operativa.
- Il rate limit è in memoria e va sostituito con Redis in produzione.
- Webhook cliente opzionale non ancora implementato.
- Le API admin vanno protette prima di esporre l'app.
