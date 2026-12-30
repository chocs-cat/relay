---
name: setup
description: Set up or adopt the relay workflow in a repository. Creates the baseline it needs when missing (AGENTS.md, a CLAUDE.md that imports it, a decision log), writes the "Relay workflow" section of AGENTS.md (branches, gate budget, GitHub Issues, authority docs, file paths), git-ignores .relay/, and scaffolds the status file, chunk directory, checklists, and project registry in it. Also moves committed process files out of git when it adopts a repo's own planner/executor process. Hands a repo that already has a relay section to relay:update. Use when the user wants to work in chunks, "set up relay", adopt the relay in a repo, migrate a repo's own planner/executor skills onto it, or upgrade from the relay-* skills; and whenever another relay skill stops because AGENTS.md has no relay section.
---

# Set up the relay workflow

The relay workflow builds a repository in **chunks**: short briefs that fresh
agent sessions pick up, build, review, and merge, handing off to one another
only through local process files and the pull requests. Small changes skip
the chunk and take one session. The relay plugin's skills run it:

- `relay:go` runs whichever step comes next, as the status file records it.
- `relay:project` shapes an idea into settled design and an ordered delivery
  plan, makes design changes, and closes projects.
- `relay:quick` makes a small change in one session, with a separate review
  only when it is risky.
- `relay:plan` (planner) cuts the next chunk brief.
- `relay:execute` (executor) builds a brief unit by unit on its own branch and
  draft pull request.
- `relay:review` (reviewer) reviews the chunk in flight and merges accepted
  work.
- `relay:update` brings a repository set up by an earlier relay up to date.

Releases are not relay's: AGENTS.md's *Releases* section names the tool
that cuts them, and `relay:go` offers one when something is releasable.

In Claude Code they are invoked as `/relay:<skill>`, and in Codex as
`$relay:<skill>`; this file and the others name them `relay:<skill>`.

The relay layer sits on an instruction baseline: AGENTS.md with its commands
and workflow, a decision log, and optionally a **Releases** section and a
GitHub Issues **Roadmap** section. Most of that baseline belongs to the
repo's own setup tool or to a person: this skill creates only what the relay
itself needs when it is missing (an AGENTS.md to hold its section, a CLAUDE.md
that imports it, and the decision log), and reports the rest as missing. It
then adds a **Relay workflow** section to AGENTS.md, holding the settings the
relay skills read, and the relay's own process files. The other relay skills
refuse to run without the section.

## Process files stay out of git

The relay's process files (the status file, chunk briefs, project records, and
the review and brief checklists) are working state, not part of the product.
They live in `.relay/` at the root of the repository's main working tree, which
`.gitignore` excludes (`/.relay/`), and they are never committed:

- There is one copy, whatever branch is checked out. A session in a linked
  worktree reads and writes the main working tree's `.relay/` (the first path
  `git worktree list` prints), not one of its own.
- The pull request is the remote record of a chunk: its body carries the
  executor's report, and the reviewer posts the review on it.
- Tracked files never cite process files: code, authority docs, the decision
  log, the changelog, and pull request titles cite authority sections,
  decision IDs, issues, and pull requests, never a chunk ID, a review finding,
  or a checklist entry. Someone with only the remote cannot follow those.
- Everything else the relay touches stays tracked: AGENTS.md, the authority
  docs, the decision log, the changelog, and `tools/`.
- `git clean -x` (or `-X`) deletes `.relay/`, and nothing else holds a copy.
  The files live on one machine, so a handoff between sessions needs the same
  checkout.

## 0. Orient

Read AGENTS.md, CLAUDE.md, the README, and any docs index.

- **No baseline** (no AGENTS.md, or one without a decision log): §4 creates
  what the relay needs, and §7 reports the rest. Keep whatever instructions
  already exist; never drop a rule silently.
- **A relay section already exists:** this is an update. Say so in one line,
  then read `../update/SKILL.md`, relative to this file, and follow it from
  the start. It comes back to §3 when git tracks any of the process files, or
  the section and process files still name the older `relay-*` skills
  (`/relay-next`, `/relay-execute`, …).

