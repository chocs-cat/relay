# relay

Instructions for coding agents. Codex reads this file; Claude Code reads it
through `CLAUDE.md`'s `@AGENTS.md` import.

relay is a plugin for Claude Code and Codex that runs a planner/executor
workflow: the skills in `plugins/relay/skills/` (`go`, `project`, `quick`,
`plan`, `execute`, `review`, `setup`, and `update`) hand work between
fresh agent sessions through local process files and pull requests. The product
is the skills' text and the templates `setup` copies into other repositories.
README.md covers installing and using it; `docs/decisions.md` records why it is shaped
the way it is.

## Before you start

- Read `docs/decisions.md`. Those questions are settled: don't reopen one
  unless the user asks. When the user settles a new one, add an entry.
- Check the roadmap: `gh issue list`.

## Layout

- `.claude-plugin/marketplace.json`: the catalog both agents install from.
- `plugins/relay/.claude-plugin/plugin.json`: the plugin manifest. Its
  version is release-please's; never edit it by hand.
- `plugins/relay/skills/<skill>/SKILL.md`: one skill per directory, the
  directory name equal to the frontmatter `name`. `setup/templates/` holds
  what `relay:setup` writes into a repository, and `update/MIGRATIONS.md` the
  changes to it that repositories set up earlier should be offered (DEC-13).
- `plugins/relay-band/`: a second, Claude Code-only plugin (a mod): the
  `hooks/register.tsx` module draws a button above the prompt that runs
  `relay:go` in a fresh session of a relay repository; `hooks/*.test.tsx` are
  its tests and `types/index.d.ts` declares its session state. It shares relay's version (release-please bumps both manifests)
  and must not move into `plugins/relay` (DEC-7).
- `tools/check.py`: the structural check `make check` runs; `tests/` tests it.

## Commands

- `make check`: everything CI checks (`tools/check.py`, its tests, stamp-spec's
  `stamp-check` at the release the `Makefile` pins, and `claude plugin
  validate` when `claude` is on PATH). It needs uv. The
  *Relay workflow* section's **Gate** line says when to run it.
- `claude --plugin-dir plugins/relay`: a Claude Code session with your working
  copy of the plugin loaded instead of the installed one; add
  `--plugin-dir plugins/relay-band` for the band. An interactive session that
  loads it lays the mod API's types in `.claude-plugin/types/` and a
  `tsconfig.json` beside them (both git-ignored); then
  `npx tsc -p plugins/relay-band` type-checks it.

## Workflow

- One branch and pull request per change. Don't commit to `master` directly;
  release-please is the only thing that does.
- Conventional Commits for commit messages and pull request titles, as
  *Releases* describes.
- CI must pass before a merge; don't bypass a failing required check (no
  `gh pr merge --admin`).
- CI runs `make check` on one Linux job, and skips it on pull requests and
  pushes that touch only paths the check doesn't read (the `SKIP` pattern in
  `.github/workflows/ci.yml`). Change the matrix in `[repokit.ci]` in
  `.agents/repokit.toml`, and keep it small: a job needs a reason there.
- Keep README.md's skill table and install steps in step with any change to
  the skills' names or what they do, in the same pull request. To write,
  check or update README.md, use repokit's readme skill (`repokit:readme`).

## Releases

Releases are automated with release-please, from Conventional Commits. To
cut one, use repokit's release skill (`repokit:release`): it reviews the
release pull request against its commits, merges it on the maintainer's
go-ahead, and verifies what that publishes.

- **Conventional Commits** for commit messages and pull request titles (CI
  checks titles): `feat:`, `fix:`, `perf:`, `docs:`, `refactor:`, `test:`,
  `ci:`, `build:`, `chore:`, with a scope where useful (`fix(review): …`). The
  type decides the version bump and the changelog entry, so choose it for the
  user-visible effect: a change to what a skill does is `feat` or `fix`, even
  though it only edits Markdown. `feat` → minor, `fix` and `perf` → patch,
  `feat!` or a `BREAKING CHANGE:` footer → major (minor while below 1.0). The
  other types release nothing on their own. Pull requests are squash-merged,
  so the title is the commit release-please reads.
- Don't edit versions or `CHANGELOG.md`; release-please owns them. It keeps a
  release pull request open, and merging it tags `vX.Y.Z`, creates the GitHub
  release, and bumps `plugins/relay/.claude-plugin/plugin.json`, which is how
  installed copies learn there is an update. That merge is the maintainer's
  call.
