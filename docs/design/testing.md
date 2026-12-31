# Test

Decisione: **subset rapido in locale, suite completa su GitHub Actions**.

## Perché

I test E2E Playwright avviano Chromium, Vite e FastAPI e saturano la macchina di sviluppo per minuti. La suite completa resta necessaria come cancello autorevole, ma non serve a ogni iterazione locale. La verifica locale privilegia il ciclo di feedback breve; GitHub Actions esegue tutta la matrice senza consumare risorse del PC.

## Locale — subset smoke

```bash
npm run test:local
```

Esegue:

1. `npm run test:api` — tutti i test API/SymPy;
2. `npm run test:unit` — tutti i test unitari TypeScript;
3. `npm run test:e2e:smoke` — solo il progetto `desktop-chromium` con i test taggati `@smoke`.

La suite E2E (`tests/e2e/`: `game.spec.ts` per la partita, `keyboard.spec.ts` per la risposta, `story.spec.ts` per il racconto, `music.spec.ts` per i brani, `performance.spec.ts` per le Fontane, `loading.spec.ts` per i caricamenti lenti, `support.ts` per i gesti comuni) prova il gioco con il backend reale: Playwright avvia `npm run dev` (gioco sulla porta 5173 e API sulla 8000) e aspetta `/api/health`. Le risposte passano quindi dalla verifica SymPy; la verifica di prova (`shared/verify.ts`) è coperta dai test unitari.

**Effetti spenti nei test (20 dicembre 2026).** `playwright.config.ts` chiede `reducedMotion: "reduce"`: acqua, vapore e sabbia disegnano un solo fotogramma e le animazioni CSS si fermano. Nei browser headless il WebGL gira sul processore ed era quasi tutto il costo della suite. Il gioco è lo stesso, senza codice riservato ai test. Il gruppo «effetti» tiene le animazioni accese e controlla che acqua e vapore si disegnino senza errori.

I test API e unitari costano poco e restano completi anche in locale. Il sottoinsieme E2E copre i percorsi critici del feedback e del flusso:

- errore, sintassi e indizio senza blocco, con shake e stato `is-error`;
- completamento della corte con forme equivalenti, stato `is-correct`, apertura della porta;
- nella corte ripresa dopo reload e reset; nella torre completamento dei quattro meccanismi (smoke);
- passaggio al capitolo successivo, schermata semplice, mappa con capitoli chiusi e feedback SymPy sull'errore del prodotto (suite completa).

Comandi utili:

```bash
npm run test:e2e:smoke   # solo E2E smoke (desktop)
npm run test:e2e         # suite E2E completa, desktop + portrait
npm test                 # suite completa, come in CI
```

## GitHub Actions — suite completa

`.github/workflows/ci.yml` gira su `push` verso `main`, su ogni pull request e manualmente. Su `ubuntu-latest`:

1. installa Node 20, Python 3.12 e dipendenze (`npm ci`, `uv sync`);
2. esegue `npm run lint` e `npm run build`;
3. esegue `npm run test:api` e `npm run test:unit`;
4. installa Chromium con dipendenze di sistema;
5. esegue `npm run test:e2e` in due lavori paralleli, uno per progetto (`desktop-chromium`, `portrait-chromium`): in fila supererebbero i 20 minuti;
6. in un terzo lavoro esegue `npm run test:loading` (sezione «Prestazioni di caricamento»);
7. carica `playwright-report/` e `test-results/` come artifact, uno per progetto, anche in caso di fallimento.

Il workflow di deploy Pages resta separato e non esegue i test.

## Regole di manutenzione

