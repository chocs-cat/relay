---
stamp: 1
system: relay
source: https://github.com/chocs-cat/relay
former_sources: [https://github.com/johnfoland/relay]
---

# relay migrations

Each entry is a change to what `relay:setup` puts in a repository that
repositories set up earlier may want. A repository records the highest entry
it has been reviewed against in its stamp, `.agents/relay.toml`, and
`relay:update` offers the entries after it. `templates/` paths below are in
the setup skill's folder (`../setup/templates/`).

A change to the relay that existing repositories should pick up (a template,
a setting, the shape of a process file, what the docs should hold) adds an
entry here with the next number, newest first. A change only to how a skill
runs does not. Each entry has a **Detect** line (how to tell whether the
repository already has it) and an **Apply** line (how to bring it up to it),
and may name what it **Requires**, what it **Supersedes**, and its **Scope**:
`local` when it changes the git-ignored files under `.relay/`, which the
stamp cannot vouch for, so they are checked on every update.

## 15: The gate runs once per change, unless the repo says otherwise

- **Since:** relay 0.21.0
- **Detect:** the `## Relay workflow` section does not carry relay's old
  sentence, that the gate "passes before every unit commit and push". Its
  settings either say when the gate runs as `templates/agents-section.md`
  does, or carry a rule the repository wrote for itself (a reworded **Gate**
  line, a **Unit checks** line).
- **Apply:** when checks run is the repository's policy, and relay's defaults
  fill in only what it leaves out (DEC-16). In the **Gate** line, replace that
  one sentence with the template's sentences on when the gate runs, and keep
  the rest of the line, its interim command included, and the **Gate budget**
  value. Keep any rule the repository wrote for itself, there or in another
  section, word for word. Tell the maintainer the trade-off: units commit
  sooner, and a break in unrelated code shows up at the end of a chunk
  instead of at the unit that caused it. If another section asks for the full
  check on every commit or push (often *Commands*), that rule still holds, so
  every unit still runs it: say so, and ask whether they want to change it. A
  repository that declines this entry keeps the gate on every unit commit,
  since the skills follow the sentence it kept.

## 14: The stamp names relay's new repository

- **Since:** relay 0.20.0
- **Detect:** the stamp's `source` is `https://github.com/chocs-cat/relay`,
  or the repository has no stamp yet (the one this update writes carries it).
- **Apply:** relay moved from `https://github.com/johnfoland/relay`, and the
  stamp still names that address. A relay older than 0.20.0 takes the new one
  for another system's, and its `relay:update` stops. So first ask the
  maintainer to update relay on every machine, and in every agent, that runs
  it in this repository; if they can't yet, put this entry off. Then change
  the stamp's `source` line to `https://github.com/chocs-cat/relay` and
  nothing else in the file for this entry. A repository that puts this off or
  declines it keeps working: `relay:update` accepts the former address for
  good (DEC-17).

## 13: The relay section does not assume a *Workflow* section exists

- **Since:** relay 0.19.1
- **Detect:** the `## Relay workflow` section's branch-and-PR paragraph begins
  "When AGENTS.md has a *Workflow* section" instead of assuming one is present.
- **Apply:** replace that paragraph's opening, up to the list of branches,
  with the wording in `templates/agents-section.md`, so the
  one-branch-per-change rule stands on its own even in repositories without a
  *Workflow* section.

## 12: The gate comes from the *Commands* section, and CI from the workflows

- **Since:** relay 0.15.0
- **Detect:** the `## Relay workflow` section's **Gate** line points to the
  *Commands* section's check command and names no command of its own, except
  as the interim while *Commands* gives none; the section has no **CI** line.
- **Apply:** relay no longer records the gate command or the CI workflow,
  which AGENTS.md's *Commands* section and `.github/workflows/` already
  describe and the repo's own tools keep (DEC-16). Replace the **Gate** line
  with the one from `templates/agents-section.md`, keeping **Gate budget**,
  and delete the **CI** line. If *Commands* gives no command that runs every
  check, keep the old command as the line's interim, and say in the report
  that the repo has no check command and should add one, run by CI too, with
  whatever tool or process it uses for its setup; do not build one here. If
  the old line named a different command from the one *Commands* gives, or
  said CI runs the same targets while no workflow runs the check command,
  say so in the report and ask which the maintainer means.

## 11: relay asks only for the repository settings it needs

- **Since:** relay 0.15.0
- **Detect:** the `## Relay workflow` section has a **Repository settings**
  line.
- **Apply:** relay no longer recommends a full set of repository settings,
  which the repo's own setup may own and reapply (DEC-16). Read the current
  merge settings and branch rules, and check only what relay needs, as
  `../setup/SKILL.md` §5 lists: squash merges allowed, merge commits allowed
  when there is a separate release branch, and force-push blocked on
  `chunk/**`. Ask before changing any, and change nothing else: leave every
  other setting, protection rule, and ruleset as it is, including ones an
  earlier setup recommended. Then add the **Repository settings** line from
  `templates/agents-section.md` to the section's settings, after
  **Environment**, saying whether GitHub enforces the `chunk/**` rule (on a
  private repository on a free plan it refuses with HTTP 403, and the line
  says so).

## 10: Issues follow the *Roadmap* section, not a setting

- **Since:** relay 0.15.0
- **Detect:** the `## Relay workflow` section has no **Issues** setting line
  and has the issues paragraph from `templates/agents-section.md` (it begins
  "When AGENTS.md has a *Roadmap: GitHub Issues* section"), and the *Roadmap*
  section says nothing about project files or chunk briefs.
- **Apply:** relay no longer keeps an **Issues** setting or rewrites the
  *Roadmap* section, which another tool may own and update (DEC-16): a
  `## Roadmap: GitHub Issues` section means issues are on. In the *Roadmap*
  section, put back the wording `relay:setup` refined: find it in AGENTS.md's
  history (`git log -p -S "project file" -- AGENTS.md`), and if none turns
  up, delete the sentences about project files and chunk briefs and keep the
  rest. In the `## Relay workflow` section, delete the **Issues** setting's
  line and add the issues paragraph from `templates/agents-section.md` after
  the release paragraph. If the setting said `none` while that section
  exists, or said issues were on while AGENTS.md has no section with that
  heading, say in the report that relay now goes by the section, and ask
  whether that is what the maintainer wants.

## 9: Unit commits are exempt from commit-message rules, said once

- **Since:** relay 0.15.0
- **Requires:** 8
- **Detect:** the `## Relay workflow` section's branches paragraph says unit
  commits on a chunk branch are exempt from the repository's commit-message
  rules, and no other section of AGENTS.md narrows a commit-message rule for
  relay (such as Conventional Commits required for pull request titles only,
  with a note about chunk branches).
- **Apply:** relay no longer edits another section's commit-message rule,
  which another tool may own and update (DEC-16). Put back the rule
  `relay:setup` narrowed, usually in the *Releases* section: find its
  original wording in AGENTS.md's history
  (`git log -p -S "pull request titles" -- AGENTS.md`), and if none turns up,
  make it cover commit messages again and drop its note about chunk
  branches. In the
  `## Relay workflow` section, append to the branches paragraph the sentences
  from `templates/agents-section.md` that begin "Pull requests squash-merge".

## 8: The baseline *Workflow* rule stays as written

- **Since:** relay 0.15.0
- **Detect:** AGENTS.md's *Workflow* section states no relay-specific branch
  rule (no "per chunk", `chunk/`, or `plan/<slug>`), and the
  `## Relay workflow` section has the paragraph saying how relay applies the
  *Workflow* section's branch rules.
- **Apply:** relay no longer rewrites the baseline's branch rule, which
  another tool may own and update (DEC-16). In the *Workflow* section, put
  back the rule `relay:setup` replaced: find its original wording in
  AGENTS.md's history (`git log -p -S chunk -- AGENTS.md`), and if none turns
  up, write the general rule ("One branch and pull request per change"). In
  the `## Relay workflow` section, replace the paragraph that begins "Code
  reaches the integration branch" with the two from
  `templates/agents-section.md` (the branches paragraph and the one after
  it).

## 7: Releases follow the *Releases* section, not `relay:release`

- **Since:** relay 0.15.0
- **Detect:** AGENTS.md names `relay:release` nowhere, and its
  `## Relay workflow` section has no **Releases** setting line.
- **Apply:** relay no longer cuts releases: it offers one when something is
  releasable and no chunk is in flight, and on a yes follows the *Releases*
  section, whose tool cuts it. It tells the release system from the repo (a
  `release-please-config.json` means release-please; otherwise a *Releases*
  section means hand-cut; otherwise none). In the *Releases* section, replace
  each pointer to `relay:release` with a plain explanation: relay offers a
  release when one is waiting, and cutting it needs a release tool described
  in this section; keep the rest of the section (changelog paths, tags,
  versioning, publication) as it is. In the `## Relay workflow` section,
  delete the **Releases** setting's line and replace the `relay:release`
  bullet with the release paragraph from `templates/agents-section.md`. Say
  in the report what this means for the repo: if its *Releases* section names
  no tool that cuts a release, it has none until one is described there.

## 6: Design docs hold contracts, not specs

- **Since:** relay 0.7.0
- **Detect:** no authority doc reads as a spec: no exact UI strings, screen
  layouts, key or cursor rules, or step-by-step UI behavior beyond the
  contract they serve, and no finished delivery-stage plan. A doc over about
  a thousand lines almost always fails this.
- **Apply:** one doc at a time, with the maintainer's go-ahead for each.
  First measure it and say in outcome terms what would go ("the design doc
  drops from about 4,700 lines to about 600: the contracts stay, screen
  layouts and exact wording go, since the code and tests record them"). Keep
  the contracts (interfaces between parts, stored and emitted formats, a
  CLI's output, compatibility and migration rules, failure behavior a user
  sees) and the reasoning behind real choices; remove what the code and its
  tests record. Fold a finished delivery-stage plan into the doc that
  describes current behavior, keeping its contracts only, and remove the
  plan; git history keeps the original. Keep section numbers that code or
  the decision log cites, or update those citations in the same change. Do
  not touch code or tests: if the gate is over its budget or timing tests
  are flaky, offer a project or a `relay:quick` for that instead.

## 5: Decision-log entries are choices the maintainer made

- **Since:** relay 0.7.0
- **Detect:** the decision log's header says an entry is a choice with real
  alternatives that the maintainer ruled on, and changes are recorded as one
  "Changed YYYY-MM: … because …" line; no entry carries "Clarified on" or
  "Amended on" add-ons.
- **Apply:** bring the header's rules in line with `templates/decisions.md`.
  Never delete an entry or reuse an ID: code cites them. Fold each entry's
  "Clarified on" and "Amended on" add-ons into its current wording, keeping
  one "Changed YYYY-MM: … because …" line where the decision really changed.
  Shrink an entry that records an implementation detail rather than a choice
  the maintainer made to one line: "Retired YYYY-MM: an implementation
  detail; the code and its tests record it." Show the maintainer the list of
  entries to retire before retiring them.

## 4: Short checklists and the current process-file text

- **Scope:** local
- **Since:** relay 0.7.0
- **Detect:** each checklist has at most twenty entries of two or three
  lines, and the checklists' and the projects index's explanatory text
  matches the templates (they mention twenty entries and `relay:quick`).
- **Apply:** cut each checklist to its twenty most useful entries, each the
  shape and its provenance in two or three lines; merge near-duplicates and
  retire entries the gate or a test now catches, leaving their numbers
  unused. Replace the explanatory text of both checklists and the projects
  index (§1, §4, §5) with the templates', and the project template's *Design
  questions* paragraph with the template's.

## 3: The status file holds the present

- **Scope:** local
- **Since:** relay 0.7.0
- **Detect:** the status file has a *Now* section and *Follow-ups*, and no
  *Where this stands*, *Last review*, or *Decisions by chunk*.
- **Apply:** rewrite it to `templates/status.md`'s shape: *Now* is the
  current state in at most three lines; the *Next* and *In flight* blocks
  keep their values; open follow-ups move to *Follow-ups*; the history goes,
  since git, the pull requests, and the project ledgers hold it.

## 2: The relay section names `relay:quick`, a gate budget, and risky changes

- **Since:** relay 0.7.0
- **Detect:** the `## Relay workflow` section lists `relay:quick` and has
  **Gate budget** and **Risky changes** settings.
- **Apply:** ask the maintainer for the gate budget (offer the gate's
  current time, rounded up) and for any risky areas beyond the defaults
  (stored data, job handling, work in progress, security, release
  machinery), then replace the section's prose from
  `templates/agents-section.md`, keeping every existing setting's value and
  adding the two new ones. If the gate is already over the budget the
  maintainer chose, say so and offer a project or a `relay:quick` to bring it
  down.

## 1: Baseline

Everything `relay:setup` put in a repository before migrations existed
(relay 0.6 and earlier). Nothing to apply: a repository with no stamp starts
its review at the entries that follow.