- To force a version, add a `Release-As: X.Y.Z` footer to a commit. To fix the
  type or wording of an already-merged pull request, add a
  `BEGIN_COMMIT_OVERRIDE` … `END_COMMIT_OVERRIDE` block with the corrected
  message to its body before the release pull request merges.
- Never move or delete a pushed release tag. A bad release is fixed forward.

## Relay workflow

Work in this repository is built by fresh agent sessions that hand it to one
another through local process files and pull requests, using the relay
plugin's skills (`/relay:<skill>` in Claude Code, `$relay:<skill>` in Codex):

- `relay:go` runs whichever step comes next, as the status file's *Next*
  block records it. Start every fresh session with it.
- `relay:project` shapes an idea into settled design and an ordered delivery
  plan, makes design changes, and closes the project when its work is
  accepted.
- `relay:quick` makes a small change in one session: builds it, opens the pull
  request, and merges it once CI is green, or hands it to `relay:review` when
  it is risky (see *Risky changes*).
- `relay:plan` cuts the next chunk brief from the active project, or from an
  already-designed fix too big for one session.
- `relay:execute` builds the chunk in flight unit by unit on its own branch
  and draft pull request, then hands it back for review.
- `relay:review` reviews the chunk in flight, records the review, and either
  sends it back for rework or merges it.

Releases are not cut by the relay: the tool the *Releases* section names
cuts them. relay tells the release system from the repository: a
`release-please-config.json` at the root means release-please; otherwise a
*Releases* section means hand-cut releases from the changelog; otherwise
none. When something is releasable and no chunk is in flight, `relay:go`
offers a release and, on a yes, follows the *Releases* section.

When AGENTS.md has a *Roadmap: GitHub Issues* section, relay follows it, and
issues are on: ideas, bugs, and follow-ups are issues. Follow-ups are
collected at each hand-off and filed once the maintainer picks which, related
ones grouped into one. The design and delivery plan for anything bigger than
one chunk live in a project file, and each chunk in its brief, both linking
the issues they come from; a project, fix, or maintenance chunk may start from
an issue, and the pull request that finishes it closes it. Without that
section, follow-ups live in the status file.

When AGENTS.md has a *Workflow* section, its branch and pull request rules
apply to relay's work as written. Either way, a chunk, a `relay:quick` change,
and a planning change (doc fixes, decision-log entries) are each one change,
on its own branch (`chunk/<id>`, `quick/<slug>`, `plan/<slug>`) and pull
request into the integration branch.
Pull requests squash-merge, so the pull request title becomes the one commit
that reaches the integration branch, and it follows the repository's
commit-message rules (Conventional Commits, where the *Releases* section asks
for them). Unit commits on a chunk branch are exempt from those rules: they
keep relay titles (`P0002-C03-a: …`) and never reach the integration branch
on their own.

Code reaches the integration branch only through a chunk or quick pull
request, so every change gets tests and a CI run. The status file is the
handoff between sessions: run each step in a fresh session. Every step ends
with a few plain lines for the maintainer (what changed, what is worth
trying, what is next), and questions to the maintainer are about outcomes,
not internals.

The process files (status, chunk briefs, projects, and the two checklists)
live in `.relay/`, which git ignores: they are never committed, and there is
one copy whatever branch is checked out. A session in a linked worktree uses
the main working tree's `.relay/`. Never run `git clean -x` or `-X`: it
deletes them, and nothing else holds a copy. A chunk's remote record is its
pull request, whose body carries the executor's report and whose comments
carry the review. Tracked files (code, docs, the decision log, the changelog,
pull request titles) cite authority sections, decision IDs, issues, and pull
requests, never a chunk ID, a review finding, or a checklist entry.

Design docs hold contracts (what other code, stored data, and users rely on)
and the choices that had real trade-offs, not specs: wording, layout, and
internal structure are the executor's to decide and report in the pull
request, and the code and its tests are their record. Tests sit at the
boundaries (operations, output contracts, a few end-to-end flows), never
sleep for a fixed time, and keep the gate within its budget.

When code and an authority doc disagree, one of them is wrong: fix it and say
which. A decided entry in the decision log is not re-litigated. An entry is
only a choice with real alternatives that the maintainer ruled on; cite it at
the code site and in the doc that carries the rule.

### Settings

- **Integration branch:** `master`. Chunk and planning pull requests
  squash-merge here.