Then detect what you can instead of asking for it:

- **Branches.** The default branch, and any other long-lived branch such as
  `develop` (`git branch -r`). Branch protection, where visible:
  `gh api repos/{owner}/{repo}/branches/<branch>/protection` (a 404 means
  unprotected or no admin access; a 403 means GitHub offers none here, as on
  a private repository on a free plan), and the rulesets
  (`gh api repos/{owner}/{repo}/rulesets`).
- **Merge settings.** Which merge methods the repository allows:
  `gh api repos/{owner}/{repo} --jq '{allow_squash_merge, allow_merge_commit}'`.
- **Check command.** The command AGENTS.md's *Commands* section gives for
  running every check: that is the gate. If it gives none, find the closest
  existing one: a Makefile `check` or `test` target, `package.json` scripts,
  a `justfile`, `tox` or `nox`, `cargo`, `go test ./...`.
- **CI.** Whether a workflow in `.github/workflows/` runs the check command.
  Nothing about CI is recorded: the skills read the workflows when they need
  to know when it runs.
- **Releases and Issues.** What AGENTS.md's *Releases* and *Roadmap* sections
  say, if they exist; a `CHANGELOG.md` and its format; release-please files
  (`release-please-config.json`, a workflow using
  `googleapis/release-please-action`).
- **Authority docs.** A spec, design docs, architecture notes, ADRs.
- **Existing machinery.** A planner/executor process of the repo's own: local
  skills in `.agents/skills/` or `.claude/skills/`, a status file with an
  In-flight block, chunk briefs, review checklists. Note which of them git
  tracks (`git ls-files`): committed process files are a migration (§3).

## 1. Choose the settings

Every relay skill reads these from the section. Infer what you can, then
interview the user for the rest with the harness's structured question tool
(the `interview` skill, if available, says how), leading each question with the
detected value as the recommended answer. Always confirm the branch model, the
gate, and the authority docs, even when detection looks certain: a wrong guess
here misdirects every later session.

| Setting | What it holds | Default |
|---|---|---|
| Integration branch | Where chunk and planning pull requests squash-merge. | The default branch. |
| Release branch | The same branch, or a separate one the integration branch reaches through a merge-commit release pull request (not under release-please). | Same as integration. |
| Gate | Not a value: the command the *Commands* section gives for running every check, read from there. With none, the closest existing command, as an interim. | A pointer to the *Commands* section. |
| Gate budget | How long the gate may take before a change must make its tests cheaper. | The one the repo's own rules on checks give, pointed to; else its current time, rounded up, or 5 minutes. |
| Risky changes | Areas where a `relay:quick` goes to review instead of merging itself, on top of stored data, job handling, work in progress, security, and release machinery. | none beyond the defaults |
| Authority | The docs that define behavior, in order. | `README.md` and the code's own documentation. |
| Status, Chunks, Review checklist, Brief checklist, Projects | Where each local process file lives. Always under `.relay/`. | `.relay/status.md`, `.relay/chunks/`, `.relay/review-checklist.md`, `.relay/brief-checklist.md`, `.relay/projects/`. |
| Decision log, Tools | Where the tracked decision log and review tools live, and the decision log's ID prefix. | An existing decision log as it is, else `docs/decisions.md` (`DEC-n`); `tools/`. |
| Review extras | Repo-specific checks every review runs. | none |
| Environment | What a session must set up first (a `PATH` entry, a toolchain). | none |
| Repository settings | What relay added to the repository's settings and why, and whether GitHub enforces the `chunk/**` rule. | Filled in by §5. |

**Gate.** relay reads the gate from AGENTS.md's *Commands* section, which
the repo's own setup tool or a person keeps, and doesn't record the command
itself (DEC-16). Do not invent a gate, and do not offer to build one. If
*Commands* gives no command that runs every check, say so, recommend adding
one, run by CI too, with whatever tool or process the repo uses for its
setup, and write the closest existing command into the Gate line as the
interim. Once *Commands* gives one, the skills use it and ignore the interim.
If no workflow runs the check command, say that too, and leave wiring it
into CI to the repo's own tool or process as well.

