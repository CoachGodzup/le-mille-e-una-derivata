---
name: naming
description: Choose or judge the name of a variable, function, type, file or CSS class, in the words this project already uses. Use it when introducing a name that others will read, when renaming, when a review doubts a name, or when the user asks "come la chiamo", "how should I call this". Gives one recommended name with the reason.
---

# Naming

A good name says what the thing is **for**, so the reader does not have to open it.
Names are in English, whatever the language around them.

## Method

1. Say in one sentence what the thing is or does, without the code. If the sentence
   needs "and", split the thing before naming it.
2. Take the key words from the sentence, and check the words already in use:

   ```bash
   node scripts/function-index.mjs --all <word> <synonym>
   node scripts/function-index.mjs --verbs
   git grep -nwi "<word>" -- '*.ts' '*.css'
   ```

   One word for one concept: use the existing word, and do not give it a second meaning.
3. Try the name where it is **used**, not where it is declared. Drop every word the
   type, module or parameter already says: `store.load(room)`, not
   `store.loadRoomFromStore(room)`.
4. Give **one** name and the reason. Add a second only if the choice depends on
   something you do not know.

## The words of this project

| Concept                               | Word                   | Not                      |
| ------------------------------------- | ---------------------- | ------------------------ |
| Illustrated place, one per chapter    | `room`                 | sala, level, stage       |
| The step of the story it belongs to   | `chapter`              | level                    |
| A thing to restart with a derivative  | `mechanism`            | puzzle piece, device     |
| The drawing of a room                 | `scene`                | view, canvas             |
| What the player has solved            | `progress`             | state, status            |
| The Vizier's page found in a room     | `inscription`          | note, page               |
| What the player types                 | `answer`               | input, solution          |
| The two sides of the duel             | `thief`, `vizier`      | player, enemy            |

`level` already means the difficulty of the duel. The content and the public URL
parameters keep their Italian values (`racconto`, `?stanza=`): do not translate them.

## Verbs

| Verb              | Promise                                                      |
| ----------------- | ------------------------------------------------------------ |
| `mount…`          | connects a part of the page to its elements, once            |
| `render…`         | writes the current state into the page, can be repeated      |
| `show…`, `open…`  | makes something appear that the player will close            |
| `create…`         | builds and returns something new                             |
| `parse…`          | `unknown` or text in, checked value out                      |
| `read…`, `save…`  | storage or an input field, at once                           |
| `load…`           | arrives later, returns a promise (`ProgressStore.load` is an old exception) |
| `is…`, `has…`     | true or false, and changes nothing                           |

A function that draws SVG and returns the markup is named after the thing, without a
verb: `arch()`, `lantern()`, `portalFrame()`.

## Rules

- **Length follows scope.** `x`, `y`, `r`, `cx`, `i`, `d` are right for coordinates and
  short loops, and in SVG drawing. An exported name is made of whole words.
- **Units in the name** when the type does not say them: `fadeMs`, `delaySeconds`.
- **Booleans** read as a statement and are positive: `isOpen`, not `notClosed`.
- **Collections** are plural; a map says both sides: `linesByRoom`.
- **Empty words** (`data`, `info`, `manager`, `helper`, `utils`, `handle`, `process`,
  `tmp`) are a sign that step 1 was skipped.
- **No type in the name**: `rooms`, not `roomArray`.
- **Side effects show**: a `get…` or `is…` that saves is a wrong name or a wrong function.
- **Constants** fixed in the source are `UPPER_CASE`; a value worked out inside a
  function is not. Files are `kebab-case.ts`, types `PascalCase`, CSS classes
  `kebab-case`, in a room with its prefix (`hm-`, `os-`).

## Renaming

Rename only what you were asked about or are already rewriting: Italian names go away
that way, not all at once. Before renaming, look for the name as **text** too (CSS,
HTML, tests, `content/`). Never rename keys saved in `localStorage`, URL parameters,
ids in `content/` or fields of the API: old saves and links must keep working.