- **Release branch:** same as the integration branch.
- **Gate:** the command AGENTS.md's *Commands* section gives for running
  every check (`make check`). It runs when this file says checks run. Where nothing here says,
  it passes once on the finished change, before the pull request is marked
  ready; each earlier unit commit needs the tests related to it and the
  linters; and a change to docs or instructions only needs neither, unless a
  check reads those files.
- **Gate budget:** 1 minute. A change that pushes the gate past it makes its
  tests cheaper first.
- **Risky changes:** stored data, job handling, anything that could interrupt
  or lose work in progress, security, and release machinery. A
  `relay:quick` that touches one goes to `relay:review` instead of merging
  itself.
- **Authority:** the skills' text and templates in
  `plugins/relay/skills/`, then `README.md`, then `docs/decisions.md`.
- **Status:** `.relay/status.md` (local)
- **Chunks:** `.relay/chunks/<ID>.md` (local)
- **Decision log:** `docs/decisions.md`, entries cited as `(DEC-n)`
- **Review checklist:** `.relay/review-checklist.md` (local)
- **Brief checklist:** `.relay/brief-checklist.md` (local)
- **Projects:** `.relay/projects/` (local; `index.md`, `template.md`, one
  `P####-slug.md` per project)
- **Tools:** `tools/`; `tools/check.py` is part of the gate, and review aids
  added there run by hand
- **Review extras:** README.md's skill table and install steps match the
  skills; a change to what `relay:setup` writes adds a `MIGRATIONS.md` entry
  (DEC-13).
- **Environment:** none.
- **Repository settings:** relay needs squash merges and force-push blocked on
  `chunk/**` (a ruleset enforces it). Keep them when changing the
  repository's settings. Never force-push a chunk branch, whether or not
  GitHub enforces it.

## Roadmap: GitHub Issues

The roadmap is the issue list on `chocs-cat/relay`. Keep it current:

- **File ideas as issues, don't just mention them.** When you or the user
  come up with a feature, a follow-up, a bug, or a loose end you won't handle
  now, create an issue without asking first. Unplanned thoughts get the
  `idea` label; add an area label (`skills`, `templates`, `tooling`) and a
  type label (`bug`, `enhancement`, `question`) where one fits.
- **The repo is public, and so are its issues.** Write them for any reader:
  no private paths, hostnames, or personal details.
- Before starting work, look for an existing issue and reference it. Close
  issues from the pull request that resolves them (`Fixes #12` in its body).
- Comment on an issue when you learn something that matters to whoever picks
  it up next.

## Conventions

- **Skills are agent-neutral.** Name another skill as `relay:<skill>` in prose;
  only README.md and the *Relay workflow* section template show the typed
  forms (`/relay:<skill>` in Claude Code, `$relay:<skill>` in Codex). Say "the
  harness's structured question tool" or "skill tool", never one agent's tool
  name, so the same text works in both (DEC-2).
- **Skills are generic.** No personal names, accounts, paths, or one
  repository's conventions in a skill or template: a repository's specifics
  belong in its own AGENTS.md, which the skills read (DEC-6).
- **Every handoff writes the Next block.** A skill that changes what should
  run next sets the status file's *Next* block and closes by telling the user
  to run `relay:go`. It writes the block last, once nothing it is waiting on
  (CI, a merge) can still change the step: the band offers `/clear` as soon as
  the block changes (DEC-7). `relay:go`'s §2 table and the skills that write
  the block must agree (DEC-3).
- **Contracts, not specs.** What the skills ask for stays small: design docs
  hold contracts and real choices, small changes take one `relay:quick`
  session, tests sit at boundaries, and the status file holds only the
  current state (DEC-8 to DEC-11). Don't add a step, a document section, or a
  default check without weighing what it costs every session.
- **Plain hand-offs.** Every skill ends with a few plain lines for the
  maintainer (what changed, what is worth trying, what is next), then the
  project map while a project is active, IDs last, and asks the maintainer
  about outcomes, not internals (DEC-12).
- **Changes to what `setup` writes get a migration.** A change to a template,
  a setting, or the shape of a process file that existing repositories
  should pick up adds the next entry to `update/MIGRATIONS.md`, with **Detect**
  and **Apply** lines, in the same pull request. A change only to how a skill
  runs does not (DEC-13).
- **Old names live only in `setup`.** `setup`'s migration text is the one place
  that names the pre-plugin `relay-*` skills; `tools/check.py` fails on them
  anywhere else.