- Il subset locale deve restare piccolo: al massimo tre test E2E, con obiettivo sotto i 30 secondi.
- I test `@smoke` sono i percorsi che rompono il gioco se falliscono (feedback, verifica simbolica, avanzamento, porta), non i controlli puramente visivi.
- Quando si aggiunge una modifica critica al gameplay, si tagga un solo test rappresentativo come `@smoke`; la copertura completa resta in CI.
- Se un test smoke diventa lento o instabile, si sposta l'ambito in CI invece di duplicarlo in locale.
- Ogni nuova scritta passa dai cataloghi `content/locales/it.json` ed `en.json` (i testi dei capitoli da `content/campaign.json` e dalla sua traduzione `content/locales/campaign/en.json`). `tests/i18n.test.ts` verifica che le chiavi usate nel client e in `index.html` esistano, che italiano e inglese abbiano le stesse chiavi e gli stessi segnaposto, che la traduzione copra ogni capitolo e meccanismo senza toccarne formule e struttura, e che i dialoghi inglesi restino brevi e senza residui d'italiano. `tests/story.test.ts` resta il gate della storia sui testi italiani; il racconto di prologo e arrivo lo legge da `it.json` (`story`). `node scripts/i18n-gate.mjs` (o `npm run i18n:gate`, che lancia anche `tests/i18n.test.ts`) è il gate dei pezzi persi: segnala testi di campagna mancanti, orfani o rimasti vecchi in inglese dopo una modifica all'italiano; lo usa l'agente `.claude/agents/localizzazione.md` prima di unire o rilasciare. L'E2E `lingua inglese` (`@smoke`) gioca un meccanismo con `?lang=en` e torna all'italiano dal taccuino.
- La suite completa in CI è la fonte di verità: un test verde in locale non sostituisce il risultato del workflow.

## Prestazioni

Decisione del 24 dicembre 2026. I fotogrammi al secondo dipendono dalla macchina
e in CI non c'è la scheda grafica: un limite sul tempo fallirebbe a caso. I test
contano quindi il **lavoro** che il gioco chiede, uguale ovunque.

- **Fontane** (`tests/e2e/performance.spec.ts`), la sala più pesante: disegni
  WebGL e copie su canvas per fotogramma, canvas visibili, animazioni CSS in
  corso, livelli composti. I tetti stanno in `BUDGET`, poco sopra le misure.
  L'acqua non deve disegnare a sala spenta, dietro il libro di Sherazade e, con
  le animazioni ridotte, dopo il primo fotogramma.
- **I tetti si abbassano** quando la sala si alleggerisce; non si alzano per far
  passare una modifica. Fissano la situazione di oggi, che resta da migliorare:
  162 livelli contro i 46 della Corte.
- **Tastierino**: metà dei tasti deve costare meno di 25 ms con tre fontane
  accese (misurati: 2 ms).
- **Verifica di prova** (`tests/verify.test.ts`): 4000 testi casuali, sempre gli
  stessi perché il generatore ha un seme, e le espressioni più costose sotto i
  100 ms.
- Un test di prestazioni nuovo va provato rompendo apposta ciò che protegge.

## Prestazioni di caricamento

Decision of 27 December 2026. `npm run test:loading` opens four pages on the
phone that Lighthouse simulates (slow 4G, processor four times slower) and takes
Google's **Core Web Vitals**, plus the weight of the page. It uses Playwright,
already in the project, so there is no new dependency.

| Measure   | Meaning                                                                                 | Good for Google | Measured                                       | Limit               |
| --------- | --------------------------------------------------------------------------------------- | --------------- | ---------------------------------------------- | ------------------- |
| `lcp`     | Largest Contentful Paint: the main content is on screen                                 | 2.5 s           | prologue 1.5–1.8 s, kitchen 2.1, rooms 4.0–4.1 | 3 s, others 5       |
| `inp`     | Interaction to Next Paint: the slowest answer to a touch                                | 200 ms          | rooms 140–210 ms, prologue 190–500             | 500 ms              |
| `cls`     | Cumulative Layout Shift: how much the page moves by itself                              | 0.1             | 0.03 at most                                   | 0.1                 |
| `codeKB`  | compressed JS and CSS before the loading book closes (in the prologue: before it opens) |                 | 118 KB, prologue 75                            | 160, prologue 100   |
| `totalKB` | everything downloaded once the page is at rest                                          |                 | 768–821 KB, prologue 671                       | 1000, prologue 1100 |

