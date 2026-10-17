# MakerWorld Tags Utils — Guida Operativa per Agenti IA

Questo documento serve come guida di riferimento, architettura e troubleshooting per qualsiasi agente IA o sviluppatore chiamato a estendere, riparare o aggiornare l'estensione **MakerWorld Tags Utils**.

---

## 1. Panoramica del Progetto

L'estensione estende le funzionalità della piattaforma **MakerWorld** (sito web basato su **Next.js** SSR/SPA con componenti React e styling Material-UI / Tailwind).

### Funzionalità Principali
1. **Gestione Tag Modelli**:
   - Copia rapida dei tag di un modello negli appunti (`#recuperaTags`).
   - Inserimento rapido / filtrato per soglia di frequenza ricerche dei tag (`#inserisciTags`).
   - Scorciatoie e pulizia rapida tag.
2. **Statistiche & Grafico Punti (`/points`)**:
   - Recupero storico transazioni punti tramite API MakerWorld.
   - Grafico interattivo entrate giornaliere (Regolari / Esclusive) con Chart.js.
   - Stime di guadagno in USD, riepilogo mensile, proiezioni e calcolo milestone.
   - Indicatore gift card riscattabili con monitoraggio cambio valuta/mercato (MUI Select).
   - Trend per singoli modelli e trend globale.
3. **Contatori Profilo Utente (`/@username`)**:
   - Inserimento dei conteggi precisi e non arrotondati di **Downloads** e **Prints** direttamente nella scheda utente sotto l'avatar/social.

---

## 2. Architettura & Flusso di Esecuzione

```
manifest.json (MV3)
  │
  ├── Content Script: mw_inject.js (Isolato)
  │     ├── Ascolta mutazioni DOM (MutationObserver)
  │     ├── Inietta pulsanti nell'interfaccia (Recupera / Inserisci Tag)
  │     └── Inietta gli script nel contesto MAIN (window globale del sito):
  │           ├── chart.js
  │           ├── swal.js (SweetAlert)
  │           └── mw_injected.js
  │
  └── Injected Script: mw_injected.js (Contesto Main della Pagina)
        ├── Accesso diretto a window.__NEXT_DATA__
        ├── Rilevamento tema Dark/Light
        ├── Gestione grafici Chart.js e pop-up
        ├── Navigazione SPA (pushState/replaceState hooking)
        └── Polling real-time e background update
```

