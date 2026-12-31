---
name: find-duplicates
description: Find duplicated code with jscpd and the function index, tell real duplication from look-alikes, and say where the shared version goes. Use it before opening a pull request that adds code, during a clean-code review, or when the user asks about duplicates, copy-paste, DRY, "codice duplicato", "doppioni". Reports by default; removes duplicates only when asked.
---

# Find duplicates

Two tools, because each misses what the other finds: **jscpd** compares the text,
the **function index** finds the same idea written twice under the same name.
jscpd runs through `npx` at a fixed version and is not a dependency of the project.

## 1. Run

From the root of the repository. What this branch adds, uncommitted work included:

```bash
git fetch -q origin pre-release
npx --yes jscpd@5.5.0 --config .claude/skills/find-duplicates/jscpd.json --no-colors \
  --baseline-from-ref "$(git merge-base HEAD origin/pre-release)" --new-only \
  game fighter shared design-system server/app scripts
```

The whole project: the same command without the `--baseline-from-ref … --new-only`
line. Then, in both cases:

```bash
node scripts/function-index.mjs --same-name
```

For code that was copied and then renamed, add `--ignore-identifiers
--ignore-literals` to the branch command. On the whole project that gives well over
a hundred results, mostly lists of data and CSS that only look alike: do not report
them in bulk.

Do not use `--changed` or `--update-baseline`: they write a file into the repository.
The configuration leaves out SVG, HTML, imports, stories and themes, which repeat by
nature. Tests are left out too: there a little repetition is easier to read.

## 2. Judge

A tool finds the same text. Duplication is the same **knowledge**: open both places
and ask, *if this rule changes, must both change?*

- **Yes:** real duplicate. Report it.
- **No:** a coincidence. Two rooms may draw a similar arch today and differ
  tomorrow. Leave it, and do not join them with a function full of flags.
- **Two short copies:** usually fine. With three, or when a bug fixed in one would
  stay in the other, extract.

Not duplicates here: `background()`, `floor()`, `walls()` in each room (the same role
in different drawings), the content of `content/`, attack and character tables.

Always worth reporting: exercise data repeated in the client, a rule of verification,
score or saving written twice, a private copy of something in the library.

## 3. Say where it goes

Follow the table in the skill `function-index`. For CSS: a custom property or a
common class in `game/styles/`, keeping the order in `game/styles/index.css`. For
`server/`: report only, the user writes that code.

## 4. Report

For each real duplicate, most costly first: both places as `file:line`, the knowledge
they share, what goes wrong if only one changes, and the name and file of the shared
version. Then one line on what you dismissed and why. If the tools found nothing,
say so, with the command you ran.

If you were asked to remove them: one duplicate at a time, every copy replaced, then
`npx tsc --noEmit`, `npx eslint` on the files touched and `npx vitest run`. Behaviour
and markup stay the same.
