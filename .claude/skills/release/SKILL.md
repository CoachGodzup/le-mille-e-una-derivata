---
name: release
description: Release a new version of Le Mille e Una Derivata (semver bump, merge of the pull request into main, GitHub Pages deploy, annotated tag, GitHub Release). Use when the user asks to release, cut a version, tag, or "rilascia una nuova versione". Runs scripts/release.sh, which does every mechanical step and its checks.
---

# Release

Everything mechanical is in `scripts/release.sh`: do not redo its steps by hand
with `git` and `gh`. Pushing `main` deploys the public site, so publish only when
the user asked for a release or a merge in this conversation.

## 1. Pick the version

- Semver below `v1.0.0`: **PATCH** for fixes, performance and docs, **MINOR** for
  new rooms, features or game flow, **MAJOR** not before `v1.0.0`.
- Read the commits since the last tag (`git log --oneline $(git describe --tags --abbrev=0 origin/main)..HEAD`).
- If the user named no version and the choice is not obvious, propose one and
  ask. A plain performance or fix branch is a patch: go ahead and say so.

## 2. Bump on the pull request's branch

```bash
scripts/release.sh bump            # next patch of the last tag
scripts/release.sh bump 0.14.0     # or an explicit version
git push
```

It writes the version in `package.json`, `package-lock.json`,
`server/pyproject.toml` and `server/uv.lock` and commits `chore(release): vX.Y.Z`.
The push restarts the pull request's CI.

If there is no pull request (work already on `main`), bump on a short branch,
open a PR, or bump on `main` only if the user asked to push `main` directly.

### Several works at once: a pre-release branch

When more than one branch goes into the same version, collect them in
`release/vX.Y.Z`, cut from `main`. Nothing goes online until that branch is merged.

- Every pull request has `release/vX.Y.Z` as its base, not `main`; CI runs on it all the same.
- Bump once, on the release branch; the other branches do not touch the version.
- One draft pull request, `release/vX.Y.Z` → `main`, runs CI on everything together.
  When the user says to release, mark it ready and `publish` that one.
- A release that collects several pull requests is a **MINOR**, whatever they
  contain. Release once, after all of them are in: never one release per branch.
- Each pull request adds its own line to the upcoming `## vX.Y.Z` section of
  `CHANGELOG.md`. Before publishing, compare the section with the merged pull
  requests and add what is missing.

## Changelog (every release)

Before publishing, add a `## vX.Y.Z` section at the top of `CHANGELOG.md`, commit
it on the same branch as the bump and push. Write it in English, a short line per
change that a player or teacher would notice, from the commits since the last
tag. The script uses it as the GitHub Release notes and stops if it is missing.

## 3. Publish

Run it in the background: it waits for CI (~9 min) and for the Pages deploy.

```bash
scripts/release.sh publish 2       # waits for PR #2's checks, merges, releases
scripts/release.sh publish         # releases what is already on main
```

It stops with an error, and creates no tag, if the checks fail, the deploy
fails or the pages do not answer. On success it prints the release URL.

## 4. Report

Version and tag, the commit it points at, the deploy run, the release URL and
the site URL. If it stopped, the exact step and its output.

## Rules

- Never `--admin`, never skip the checks, never force-push `main`, never move or
  delete a published tag without asking. Roll back with a revert and a new patch.
- The PR's CI is the test gate (lint, build, API, unit, full E2E desktop and
  portrait): do not rerun the whole suite locally just for the release.
- Every release publishes its changelog online: never release without the
  `CHANGELOG.md` section.