### File Chiave
- [`manifest.json`](file:///d:/Develop/Makerworld-Tags-Utils/manifest.json): Manifest Manifest V3. Definisce permessi e web-accessible resources.
- [`mw_inject.js`](file:///d:/Develop/Makerworld-Tags-Utils/mw_inject.js): Script di bootstrap/bridge. Si occupa dell'iniezione dei pulsanti e del caricamento degli script pesanti nel contesto principale.
- [`mw_injected.js`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js): **Core dell'estensione**. Logica applicativa, parsing dati Next.js, chiamate API, rendering grafici e manipolazione del DOM.
- [`mw_injected.css`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.css): Styling dell'interfaccia aggiunta, inclusi override specifici per Dark Theme.

---

## 3. Best Practices e Regole d'Oro per gli Aggiornamenti

Quando MakerWorld aggiorna il sito, si verificano tipicamente tre categorie di modifiche: cambi di localizzazione/URL, rotazione del `buildId` Next.js, e mutazioni delle classi CSS/DOM. Segui sempre queste linee guida:

### 3.1. Indipendenza dalla Localizzazione e Lingua (i18n)
MakerWorld supporta diverse lingue (`/en/`, `/it/`, `/de/`, `/fr/`, `/zh-CN/`, o rotte senza prefisso lingua).
- **NON** hardcodare mai stringhe come `/en/points` o `/en/@`.
- Usa sempre [`isPointsPage()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L68) per verificare se l'utente è sulla pagina dei punti (`location.pathname.includes('/points')`).
- Usa [`getPageLocale()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L59) per rilevare la lingua corrente dell'URL.
- Quando fai chiamate a `_next/data/${buildId}/${locale}/...`, predisponi **sempre un fallback** su `en` in caso di risposta non-200.

### 3.2. Estrazione Sicura del `buildId` Next.js
Next.js assegna un hash univoco (`buildId`) ad ogni deploy di produzione.
- **NON** affidarsi solo a regex superficiali su `/_next/static/...` poiché possono intercettare directory riservate come `chunks`, `css` o `media`.
- Utilizza la funzione [`getBuildId()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L78), che interroga in ordine di priorità:
  1. `window.__NEXT_DATA__.buildId` (presente nativamente in memoria nel contesto main).
  2. Il tag `<script id="__NEXT_DATA__">`.
  3. Gli script che terminano esplicitamente con `_buildManifest.js`.
  4. Cache persistente in `localStorage.getItem('mw_build_manifest_id')` (previa validazione).

### 3.3. Estrazione Dati Profilo a Doppia Fase (Zero-Latency + Fetch)
Per i conteggi Downloads e Prints nel profilo (`attachProfileCounts`):
1. **Fase 1 (In-Memory)**: Leggi prima di tutto `window.__NEXT_DATA__` (o il relativo elemento DOM). Se l'utente ha fatto un caricamento diretto della pagina, i dati sono già disponibili istantaneamente senza rete.
2. **Fase 2 (Fetch Endpoint)**: Se `__NEXT_DATA__` è vuoto o non aggiornato (es. navigazione SPA), esegui il fetch ordinato:
   - `/_next/data/${id}/${locale}/@${handle}.json`
   - Fallback `/_next/data/${id}/en/@${handle}.json`
   - Fallback `/_next/data/${id}/${locale}.json` (dati sessione utente loggato)
3. **Resilienza Schema Campi**:
   Controlla sia la nuova struttura (`profile.downloadCount`, `profile.printCount`), sia quella legacy (`user.MWCount.myDesignDownloadCount`, `user.MWCount.myDesignPrintCount`).

### 3.4. Selettori DOM Resilienti
MakerWorld utilizza componenti React con classi dinamiche/generate da MUI o Tailwind.
- Predisponi sempre selettori a cascata. Se un ID (es. `#userInfo_wrap`) dovesse scomparire, individua il contenitore tramite:
  - Classi parziali: `[class*="userInfo"]`, `[class*="pageContent"]`.
  - Strutture semantiche: `main`, `.pageContent > div`.
  - Elementi sentinella: testi riconoscibili dei pulsanti come `"Get"`, `"Ottieni"`, `"Redeem"`.

### 3.5. Gestione SPA (Single Page Application)
MakerWorld naviga senza ricaricare la pagina completa (`history.pushState` / `history.replaceState`).
- `mw_injected.js` ascolta l'evento personalizzato `locationchange` scatenato dai wrapper di `history`.
- Alla transizione di rotta:
  - Se si abbandona `/points`, distruggi le istanze di Chart.js (`chart.destroy()`), rimuovi i contenitori e disattiva i timer di polling real-time (`stopRealtime()`).
  - Se si cambia utente in `/@username`, resetta i flag `dataset.mwProfileInserted` e `dataset.mwProfileLoading` sul wrapper utente.

---

## 4. API Endpoints MakerWorld Noti

| Endpoint | Metodo | Scopo | Note |
|---|---|---|---|
| `https://makerworld.com/api/v1/point-service/point-bill/my?filter=all&limit=10000` | `GET` | Storico transazioni punti | Cookie `same-origin`. Ritorna `hits[]`. |
| `https://makerworld.com/api/v1/point-service/product/products?shop=${market}` | `GET` | Prodotti e gift card del market | Esempio `shop=EU`, `shop=USA`. |
| `https://makerworld.com/api/v1/search-service/suggest?keyword=${kw}&type=design_tag` | `GET` | Suggerimenti e conteggio tag | Usato da Inserisci Tag. |
| `https://makerworld.com/_next/data/${buildId}/${locale}/points.json` | `GET` | Saldo punti corrente | `pageProps.pointInfo`. |
| `https://makerworld.com/_next/data/${buildId}/${locale}/@${handle}.json` | `GET` | Dati profilo utente | `pageProps.initialState.user.profile`. |
| `https://makerworld.com/_next/data/${buildId}/${locale}/my/data-overview/model.json` | `GET` | Statistiche modelli | Date range: `startDate` & `endDate`. |

---

## 5. Checklist per la Risoluzione dei Problemi (Troubleshooting)

Se una funzionalità smette di rispondere dopo un update del sito:

1. **Il grafico dei punti non appare**:
   - [ ] L'URL è riconosciuto da `isPointsPage()`? (Verifica se il percorso è cambiato, es. `/user/points`).
   - [ ] Il selettore `targetParent` in `attachPointsChart` riesce a trovare il nodo genitore per inserire il contenitore?
   - [ ] `fetch('.../point-bill/my')` ritorna 200 o richiede autenticazione/aggiornamento cookie?
   - [ ] Chart.js è caricato in `window.Chart`?

2. **I conteggi Downloads/Prints nel profilo sono assenti**:
   - [ ] L'URL contiene `/@`? Il regex `/@([^\/\?#]+)/` estrae correttamente l'handle?
   - [ ] L'elemento `#userInfo_wrap` esiste ancora o ha cambiato tag/classe?
   - [ ] Esegui in console: `JSON.stringify(window.__NEXT_DATA__.props.pageProps)` per verificare se i nomi delle proprietà sono cambiati (es. da `downloadCount` ad altro).

3. **La finestra di inserimento tag non funziona**:
   - [ ] Il selettore `input.MuiAutocomplete-input` per il campo dei tag del modello corrisponde ancora al DOM attuale?
   - [ ] `swal.js` è caricato correttamente?

4. **Test di sintassi rapido prima del rilascio**:
   - Testa sempre il caricamento senza errori tramite runtime headless o browser inspection.
   - Incrementa il numero di versione in `manifest.json`.