- **The limits are a warning, not a certificate**: they are wide because CI is
  slower than a laptop (with a processor ten times slower everything still
  passes). The weights are the same on every machine, so they are the tightest
  and the first to notice a small mistake.
- If a limit is exceeded, first look for what has started loading too early
  (`loading.md`). Raise it only for something the player really gets, and update
  the table.
- In the prologue the page is at rest without MathLive, which arrives only in
  the room (`loading.md`); in the rooms the test waits for it.
- INP needs touches, so the test plays: it enters, opens a mechanism, writes and
  checks an answer; in the prologue it turns a page.
- Google's thresholds are for the visits of real people, most of them on faster
  connections: here they are a reference, not the goal.
- It measures the **build**, compressed as it is online: the development server
  sends hundreds of separate files. That is why it has its own configuration
  (`playwright.loading.config.ts`) and its own CI job.
- A failed test is repeated once: a slower page fails twice. Keep the computer
  awake (`caffeinate -i npm run test:loading` on a Mac): if it goes to sleep the
  test fails by timeout.

What the player sees while something is late (code of the room, MathLive, duel,
plates, a file that never arrives, data saver) is in `tests/e2e/loading.spec.ts`.
There the files are held back on purpose, so the result does not depend on time.

## Qualità del codice

Decisioni del 23 dicembre 2026.

- **Prettier** decide il formato, **ESLint** (versione 10) tutto il resto. Le
  regole stanno in `eslint.config.js`: `typescript-eslint` nelle versioni
  `strictTypeChecked` e `stylisticTypeChecked`, più `eslint-plugin-import-x`
  per ordine degli import, cicli e confini fra cartelle. La configurazione
  airbnb è stata scartata: è ferma al 2021 e supporta solo ESLint 7 e 8.
- **Confini**: `game` → `fighter` → `shared`, mai al contrario. Li controlla
  `import-x/no-restricted-paths`.
- **`noUncheckedIndexedAccess`** è acceso: leggere da un array o da un
  dizionario può dare `undefined`, e il compilatore obbliga a gestirlo.
- **I dati letti da `localStorage` si dichiarano `unknown`** e si controllano
  campo per campo. Con un tipo ottimista ESLint giudica superfluo il controllo
  e `--fix` lo toglie.
- **L'ordine dei CSS** sta in `game/styles/index.css`, non negli import dei
  moduli: riordinarli non deve cambiare l'aspetto del gioco.
- **Hook di pre-commit**: `.githooks/pre-commit` controlla con Prettier ed
  ESLint i soli file del commit, senza modificarli. È un hook di git senza
  Husky né lint-staged: `npm install` lo attiva con `core.hooksPath`. Se un file è
  aggiunto solo in parte, viene controllata la versione su disco. La CI ripete i controlli su tutto.

## Types

Decisions of 30 December 2026.

- **The compiler and ESLint enforce the types, not a library.** The agent
  `.claude/agents/type-smith.md` designs them: unions instead of `string`, no
  impossible states, `unknown` at the borders, no unproven casts.
- **`game/types/` holds the shared vocabulary**: closed lists of values, the
  types that come from them and their guards, one file per subject. A type goes
  there when at least two folders use it; the options and events of a single
  module stay beside it. A folder with every type would become a store that
  everything imports, far from the code that explains each type. It contains no
  logic, and ESLint lets it import only `shared/` and `fighter/`. Generic guards
  for unknown data are in `shared/guards.ts`.
- **The two JSON files of the contents are cast once and proved by a test.** The
  compiler reads their strings as `string`. `tests/content-types.test.ts` checks
  `campaign.json` (in both languages), the dialogues of the catalogs and
  `fighter.json` against the same lists the types come from.
  `tests/scene-types.test.ts` holds the values that must not compile.
