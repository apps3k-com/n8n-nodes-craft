# AGENTS.md — n8n-nodes-craft-apps3k

> **No hallucination.** Every assumption, plan, review and diagnosis is verified
> against the real codebase, the live API and connected third-party systems —
> never guessed. If a source is missing, **ask** instead of inventing.

**n8n-nodes-craft-apps3k** — n8n community-node package for Craft's Connect API
(two nodes: Craft Documents + Craft Daily Notes; blocks, collections, search,
tasks, file upload; usable as AI agent tools). Published to npm. Repo:
`apps3k-com/n8n-nodes-craft`. Independent fork of `n8n-nodes-craft` by Yigit Konur.

## Core rules (apps3k common workflow)

- **Language:** chat with the user = German. Code, comments, commits, PRs = English.
  Maintain the public guides in German and English.
- **Memory:** only **apps3k-memory** (`https://mcp-auth.apps3k.com/mcp/apps3k-memory`).
  Search it before any work; if a memory references a work item, read it. Store
  after each step. If the MCP is down, tell the user, cache memories and add them
  later. Never store secrets (only 1Password paths).
- **Diagnose before assuming:** verify against the code, the Craft Connect API and
  n8n behaviour before claiming a cause.
- **Never** merge a PR to `main` or publish a release yourself. **Never** delete or
  modify data on production systems.
- **Hooks enforce this workflow:** Claude → `.claude/hooks/`, Codex → `.codex/hooks/`.

## Git workflow (main-only)

- One long-lived branch: **`main`**. Short-lived `feature/<scope>` (or `fix/`,
  `chore/`, `docs/`) branch from `main`; the PR targets `main`.
- **Project management:** [Plane Craft Nodes](https://plane.apps3k.com/apps3k/projects/dfb3aaf5-3acc-4aa7-ba52-0fd9c2589ad6/issues/) is authoritative
  (workspace `apps3k`, project `dfb3aaf5-3acc-4aa7-ba52-0fd9c2589ad6`, prefix `CRNO`).
  Create and maintain work items there; GitHub Issues/Projects are not required.
- **Conventional Commits**; every PR must include a direct Plane issue URL from
  this project and its `CRNO-N` identifier. Link the PR back to the Plane issue.
  GitHub closing keywords are not required and do not close Plane work items.
  Keep items open until their acceptance criteria are verified; commit IDs are optional.
- **Self-review before a PR:** fix every issue found — including ones from earlier
  steps, not just the current diff.
- **CodeRabbit** reviews PRs against `main`: implement valid feedback + confirm,
  reject invalid feedback with reasoning, always mention `@coderabbitai`; push
  valid learnings to apps3k-memory.
- **Releasing:** this package versions/publishes via `n8n-node release` (release-it)
  + the `npm-publish.yml` workflow on push to `main`. Keep `CHANGELOG.md` and the
  README current at every release. The owner cuts releases, not the agent.
- **Docstring coverage >= 80%.**
- The PR to `main` is merged by the owner, not the agent.

## Commands

- `npm run dev` (`n8n-node dev`) · `npm run build` (`n8n-node build`) ·
  `npm run lint` / `npm run lint:fix` · `npm test` (`vitest run`) ·
  `npm run release` (`n8n-node release` — owner only)

## Required changelog and documentation updates

The versioned Markdown in this repository is the source for the public
[GitHub Pages guide](https://apps3k-com.github.io/n8n-nodes-craft/).
Keep it in step with the code. A user-facing change is complete only when
its documentation and tests are included in the same change.

1. For a new operation, parameter, default, bug fix, compatibility change
   or significant guide correction, add a short user-facing entry under
   `## [Unreleased]` in `CHANGELOG.md`. Group entries by Added, Changed,
   Fixed or Removed. Explain the effect on existing workflows and any action
   the user must take. Keep published versions and dates intact.
2. Update the affected chapters under both `docs/wiki/de/` and
   `docs/wiki/en/`, including both `08-releases.md` files. Mark pending
   work as unreleased in both languages. Revise `README.md`, `docs/setup/`,
   node and credential help links, examples and the coverage and validation
   notes wherever their instructions or claims change.
3. Use the actual labels from n8n. Give a beginner a concrete first step,
   an example, an expected result and a way to correct mistakes. State the
   required connection type and any restrictions on writes. Never put
   real credentials, internal links or production test data in public files.
4. Before committing, compare both languages with the implementation and
   the changelog. Check examples, internal links and anchors, the rendered
   Pages site and the affected tests. Report any checks you could not run.
   For a change with no user impact, explain briefly why the public guides
   and release notes are unchanged.
5. At release, move only shipped entries into the dated package version,
   leave a fresh Unreleased section and update the version references in
   both guides and the README. Verify the published Pages URLs, npm version
   and installed n8n version independently before claiming availability.
   Keep unpublished work off the live Pages branch.

## Documentation destinations and audience boundary

- The two handbooks and changelog have a private Craft mirror. Keep its
  Space, folder, document, chapter and appendix IDs in the private working
  copy. Never copy the map or editor URLs to a public branch. Resolve
  each destination and verify its root block ID against the private map
  before writing. Preserve chapter IDs and languages.
- The bilingual handbooks, README, CHANGELOG and public guides are for users.
  Include product usage and generic examples only. Never publish internal hosts,
  account or vault identifiers, credential procedures, private tracker references,
  customer inventory, deployment logs or organization-specific runbooks there.
  Keep internal operations, architecture, access procedures and detailed test
  evidence in separate private documentation. Its former Space was retired.
  Do not link private material from the handbooks or expose the ID map on Pages.
- Use the designated Craft connector. Check the Space ID before editing. Read
  the mapped pages, reconcile independent edits and update them in place.
  The legacy guide under Public Sites is outside this mapping.
  Updates to the user-designated documentation are authorized within the requested scope.
- Mirror all eight numbered chapters in each language and keep their internal
  links, language switch and navigation working. Preserve the nested examples in chapter 7.
  Point published downloads at GitHub Pages after checking the files. Preserve the release dates and version boundaries
  from `CHANGELOG.md` and keep Unreleased separate.
- Read changes back, following every page cursor. Check chapter targets,
  downloads and changelog links. If a target is inaccessible, finish the
  repository work and report which Craft copies remain pending.
- GitHub Wiki is retired. Do not initialize it or restore the old wiki-sync job.
  There is no automatic Craft publishing workflow. Plane remains the task tracker.

## Detail references (read on demand — do not duplicate here)

| Topic | Where |
|---|---|
| Guide and navigation | `docs/index.html`, `docs/wiki/Home.md` |
| User guide: setup, tasks, collections, uploads | `docs/wiki/de/` / `docs/wiki/en/`, chapters 1–5 |
| Troubleshooting and validation | Chapter 6; `docs/VALIDATION.md` |
| User workflow examples | Public chapter 7 |
| Internal architecture, operations and development | Private internal documentation |
| User versions and updates | Public chapter 8 |
| Internal release and contribution workflow | Private internal documentation |
| Credential setup | [Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/) and [Daily Notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/) |