**When checks run.** Not a setting: which checks a commit, a finished change,
or a docs change needs is the repo's policy, and it applies to sessions that
don't use relay too. The skills follow it wherever AGENTS.md states it, and
the Gate line gives relay's defaults for what it leaves out (DEC-16). Don't
write a policy for the repo or change the one it has. If it asks for the full
gate on every commit or push, say that every unit of a chunk will then run
it.

**CI.** No setting either: whether CI runs on draft pull requests, or on
pushes to the integration branch, is in `.github/workflows/`, and the skills
read it there.

**Releases.** relay does not set releases up or cut them, and there is no
setting for them: the skills detect the system (a `release-please-config.json`
at the root means release-please; otherwise a `## Releases` section in
AGENTS.md means hand-cut releases; otherwise none) and follow the *Releases*
section. A repo that wants releases gets that section and its tool separately.

**Issues.** No setting either: a `## Roadmap: GitHub Issues` section in
AGENTS.md means relay files follow-ups and ideas as GitHub issues and starts
work from them; without one, follow-ups live in the status file. The relay
section's issues paragraph says how relay applies the Roadmap section.

## 2. Reconcile with the baseline

The relay changes a few things an existing baseline may say. Edit those
sections so AGENTS.md never states two rules for the same thing:

- **Workflow.** Leave the baseline's branch and pull request rules as they
  are, such as "One branch and pull request per change": another tool may
  have written them and update them later (DEC-16). The relay section's
  paragraph on branches says how relay applies them.
- **Commit messages.** Leave a commit-message rule as it is, such as a
  *Releases* section's Conventional Commits for every commit message: the
  relay section's branches paragraph exempts unit commits on a chunk branch
  (DEC-16).
- **Roadmap.** Leave a *Roadmap: GitHub Issues* section as it is, even when
  it says work is tracked only in issues (DEC-16). The relay section's issues
  paragraph says where designs and chunk briefs live and how they link to
  issues.
- **Decision log.** The relay cites decisions by ID. If the existing log has
  no IDs, give its entries IDs once (`DEC-1`, `DEC-2`, … in file order, the
  format `templates/decisions.md` shows), unless it is a table with its own
  IDs, which the relay skills read as is. The log stays tracked; its entries
  name their origin by date and pull request, not by chunk.

## 3. Adopting existing machinery

When the repo already runs its own planner/executor variant, an earlier relay
setup that committed its process files, or the older `relay-*` skills, this is
a migration, and these rules keep it safe:

- **Map the tracked files, don't move them.** Point the decision-log and tools
  settings at the existing files and keep their ID prefixes: a decision log at
  `docs/open-questions.md` cited as `(OQ-n)` stays exactly that. Renaming
  breaks every citation in the docs and the code. Compare the existing
  In-flight block and its state names with the relay shape (in
  `templates/status.md`); if they differ, convert the block once, in this
  change. Existing release and versioning docs stay as they are; they belong
  to the repo's release tool, not to the relay.
- **Sort every repo-specific rule into a home.** Read the repo's own skills
  line by line. Each rule that is not generic procedure the relay skills
  already carry goes to one of: a setting; **Review extras**; **Environment**;
  the *Releases* section (a docs snapshot list, artifact checks); a rule
  elsewhere in AGENTS.md; an entry in one of the checklists, keeping its
  provenance; or the design doc that owns it. Worked examples and incident
  history that only justified a generic rule can go. List anything that fits
  nowhere and ask the user about it before deleting anything.
