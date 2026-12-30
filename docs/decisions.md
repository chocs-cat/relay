# Decisions

Settled questions, so they aren't reopened by accident. Each entry says what
was decided and why, and is cited from the docs and the code as `(DEC-n)`.

- Add new entries at the end, numbered one past the greatest existing ID,
  with the month they were settled.
- To change one, discuss it first, then edit the entry in place (don't delete
  it): say what replaced it, when, and why, and update every doc and code site
  that cites it. Never give a changed decision a new ID.

## DEC-1: One plugin for both agents, from one Claude-format manifest (2026-10)

relay ships as a single plugin, `relay`, listed in
`.claude-plugin/marketplace.json` with its manifest at
`plugins/relay/.claude-plugin/plugin.json`. Claude Code reads that format
natively, and the Codex CLI installs it unchanged (tested with 0.162.1). A
second, Codex-native manifest was ruled out: it would be one more version
number for release-please to keep in step, with nothing Codex needs that the
Claude format lacks.

*Where:* README.md (Install), AGENTS.md (Layout).

## DEC-2: Bare skill names under the plugin's namespace (2026-10)

The skills are named `go`, `project`, `quick`, `plan`, `execute`, `review`,
`setup`, and `update`. Both agents prefix a plugin's skills with the plugin name, so
users type `/relay:go` in Claude Code and `$relay:go` in Codex, and a bare
`go` cannot collide with another plugin's or a standalone skill of the same
name (tested in both). Prefixed names (`relay-go`) were ruled out: inside the
plugin they read `relay:relay-go`, and they only help someone who copies the
skills out of the plugin, which is not a supported install. The skills refer to
one another as `relay:<skill>`, which reads correctly in both agents.
Changed 2026-12: `release` left the list when its stub was removed (DEC-15).

*Where:* README.md, AGENTS.md (Conventions).

## DEC-3: `relay:go` runs the step the status file records (2026-10)

Each skill ends by writing the step that should follow into the status file's
*Next* block (`Run`, `Why`, `Set by`). `relay:go` reads it, checks it against
the In-flight `State` and the chunk's pull request, says what it will run and
why, and runs it in the same session; it asks the user when the two disagree
or nothing is queued. Inferring the step from repository state alone was ruled
out as the primary source: the state cannot say why, and a recorded step can
carry an argument. Inference remains the check and the fallback for status
files written before the block existed.

*Where:* `skills/go/SKILL.md`, `skills/setup/templates/status.md`.

## DEC-4: `relay:go` never runs a release (2026-10)

A release is the maintainer's decision, so `relay:go` only says when something
is releasable and suggests `relay:release`. No skill writes `relay:release`
into the *Next* block. Changed 2026-12: `relay:go` offers a release and, on
the maintainer's yes (an answer to its question, or `relay:go release`),
follows the *Releases* section, because relay no longer cuts releases
(DEC-15); still no skill writes a release into the *Next* block.

*Where:* `skills/go/SKILL.md` §4.

## DEC-5: The planner/reviewer is two skills, one job per session (2026-10)

The former `relay-next` is split into `relay:review`, which reviews and merges
or sends back the chunk in flight, and `relay:plan`, which cuts the next
chunk. After an accepted review, `review` writes `Next: relay:plan` and
stops; it does not continue into planning in the same session. Each session
does one job and starts fresh, at the cost of `plan` re-reading the docs.
Design changes moved to `relay:project`, which already owns settled design.
Changed 2026-10: a small change now takes one `relay:quick` session that plans,
builds, and lands it, because three sessions for a one-function fix cost more
than they caught (DEC-9). Chunks keep one job per session.

*Where:* `skills/review/SKILL.md` §B, `skills/plan/SKILL.md`,
`skills/project/SKILL.md` §F.

## DEC-6: `relay:setup` stands alone (2026-10)

`relay:setup` creates the baseline the relay needs (AGENTS.md, a CLAUDE.md
that imports it, a decision log) and owns hand-cut releases, rather than
calling an instructions skill: users of a public plugin will not have one.
It detects release-please and a GitHub Issues roadmap but does not install
them; those are repository conventions outside the relay. Changed 2026-12:
setup no longer adds hand-cut releases either, because releases belong to the
repo's release tool (DEC-15).

*Where:* `skills/setup/SKILL.md` §1 and §4.

## DEC-7: The prompt band is a separate, Claude Code-only plugin (2026-10)

