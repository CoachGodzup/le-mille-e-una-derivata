---
name: function-index
description: Index of the project's TypeScript functions, with file, signature and first line of the comment. Use it BEFORE writing a new helper or utility, to find one that already exists, and when a function is needed in a second module, to decide where in the shared library it goes. Also answers "is there already a function that…", "dove sta la funzione che…".
---

# Function index

`scripts/function-index.mjs` reads the source on every run, so the index is never
out of date and there is no generated file to commit. It needs `node_modules`.

```bash
node scripts/function-index.mjs --library       # the shared places: read it all, it is short
node scripts/function-index.mjs arch path       # exported functions that mention any of the words
node scripts/function-index.mjs --all arch      # private ones too
node scripts/function-index.mjs --same-name     # names defined in several files
node scripts/function-index.mjs --verbs         # first words of the names, counted
```

It searches name, comment and path. Comments are partly in Italian: try both
languages (`arch arco`, `save salva`). It does not list class methods, functions
inside other functions, or Python; for `server/app/` use `grep -n "def "`.

## Before writing a function

1. Search by what it does, with two or three synonyms, using `--all`.
2. **An exported one does the job:** import it. Read its body first: the same name
   is not a promise of the same behaviour.
3. **A private one does the job:** move it to the library, as below, and import it
   in both places. Do not copy it.
4. **One almost does the job:** add a parameter only if the callers still say
   something clear. If it needs a flag that switches between two behaviours, they
   are two functions.
5. **Nothing fits:** write it beside the code that uses it, private. It earns a
   place in the library when a second module needs it, not before.

## The library

There is no single `utils` file, on purpose: it would collect unrelated things.
Each place has one subject.

| What the function is about                    | Where                                   |
| --------------------------------------------- | --------------------------------------- |
| DOM, storage, languages, lazy loading, answers | `shared/`, in the module of the subject |
| SVG markup, the same in several rooms         | `game/scene/svg.ts`                     |
| A piece of scenery used by several rooms      | `game/rooms/parts/`, one file per piece |
| Rules of the game, without the page           | `game/campaign/`, `game/progress/`      |
| A reusable interface component                | `design-system/` (read its README)      |

Imports go one way, `game` → `fighter` → `shared`, and ESLint enforces it. Put the
function in the lowest layer that knows the concept; `shared/` never knows about
rooms or duels.

When you move a function there: export it, document it as below, give it a name that is clear outside its old file (skill
`naming`), replace **every** copy, and add a unit test if it holds logic. A
function that draws must give the same markup as before.

## Documenting a function so that it is found

The index shows the first sentence of the `/** … */` comment, and searches it. A
function without one can be found only by its name.

```ts
/**
 * The columns of an arcade, from the center outwards, as x coordinates.
 * For the shape of the arch see {@link pointed}; the rules for drawing a room are
 * in `docs/design/style.md`, section 9.
 */
```

- **First sentence:** what it gives back, in the words somebody would search for. Not
  how it works, and not the name again.
- **Then, only if useful:** the unit of the arguments, the edge case that surprises,
  what it does not do.
- **Links:** `{@link name}` for the function to use together with it or instead of it.
  The editor follows it and renames it with the function; the linked name must be
  declared or imported in the file, otherwise write its path. For a decision, the
  path of the document.
- Do not list callers or copy the signature: the editor and the index show them, and
  a hand-written list goes out of date.