- **The commit hook stops new casts, CI only warns.** The hook runs ESLint with
  `eslint.commit.config.js`: the project's rules plus `no-unsafe-type-assertion`.
  `npm run lint` keeps `eslint.config.js`, and CI runs `npm run lint:casts` as a
  warning that never fails, so an urgent commit made with `--no-verify` is still
  published. The warning is needed because two branches can each accept one cast
  in the same file: git merges the two identical counts without a conflict.
  The hook also stops a commit while `accepted-casts.json` has unstaged changes,
  because ESLint reads it from disk.
- **The 39 casts of that day are accepted**, counted file by file in
  `.githooks/accepted-casts.json`. One more in a file stops the commit. When a
  cast is removed, `npm run lint:casts:prune` lowers the count, and the hook
  asks for it; when a new one cannot be avoided, `npm run lint:casts:accept`
  adds it, and the change shows in the pull request. `npm run lint:casts` checks
  every file. Tests are left out: there a wrong cast is a failing test.
- **No schema library for now.** The borders are few and small (the two
  answers of the API, the data in `localStorage`) and are checked by hand.
- **Valibot is the candidate** when nested data arrives from outside, as the
  teacher panel will need. Weight of the same two-field check, bundled with
  esbuild, minified and gzipped, against an entry of 37 KB:

  | Library      | Weight |
  | ------------ | -----: |
  | Valibot 1.6  | 1.3 KB |
  | Zod Mini 4.6 | 4.8 KB |
  | Zod 4.6      |  25 KB |
  | Effect 4.2   | 107 KB |
  | ArkType 3.0  | 129 KB |

- **Effect was rejected.** It is a way of writing the whole program (errors,
  concurrency, dependencies), not a tool for types: besides the weight, every
  module would have to change style.

## Clean code and duplicates

Decisions of 31 December 2026.

- **A reviewer, not a gate.** The agent `.claude/agents/clean-code.md` reports and
  changes nothing. Neither CI nor the commit hook counts duplicates: a tool finds
  the same text, and only a reader can tell whether it is the same knowledge.
- **Functional style is preferred**: chains of methods, pure functions with a
  unit test each, effects kept at the edge. A shared function has a comment: its
  first sentence is what the function index shows and searches, and `{@link …}`
  points to the related ones. Loops stay where they are clearer and
  in code that runs on every frame.
- **jscpd is not a dependency.** The skill `find-duplicates` runs it through `npx`
  at a fixed version, with its settings beside the skill. It compares the branch
  with `pre-release` and shows only the new copies. SVG and HTML are left out,
  because they repeat by nature.
- **The function index is not a file.** `scripts/function-index.mjs` reads the
  source on every run: a committed list would go out of date and cause conflicts
  between branches. `--same-name` finds what jscpd cannot, the same helper written
  twice in different words.
- **The library is several places, each with one subject** (`shared/`,
  `game/scene/svg.ts`, `game/rooms/parts/`), not one `utils` file. A function moves
  there when a second module needs it.

## Copertura

Decisione del 23 dicembre 2026. `npm run test:coverage` (o `make copertura`)
misura la copertura con Vitest (V8) per TypeScript e con `pytest-cov` per il
server; i report HTML finiscono in `coverage/web` e `coverage/server`.

- Il report comprende **tutti** i file, anche quelli senza test unitari. Il
  totale del frontend è basso (circa 11% all'inizio) perché scene, dialoghi e
  pagina li provano i test E2E, che qui non contano.
- Le **soglie** valgono solo per la logica: motore di Derivator, verifica di
  prova, scelta dei brani e, nel gioco, `campaign/`, `progress/`, `network/` e
  `verification/` in `vitest.config.ts`; tutto il server (85%) in
  `server/pyproject.toml`. Sotto soglia la CI fallisce.
- Quando della logica esce da un modulo di interfaccia si scrivono i suoi test
  e la si aggiunge alle soglie. Le soglie si alzano, non si abbassano per far
  passare una modifica.