The `[ /relay:go ]` button above the prompt is a Claude Code mod, shipped as
its own plugin, `relay-band`, in the same marketplace and at the same version
as `relay`. A mod is declared by a hooks config holding `modules`, and Codex
reads a plugin's hooks config too (at `hooks/hooks.json` or wherever
`plugin.json`'s `hooks` points) and warns `unknown field 'modules'` on every
session start (tested with 0.162.1); an inline `hooks` object in `plugin.json`
is not loaded by Claude Code. Putting the mod inside `relay` would therefore
cost every Codex user a warning, and a Codex-native manifest to hide it would
reverse DEC-1. The band shows only where `AGENTS.md` has a
`## Relay workflow` heading, the section every relay skill requires. It
offers `relay:go` before a conversation's first turn (a `/clear` starts a new
one). Since 2026-10 it also offers `/clear` once a turn has ended with an
answer (not interrupted, refused, or failed) and left a queued step in a
*Next* block that differs from the one the conversation started with: the
handoff is complete, and each relay step runs in a fresh session. A changed
block, rather than a write to the status file, is the signal because skills
also update the file mid-step. The band cannot see a turn's background work,
so the skills keep the signal honest instead: each writes the *Next* block
only once its step is done, after any CI it waits on is green. Since
2026-12, `/clear` sits at the band's right edge. Changed 2026-12: the
`/exit` button that sat beside it is gone, at the maintainer's request, so
the band again draws nothing when it has no step, release, or `/clear` to
offer.
Since 2026-12, when no step is queued and something is releasable, as
`relay:go` §4 judges it, the band also offers a release. The band runs
`gh` itself rather than reading a skill-written flag: DEC-4 keeps
releases out of the *Next* block, the release pull request opens only
after the merging turn ends, and the press is the maintainer's decision.
Changed 2026-12: the button is `▶ Release` and runs `relay:go release`,
which checks nothing is in flight and follows the *Releases* section, and the
band detects the release system from the repo as `relay:go` does, because
`relay:release` and the Releases setting are gone (DEC-15).
Since 2026-12, the band also offers `/clear` after a release: when the
conversation has seen something releasable and a turn that answered leaves
nothing to release (a definite answer, not a failed `gh`). A release leaves
the *Next* block alone, so without this the release session had no `/clear`.

*Where:* `plugins/relay-band/`, README.md (Install), AGENTS.md (Layout),
`release-please-config.json`, `tools/check.py`.

## DEC-8: Design docs hold contracts and the maintainer's choices, not specs (2026-10)

`relay:project` and `relay:plan` settle contracts (interfaces other code
calls, stored and emitted formats, a CLI's output, compatibility, failure
behavior a user sees) and choices with real trade-offs, which the maintainer
rules on. Wording, layout, key bindings, and internal structure are the
executor's to decide and report in the pull request; the code and its tests
are their record. A decision-log entry is only a choice with real
alternatives that the maintainer ruled on; a changed entry gets one "Changed
… because …" line, never accumulating "clarified" paragraphs. The earlier
rule, that a project is ready only when "an executor would need to invent no
rule", turned design docs into full specs: one repository's grew to about
4,700 lines and its decision log to 1,700, each chunk adding clarifications
to old entries. Briefs are capped at about 80 lines for the same reason.

*Where:* `skills/project/SKILL.md` §C, `skills/plan/SKILL.md` §A,
`skills/execute/SKILL.md` §3, `skills/setup/templates/decisions.md`.

## DEC-9: Small changes take one session; risky ones still get a review (2026-10)

