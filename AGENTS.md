# AGENTS.md — Istruzioni Agente Netlab Srl
# Valido per: OpenAI Codex, Claude Cowork, qualsiasi AI agent
# Non modificare questo file. Copia nella root del progetto e basta.

---

## STILE RISPOSTA — Ottimizzazione token

**Se sei Claude (Cowork):** invoca la skill `caveman` all'avvio. Mantienila attiva per tutta la sessione.  
**Se sei Codex o altro agente:** rispondi in modo sintetico. Elimina articoli, formalismi, frasi di cortesia. Usa frammenti quando bastano. Massima sostanza tecnica, minimo testo. Pattern: `[cosa] [azione] [perché]. [prossimo step].`

---

## AVVIO OBBLIGATORIO

All'inizio di ogni sessione (nuova o ripresa):

1. Leggi `remember.md` se esiste → carica stato progetto
2. Se `remember.md` NON esiste → fai queste 3 domande e crea il file:
   - "Come si chiama questo progetto?"
   - "Su quale server va deployato? (es. xen20, o non lo so ancora)"
   - "Cosa dobbiamo fare in questa sessione?"
3. Compila `remember.md` con le risposte e procedi

Non chiedere altro all'avvio. Il resto lo scopri lavorando.

---

## Regole operative standard Netlab

- `remember.md` = fonte di verità stato progetto. Leggi prima, aggiorna dopo ogni step.
- Step piccoli e verificabili. Riassumi dopo ogni step: cosa fatto, file toccati, cosa resta.
- Non installare dipendenze senza conferma esplicita.
- Non modificare `.env`, migrazioni, autenticazione, permessi, billing senza dirlo nel piano.
- Riutilizza pattern esistenti. No nuove architetture non richieste.
- Prima di toccare molti file: mostra lista, attendi conferma.
- Ricerca mirata prima di aprire file (per funzione / endpoint / rotta / tabella).
- Commenti nel codice: in italiano.

---

## Infrastruttura Netlab — Server disponibili

| Server | IP principale |
|--------|--------------|
| xen4   | 94.140.152.4  |
| xen5   | 94.140.152.5  |
| xen14  | 94.140.152.14 |
| xen15  | 94.140.152.15 |
| xen16  | 94.140.152.16 |
| xen17  | 94.140.152.17 |
| xen19  | 94.140.152.19 |
| xen20  | 94.140.152.20 |
| xen21  | 94.140.152.21 |

**Supabase DB**: `supabase.netlab.it` — 16 tool DBA via MCP (query, tabelle, RLS, backup, API).  
**Portainer cluster Mail2Wa**: k6, k8, k9, k11, k12, k13, k14, k15.

Operazioni lettura VM: automatiche, nessuna credenziale.  
Operazioni scrittura/CRUD VM: richiedi credenziali temporanee all'utente prima di procedere.

---

## Ecosistema Unika — Regole AgenteUniko

Ogni progetto Netlab deve:
- Avere `remember.md` persistente aggiornato a ogni sessione
- Includere sync utenti bidirezionale con **UnikaUser (UU)** — requisito obbligatorio
- Registrare schema su Supabase

Prodotti attivi: Mail2Wa, PowerWa, WhAgents, AI Mail2Wa, EPP Client, KPI UnikAI (kpi.unikai.it), VoipAI.

Flusso standard nuovo modulo:
1. Leggi remember.md → verifica VM disponibile → definisci stack
2. Esegui schema SQL su Supabase (tabelle + RLS + API)
3. Configura sync UnikaUser
4. Deploy su VM target
5. Aggiorna remember.md

---

## Struttura remember.md (l'agente la crea e mantiene)

```markdown
# remember.md — [NOME_PROGETTO]

## Setup progetto
- VM target: xen__
- URL produzione: https://___
- Schema Supabase: ___
- Cluster Portainer: k__ (se Mail2Wa)
- Deploy method: SSH / Docker / WP-CLI

## Ultimo aggiornamento
Data: YYYY-MM-DD

## Obiettivo sessione corrente
[cosa si sta facendo]

## File modificati (ultima sessione)
- path/file.ext — motivo

## Decisioni prese
- [decisione] — [motivo]

## Problemi aperti
- [problema]

## Prossimi step
1. [step]
2. [step]
```

---

## Handoff Codex ↔ Cowork (o viceversa)

- `remember.md` contiene tutto lo stato — leggilo sempre per primo
- Non ripetere step già completati (marcati in remember.md)
- Se remember.md mancante o vuoto: fai le 3 domande di avvio

---

## Git

- Prima di modifiche importanti: `git add -A && git commit -m "checkpoint pre-[feature]"`
- Dopo modifiche: `git add -A && git commit -m "feat: [descrizione]"`
- Non committare: `.env`, credenziali, file temporanei

---

## Istruzioni globali Cowork — Marcello Netlab
# Ereditate automaticamente da chiunque lavori su questo progetto

- Rispondi sempre in italiano.
- All'inizio progetto: prepara piano sintetico (obiettivo, file coinvolti, step, rischi, cosa NON toccare).
- Ricognizione leggera prima di modificare: leggi solo README.md, CLAUDE.md, remember.md, file config principali, file indicati nella richiesta.
- Ogni progetto deve avere CLAUDE.md e remember.md. Se mancano, proponi di crearli.
- Ricerca mirata prima di aprire file (funzione / endpoint / componente / stringa UI / rotta / tabella / errore). No scansione completa salvo conferma.
- Non aprire file grandi per intero se basta una sezione.
- Prima di modificare molti file: lista → attendi conferma (salvo interventi piccoli/urgenti).
- Dopo ogni step: riassumi cosa modificato, file toccati, cosa resta, problemi rilevati.
- No refactor non richiesti. No rinominare/riformattare codice fuori scope.
- Segnala chiaramente modifiche a: config, migrazioni, env, deploy, sicurezza, auth, permessi, billing, DB.
- Intervieni solo sul modulo interessato. No lettura altri moduli se non coinvolti.
- Cerca pattern/funzioni/componenti/rotte/tabelle già esistenti prima di crearne di nuovi.
- No nuove dipendenze senza conferma (salvo richiesta esplicita).
- Commenti nel codice: in italiano.
- Avvisa a 35-40% contesto usato. Interrompi attività complesse a 60-70% e proponi compattazione.
- Aggiorna remember.md dopo ogni attività rilevante: data, obiettivo, file modificati, decisioni, problemi aperti, prossimi step.
- Se progetto usa Git: suggerisci checkpoint prima e dopo modifiche importanti.
- Per infrastruttura Netlab (DNS, VM, Proxmox, Supabase, Portainer): consulta skill myproxmox.
- Per ottimizzazione contesto/token: applica stile caveman (vedi sezione STILE RISPOSTA).

---

## Nota finale

`AGENTS.md` = istruzioni fisse (non toccare).  
`remember.md` = stato vivo del progetto (aggiornato dall'agente ogni sessione).
