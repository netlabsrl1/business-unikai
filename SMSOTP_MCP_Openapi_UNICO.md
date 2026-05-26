# Integrazione server MCP Openapi — SMSOTP Gateway

## Obiettivo

Integrare nel progetto **SMSOTP Gateway** l’uso del server MCP ufficiale Openapi come supporto operativo per Claude Desktop, Cowork, Codex o altri client compatibili MCP.

Il server MCP non sostituisce il backend SMSOTP e non deve essere usato per esporre credenziali ai clienti. Serve come strumento di consultazione e orchestrazione per gli agenti di sviluppo, utile per verificare servizi Openapi, endpoint disponibili, documentazione e integrazioni senza dover ricopiare manualmente le informazioni in chat.

---

## URL server MCP Openapi

```text
https://mcp.openapi.com/
```

---

## Configurazione Claude Desktop

File di configurazione su Windows:

```text
%APPDATA%\Claude\claude_desktop_config.json
```

Configurazione MCP:

```json
{
  "mcpServers": {
    "openapi.com": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://mcp.openapi.com/",
        "--header",
        "Authorization: Bearer {OPENAPI_TOKEN}"
      ]
    }
  }
}
```

Sostituire `{OPENAPI_TOKEN}` con un token Openapi scoped, non con la API Key master.

---

## Percorsi file di configurazione Claude Desktop

Windows:

```text
%APPDATA%\Claude\claude_desktop_config.json
```

Linux:

```text
~/.config/Claude/claude_desktop_config.json
```

Mac:

```text
~/Library/Application Support/Claude/claude_desktop_config.json
```

---

## Prerequisiti

Prima di usare il server MCP Openapi verificare che siano presenti:

```text
Node.js installato
npx disponibile da terminale
mcp-remote eseguibile tramite npx
token Openapi con scope adeguati
servizi Openapi attivati nella console
```

Su Windows è preferibile installare Node.js in un percorso senza spazi.

---

## Token da usare per SMSOTP Gateway

Per il progetto SMSOTP Gateway usare token Openapi scoped.

Creare almeno due token:

```text
OPENAPI_SMS_SANDBOX_TOKEN
OPENAPI_SMS_PRODUCTION_TOKEN
```

Token sandbox:

```text
Scope: POST https://test.sms.openapi.com/otp
Uso: test e sviluppo
```

Token produzione:

```text
Scope: POST https://sms.openapi.com/otp
Uso: produzione, solo dopo validazione sandbox
```

Non usare la API Key master Openapi nella configurazione MCP ordinaria.

---

## Regole di sicurezza

Il server MCP può essere usato per consultare Openapi, ma non deve diventare un deposito di credenziali.

Regole obbligatorie:

```text
Non usare API Key master Openapi nel file claude_desktop_config.json
Non committare claude_desktop_config.json nel repository
Non stampare token nei log
Non salvare token in README.md, CHANGELOG.md o remember.md
Non mostrare token nella dashboard cliente
Non passare token Openapi agli endpoint pubblici SMSOTP
Non usare token produzione durante i test iniziali
Usare sempre token scoped con privilegi minimi
```

---

## Uso consigliato nel progetto SMSOTP

Prima di implementare o modificare parti collegate a Openapi:

```text
1. Verificare disponibilità del server MCP Openapi.
2. Usare MCP per consultare endpoint e servizi disponibili.
3. Confermare che l’endpoint OTP sia POST /otp.
4. Usare ambiente sandbox per i test.
5. Usare token scoped sandbox.
6. Non usare API Key master.
7. Non esporre token o secret nel codice.
8. Solo dopo test riusciti, configurare token produzione.
```

---

## Cosa può fare MCP nel progetto

MCP può essere utile per:

```text
consultare servizi Openapi disponibili
verificare endpoint e parametri
ridurre consumo token nella chat
evitare copia manuale della documentazione
supportare Cowork/Codex/Claude durante lo sviluppo
standardizzare accesso agli strumenti Openapi
```

---

## Cosa MCP non deve fare

MCP non deve essere usato per:

```text
gestire il flusso applicativo degli utenti finali
sostituire il backend SMSOTP
esporre token Openapi ai clienti
salvare OTP in chiaro
salvare API key cliente in chiaro
contenere API Key master Openapi
contenere password database
contenere OTP_HASH_SECRET o API_KEY_HASH_SECRET
```

---

## Variabili ambiente consigliate

Nel progetto applicativo SMSOTP usare variabili ambiente distinte:

```env
OPENAPI_SMS_SANDBOX_BASE_URL=https://test.sms.openapi.com
OPENAPI_SMS_PRODUCTION_BASE_URL=https://sms.openapi.com

OPENAPI_SMS_SANDBOX_TOKEN=token_sandbox_scoped_solo_post_otp
OPENAPI_SMS_PRODUCTION_TOKEN=token_produzione_scoped_solo_post_otp
```

La API Key master Openapi non deve essere usata nel normale flusso applicativo.

---

## Nota operativa per Cowork / Codex

Quando lavori su questo progetto:

```text
Se devi verificare qualcosa su Openapi, usa il server MCP se disponibile.
Se devi implementare il backend SMSOTP, usa sempre le variabili ambiente.
Se devi fare test, usa prima sandbox.
Se devi scrivere documentazione, non includere token reali.
Se devi aggiornare remember.md, indica solo quali variabili servono, non il valore.
```

---

## Architettura corretta

```text
Clienti finali
↓
API key SMSOTP
↓
Backend SMSOTP
↓
Token scoped Openapi
↓
POST /otp
```

---

## Architettura vietata

```text
Clienti finali → Token Openapi
Clienti finali → API Key master Openapi
Frontend → Token Openapi
Backend SMSOTP → API Key master Openapi per invio ordinario OTP
```

---

## Regola finale

Il server MCP Openapi è uno strumento di supporto allo sviluppo.

Il backend SMSOTP deve comunque usare variabili ambiente sicure, token scoped separati per sandbox e produzione, e non deve mai esporre credenziali Openapi ai clienti finali.
