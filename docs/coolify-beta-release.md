# Deploy beta su Coolify

## Applicazione

Nome consigliato:

```text
business-unikai-openapi-gateway-beta
```

Dominio:

```text
https://business.unikai.it
```

Porta interna container:

```text
3001
```

Healthcheck:

```text
/health
```

## Tipo deploy

Usare deploy Dockerfile dalla root del repository.

## Variabili ambiente beta

Impostare in Coolify, senza committare valori reali:

```env
NODE_ENV=production
PORT=3001
APP_URL=https://business.unikai.it
APP_BRAND=business.unikai.it
OPENAPI_MCP_SERVER_URL=https://mcp.openapi.com/

OPENAPI_SMS_SANDBOX_BASE_URL=https://test.sms.openapi.com
OPENAPI_SMS_PRODUCTION_BASE_URL=https://sms.openapi.com
OPENAPI_SMS_SANDBOX_TOKEN=...
OPENAPI_SMS_PRODUCTION_TOKEN=...

OTP_HASH_SECRET=...
API_KEY_HASH_SECRET=...
JWT_SECRET=...
ADMIN_TOKEN=...
WEBHOOK_SECRET=...

DEFAULT_OTP_LENGTH=5
DEFAULT_OTP_TTL_SECONDS=300
DEFAULT_MAX_ATTEMPTS=3
DEFAULT_MARKUP_MULTIPLIER=1.35
DEFAULT_MINIMUM_PRICE=0.06
```

## Volume persistente beta

Finche il progetto usa lo store JSON locale, montare un volume persistente:

```text
/app/data
```

Senza volume, tenant, wallet e log OTP vengono persi a ogni redeploy.

## Note sicurezza beta

- Non usare API Key master Openapi.
- Usare token scoped sandbox per i primi test.
- Impostare sempre `ADMIN_TOKEN`, perché protegge `/api/admin/*`.
- La beta attuale e adatta a validazione funzionale, non ancora a produzione commerciale.