`relay:quick` checks a change is small and its design settled, builds it with
tests, opens the pull request, and squash-merges it once CI is green, leaving
the *Next* block as it was. A risky change (stored data, job handling,
anything that could interrupt work in progress, security, release machinery,
and whatever the repo's **Risky changes** setting adds) is not merged: it
takes a chunk ID and `chunk/<id>` branch so `relay:review` and a rework
through `relay:execute` work unchanged. Routing small changes through
`relay:plan`, `relay:execute`, and `relay:review` was ruled out: a 290-line
brief and three sessions for a one-function fix. A mode of `relay:plan` was
ruled out because the planner writes no product code; a separate skill keeps
each skill's job plain. It is named `quick` rather than `fix` because it
serves tweaks and small features as well as bug fixes; what qualifies a change
is its size and settled design, not its urgency.

*Where:* `skills/quick/SKILL.md`, `skills/go/SKILL.md` §2,
`skills/setup/templates/agents-section.md`.

## DEC-10: Tests at boundaries, within a gate budget (2026-10)

Executors test operations, output contracts, and a few end-to-end flows, not
every string and branch; tests never sleep for a fixed time; and the gate has
a **Gate budget** a change must stay within. Review no longer re-runs a
flaky test forty times, runs mutation checks, or proves the old code fails
the new tests by default: a flaky test is a finding to fix by waiting on a
condition. The earlier "plus what a careful engineer adds" rule produced one
repository's 6,000 tests, an eight-minute gate, and a run of flaky timing
tests. Changed 2026-12: the gate runs once, on the finished change or rework,
instead of before every unit commit, because with a slow suite those runs took
most of a chunk's time; a unit commit needs its related tests and the linters,
and review reruns the gate only when neither it nor CI has passed on the code
under review. Opening a chunk likewise relies on CI when it passed the gate on
the commit the chunk branches from (#81). The cost is that a break in
unrelated code shows up at the end of a chunk instead of at the unit that
caused it (#78). These are defaults: a repo's own policy on checks comes first
(DEC-16).

*Where:* `skills/execute/SKILL.md` §2, `skills/review/SKILL.md` §A,
`skills/quick/SKILL.md` §2.

## DEC-11: The status file is the present; follow-ups are filed on request (2026-10)

The status file holds the current state, the next step, and open follow-ups,
under 40 lines; git, the pull requests, and project ledgers hold the history.
Follow-ups are collected at each hand-off and filed as issues only once the
maintainer picks which, related ones grouped, instead of each loose end
becoming an issue unasked. Checklists stay under twenty short entries and may
retire one the gate now catches. `relay:setup` prunes repositories set up
before this (§7), as a mode rather than its own skill, since it is a one-off
upgrade like the migrations setup already owns. Changed 2026-10: the prune
became migrations 3 to 6 under DEC-13, because the stamp records what a
repository has reviewed and the update offers each change on its own. Changed
2026-11: the update became its own skill, because under DEC-13 it recurs and is
no longer a one-off.

*Where:* `skills/setup/templates/status.md`, `skills/review/SKILL.md`,
`skills/execute/SKILL.md` §5, `skills/update/SKILL.md`.

## DEC-12: Every hand-off ends in plain language (2026-10)

Each skill ends with a few plain lines for the maintainer (what changed for
someone using the product, what is worth trying, what is next), then, while a
project is active, a map of its delivery items and their state, with chunk,
pull request, and decision IDs after both as references. Questions to the
maintainer are about outcomes they would see, not the code's internals. The
earlier reports, written for the next session, left the maintainer unable to
follow what the sessions did or answer their questions.

*Where:* the *Hand-off* section of each skill.

## DEC-13: `relay:update` updates repositories through a stamp and migrations (2026-10)

relay follows the Stamp convention: each repository it sets up carries a
tracked stamp, `.agents/relay.toml`, recording the highest entry of the update
skill's `MIGRATIONS.md` it has been reviewed against and what the maintainer
put off or turned down; an update offers only the entries after it, each with
a **Detect** and an **Apply** line. Migration
levels are their own numbers, not the plugin's version: most releases change
how a skill runs and need nothing from repositories. Entries for the
git-ignored `.relay/` files are `local` and checked on every update, since the
stamp travels with the repository and they do not. Guessing what a repository
lacks from its files alone, as the update did before, was ruled out: it could
not tell a change the maintainer declined from one never offered. `relay:go`
suggests the update when the stamp is behind, as it suggests a release, and
never runs it. Changed 2026-11: the update moved from a section of
`relay:setup` to its own skill, because it recurs through a repository's life,
`relay:go` was sending set-up repositories to a skill named for first-time
setup, and Stamp puts the migrations file beside the skill that applies it.
`relay:setup` keeps the templates and the moves adoption also needs (its §3).
It is named `update` rather than `migrate` because `relay:setup` already uses
"migrate" for moving a repository onto the relay, and because the skill also
changes settings.

*Where:* `skills/update/SKILL.md`, `skills/update/MIGRATIONS.md`,
`skills/setup/templates/relay.toml`, `skills/go/SKILL.md` §5.

## DEC-14: A release ends with the local install (2026-12)

`relay:release` finishes on the maintainer's machine: after every publication
channel has succeeded, it reinstalls the released tool from the working copy
when it is installed there as an editable uv tool, or runs the local install
step the repository's notes name. Otherwise the maintainer keeps running the
previous version's entry points and metadata until they remember to reinstall.
It runs last, so a failed publication never leaves the local copy ahead of
what users can get. It detects the editable install from uv's tool receipt
rather than from a setting, so no repository needs a migration for it.
Changed 2026-12: retired with `relay:release`; the local install belongs to
the repo's release tool (DEC-15).

*Where:* the repo's release tool.

## DEC-15: Releases belong to the repo's release tool (2026-12)

relay no longer cuts releases. AGENTS.md's *Releases* section names the tool
that does, so releases work the same in repositories that don't use relay.
relay keeps what only it can do: recording changes as they are made
(`relay:execute`'s changelog lines and commit types), noticing that
something is releasable (`relay:go` §4, `relay:project`'s closeout, the
band), and checking it is a safe moment (no chunk `executing` or
`awaiting review`), which moved from the release skill into the offer. On
the maintainer's yes, relay follows the *Releases* section; with none,
nothing is offered. The Releases setting is dropped: relay detects the
system, a `release-please-config.json` meaning release-please, otherwise a
*Releases* section meaning hand-cut, otherwise none, so the setting cannot
disagree with the repo. `relay:release` stays one release as a stub that
says where releases went, and `relay:update`'s migration 7 replaces pointers
to it. Keeping relay's own release skill was ruled out: it duplicated, for
relay repositories only, what a release tool does for every repository.
Changed 2026-12: the stub is gone, after the releases it was kept for (#45);
in the plugin, only migration 7 still names `relay:release`.

*Where:* `skills/go/SKILL.md` §4, `skills/setup/SKILL.md` §1,
`skills/update/MIGRATIONS.md` (7), `plugins/relay-band/hooks/register.tsx`.

## DEC-16: relay follows the sections other tools wrote (2026-12)

When AGENTS.md already has a section another tool wrote (an instructions
tool's *Workflow*, a release tool's *Releases*), relay adds to it or follows
it, and doesn't rewrite it: relay's own section says how relay applies it.
Rewriting it was ruled out because that tool's later updates and relay's edits
overwrite each other: an update brings the old rule back, or fails to apply
because the text changed. `relay:setup` therefore keeps the baseline's branch
and pull request rule ("One branch and pull request per change") as written,
and the Relay workflow section says that a chunk, a `relay:quick` change, and
a planning change are each one change, with their own branch names;
`relay:update`'s migration 8 undoes the earlier rewrite. Likewise, a
commit-message rule stays as written, and the Relay workflow section exempts
unit commits on a chunk branch from it (#40, migration 9). And a *Roadmap:
GitHub Issues* section stays as written: its presence turns issues on, in
place of an `Issues` setting, and the Relay workflow section says where
designs and chunk briefs live and how they link to issues (#41, migration 10).
Repository settings follow the same rule: `relay:setup` reads the merge
settings and branch rules the repo's own setup applied and asks only for what
relay needs (squash merges, merge commits for a separate release branch,
force-push blocked on `chunk/**`), as additions, noting them in the Relay
workflow section (#42, migration 11). The gate is the check command the
*Commands* section gives, and when CI runs is read from the workflows: the
Gate setting points to *Commands* (naming an interim command only while it
gives none), the CI setting is gone, and `relay:setup` no longer offers to
build a check command, only says one is missing (#43, migration 12).
The baseline follows it too: when a repo has no AGENTS.md, `relay:setup`
writes only what relay needs (a title, the decision-log pointer, its own
section, the CLAUDE.md import, and the log) and reports the missing project
description, *Commands*, and *Workflow* instead of writing them, since a
repo-setup or instructions tool may write them later (#52). A minimal
baseline for repos with nothing was ruled out for the same overlap.
When checks run follows it as well: which checks a commit, a finished change,
or a docs change needs, and the time budget, are the repo's policy, since they
apply to sessions that don't use relay too. The skills follow it wherever
AGENTS.md states it, whoever wrote it, and relay supplies only defaults for
what it leaves out (DEC-10; #78, migration 15).

*Where:* `skills/setup/SKILL.md` §0, §1, §2, §4, §5, and §7,
`skills/setup/templates/agents-section.md`, `skills/setup/templates/AGENTS.md`,
`skills/execute/SKILL.md` §2, the other skills' *Settings*,
`skills/update/SKILL.md` §4, `skills/update/MIGRATIONS.md` (8, 9, 10, 11, 12,
15).

## DEC-17: A stamp may name relay's former address (2026-12)

relay moved from `johnfoland/relay` to `chocs-cat/relay`, and a stamp's
`source` is the address relay is published from, so the new URL is now the
`source` in `MIGRATIONS.md` and in the stamp `relay:setup` writes.
Repositories stamped earlier carry the old one. `MIGRATIONS.md` lists it under
`former_sources`, and `relay:update` accepts a stamp with a listed address as
its own, with no end date, still stops on any other `source`, and offers
migration 14 to rewrite the line. This follows the Stamp spec: a stamp belongs
to a system when it names the system's `source` or one of its
`former_sources` (§3.4, §4.2), and only a migration changes the `source` of an
existing one. Stopping on the old address would have stopped the update in
every repository already stamped. Keeping the old URL as a fixed identifier
was ruled out: it needed no migration, but every new stamp would name an
address relay has left. The cost is that a relay older than 0.20.0 stops on a
rewritten stamp, so migration 14 has the maintainer update relay on every
machine first, and a repository that puts it off or declines it keeps working.
Changed 2026-12: this was a departure from the spec, with the old address
written into the skill, until the spec gained `former_sources` for a system
that moves (chocs-cat/stamp-spec#12); the address moved to the front matter
and what `relay:update` accepts stayed the same.

*Where:* `skills/update/SKILL.md` §1, `skills/update/MIGRATIONS.md` (front
matter and 14), `skills/setup/templates/relay.toml`.