- **Move the process files out of git.** Status file, chunk briefs, project
  records, and checklists go to `.relay/` (their old names map onto the
  defaults; keep their contents and ID schemes), and git stops tracking the
  old paths. At a different path, a checkout of an older commit cannot
  overwrite the local copies, and switching back cannot delete them. Before
  touching anything, archive the old files outside the repo (a dated tarball)
  and say where it is. Do the migration when no chunk is `executing` or
  `awaiting review`: an open chunk branch that edits the old status file would
  conflict with its removal. Then, in the setup branch (§6):
  1. Copy the files into `.relay/` and add `/.relay/` to `.gitignore`.
  2. `git rm -r --cached` the old paths, then delete them from the working
     tree, and confirm `git ls-files .relay` prints nothing.
  3. Fix every tracked file that links to or describes the old paths (a docs
     index, a branching or release doc, AGENTS.md): a link becomes plain text
     or goes, and a description of committed handoffs is rewritten for local
     files. Leave existing *citations* of chunks and checklist entries in code
     and docs alone: they are history, and the rule against new ones is
     enough. Grep with
     `git grep -n -E 'status\.md|chunks/|projects/|review-checklist|brief-checklist'`.
  4. In the moved files, bring the explanatory text that describes committing
     them or branch copies (the status file's In-flight note, the checklists'
     "How it is used" paragraphs, the projects index's introduction) in line
     with the templates. Links between them keep working: their layout under
     `.relay/` is the old one.
- **Upgrade from the `relay-*` skills.** The plugin renamed them and split
  one: `relay-next` became `relay:review` (review and merge) and
  `relay:plan` (cut the next chunk), and `relay-execute`, `relay-project`,
  and `relay-setup` became `relay:execute`, `relay:project`, and
  `relay:setup`; `relay:go` is new. `relay-release` has no successor: a
  release follows AGENTS.md's *Releases* section, as `relay:update`'s
  migration 7 explains.
  1. Replace the `## Relay workflow` section's prose from
     `templates/agents-section.md`, keeping every setting's current value.
  2. Add the **Next** block to the status file, in the shape and position
     `templates/status.md` gives, with the step its In-flight `State` calls
     for (the table in `relay:go`'s §2); with `State: none` and no active
     project, `—`. Set `Set by` to `relay:setup` and today's date.
  3. Bring the explanatory text of the status file, both checklists, and the
     projects index in line with the templates, so they name the new skills.
  4. Rewrite any other mention of the old names in tracked files
     (`git grep -n -E 'relay-(next|execute|project|release|setup)'`) and in
     `.relay/`. Chunk briefs and reviews already written are history; leave
     them.
- **Remove the local skills last.** Delete them in the same change only if the
  relay plugin is installed where this repo's agents will find it
  (`claude plugin list`, `codex plugin list`, or ask). Otherwise the repo loses
  its workflow until it is. Also remove or rename any local skill whose name
  collides with a relay skill.

Update every doc that names a repo's own old skills (`/next` → `relay:review`
and `relay:plan`, `/execute` → `relay:execute`, and so on), including the
status file's explanatory text and the checklists' "How it is used"
paragraphs.

## 4. Write the files

1. **Baseline.** Only what the relay needs, and only what is missing:
   - **AGENTS.md** from `templates/AGENTS.md`, when there is none: a title
     and the pointer to the decision log. Do not write a project description,
     *Commands*, or *Workflow*: they belong to the repo's own setup or
     instructions tool, or to a person, and relay's version would conflict
     with what they write later (DEC-16). Note each one AGENTS.md lacks, for
     §7.
   - **CLAUDE.md** containing `@AGENTS.md`, so Claude Code reads the same
     instructions. If a CLAUDE.md exists with shared guidance in it, move that
     guidance into AGENTS.md and leave the import plus any Claude-only lines.
   - **Decision log** at the chosen path from `templates/decisions.md`. Move
     settled questions found in other instruction files into it.
2. **AGENTS.md's relay section.** Fill `templates/agents-section.md` with the
   chosen settings, dropping the angle-bracket alternatives that do not apply,
   and insert it as the `## Relay workflow` section after the baseline
   sections, or replace the existing one. Make the §2 edits to the baseline
   sections.
3. **.gitignore.** Add `/.relay/` with a comment saying it holds the relay's
   local process files. Confirm with `git check-ignore .relay/status.md`.
4. **Process files.** For each path setting whose file does not exist yet,
   copy the matching template into `.relay/`: `templates/status.md`,
   `templates/review-checklist.md`, `templates/brief-checklist.md`,
   `templates/projects/index.md`, and `templates/projects/template.md`. Create
   the empty chunks directory. Fill in the dates, and replace `DEC-n` in the
   templates with the decision log's prefix if it differs.
5. **Never overwrite an existing file.** When a file already exists at a
   mapped path in a different format, ask whether to adopt it as it is,
   convert it, or map the setting to a new path.
6. **Docs index.** If the authority docs have an index (a `docs/README.md`),
   do not list the process files there: they are not in the repository, and
   AGENTS.md already says where they are.
7. **The stamp.** A fresh setup writes `.agents/relay.toml` from
   `templates/relay.toml`, its `level` the highest entry in
   `../update/MIGRATIONS.md`, relative to this file: the templates it just
   copied already have every change. An adoption of existing machinery (§3)
   leaves the stamp to `relay:update` instead, which reviews the entries with
   the maintainer.

When you change this skill or its templates in a way existing repositories
should pick up, add an entry to `../update/MIGRATIONS.md` with the next number,
in the form its header gives.

## 5. Repository settings

A repository's merge settings and branch protection belong to its own setup,
whether a tool or a person applied them. relay asks only for the few its own
steps need, as additions to what is already there (DEC-16). Compare them with
what §0 found, and ask before changing any: they are outward-facing and affect
everyone who uses the repo. Never turn another setting off or replace a
protection rule or ruleset wholesale; add relay's needs beside it.

- **Squash merges allowed.** Every relay pull request squash-merges. Ask only
  when they are off.
- **Merge commits allowed, with a separate release branch.** The release pull
  request from the integration branch merges with a merge commit. A
  squash-only setup turns them off; ask to turn them on.
- **Force-push blocked on `chunk/**`**, so a chunk branch's history is the
  complete record its reviewer reads. Add it as a ruleset or protection rule
  of its own that blocks force-pushes only, not deletion, since each merge
  deletes its branch. GitHub refuses rulesets and branch protection on a
  private repository on a free plan (HTTP 403): say so, and record that the
  rule is not enforced. Relay sessions follow it either way.

Offer nothing else. If §0 found the integration branch (or a separate release
branch) unprotected, say so in one line and leave protecting it to the repo's
own setup tool or process.

Record the result in the relay section's **Repository settings** line, so
another tool, or a person, changing the repository's settings can see what
relay added and why.

If the settings name a separate release branch or an integration branch that
does not exist yet, create it from the current release-branch tip and push it
before anything else, after confirming with the user.

## 6. Land it

Show the user a summary of the changes. Unless they say otherwise, land the
tracked ones (AGENTS.md, CLAUDE.md, the decision log, `.gitignore`, the stamp, any docs edits, and a migration's removals) like any planner
change: a `plan/relay-setup` branch from the integration branch, one commit, a
pull request (titled as the repo's convention requires), CI, and a
squash-merge. If the repo has no remote, or the user wants it committed
directly, commit on the current branch and say so. Before committing, check
`git status --ignored .relay` shows `.relay/` as ignored and nothing under it
staged. After the merge, pull the integration branch and confirm `.relay/` is
intact.

## 7. Hand off

End with a few plain lines for the maintainer, before any IDs:

- **What changed:** what the relay will now do in this repo, in their terms.
- **Worth trying:** the first thing to run.
- **Next:** anything waiting on the maintainer, such as a repository setting,
  a check command for *Commands* when the repo has none, or the baseline
  sections §4 left out (a project description, *Commands*, *Workflow*), to be
  added with whatever tool or process the repo uses for its setup.

Then the references: the settings chosen, the files created or adopted, where
a migration's archive is, the baseline sections created or changed, anything
moved out of retired local skills and where it went, the stamp's level, and
the pull request. A fresh setup leaves the **Next** block at `—`. Close with:
*"In a fresh session at this repo, run `relay:project <idea>` to shape the
first project, or `relay:quick` with a small change. After that, `relay:go`
runs each next step."* An adoption also says to run `relay:update` to review
what changed in the relay since its process began.
