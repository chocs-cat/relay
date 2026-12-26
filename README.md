<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img alt="relay" src="docs/logo-light.svg" height="64">
</picture>

Plan, build, review and release work in chunks with Claude Code and Codex.
relay is a planner/executor workflow, packaged as a plugin for both agents:
each step runs in a fresh session, and the sessions hand work to one another
through local process files and pull requests, so no step depends on a
conversation's memory.

## How it works

Larger work is cut into **chunks**: short briefs that one session builds and
another reviews. A small change takes one session instead. Design docs hold
the contracts and the choices the maintainer made, not specs: wording,
layout, and internal structure are left to the session that builds them, and
the code and its tests are their record. Every step ends with a few plain
lines for the maintainer (what changed, what is worth trying, what is next)
and, during a project, a map of its steps and where each stands.
Seven skills run the work, and an eighth runs whichever comes next:

| Skill | What it does |
|---|---|
| `relay:go` | Reads the status file and runs the next step. Start every fresh session with it. |
| `relay:project` | Shapes an idea into settled design and an ordered delivery plan; makes design changes; closes projects. |
| `relay:quick` | Makes a small change in one session: builds it, opens the pull request, and merges it once CI is green. A risky change (stored data, job handling, work in progress) goes to `relay:review` instead. |
| `relay:plan` | Cuts the next chunk brief: the contracts the chunk must meet, not the details. |
| `relay:execute` | Builds the brief unit by unit, with tests at its boundaries, on its own branch and draft pull request. |
| `relay:review` | Reviews the chunk against the design docs and a short checklist, then sends it back or merges it. |
| `relay:setup` | Adds the workflow to a repository, or adopts a planner/executor process it already has. |
| `relay:update` | Brings a repository set up by an earlier relay up to date, offering each change since its last review, and changes its relay settings. `relay:go` only ever suggests it. |

In Claude Code a skill runs as `/relay:<skill>`; in Codex, as
`$relay:<skill>`.

The design docs and a decision log in the repository are the authority; the
process files (status, briefs, projects, checklists) stay local in a
git-ignored `.relay/` directory, and each chunk's remote record is its pull
request.

## Install

**Claude Code:**

```sh
claude plugin marketplace add chocs-cat/relay
claude plugin install relay@relay
```

**Codex:**

```sh
codex plugin marketplace add chocs-cat/relay
codex plugin add relay@relay
```

**The band (Claude Code only, optional):** a second plugin, `relay-band`,
puts a `▶ relay:go` button above the prompt in a fresh session of a
repository whose `AGENTS.md` has a *Relay workflow* section, followed by the
step the status file's *Next* block has queued, when there is one. It hides
once the conversation's first turn starts and comes back after `/clear`.
Click it, or press ctrl+x tab to focus the band and then Enter (or `g` on the
desktop app). When a turn ends with an answer and has queued a step the
conversation did not start with, the band shows that step in place of the
button and offers `/clear` at its right edge (`c` on the desktop app), so the
next step starts in a fresh conversation. When nothing is queued and
something is waiting to be released (an open release-please pull request, or
entries under a hand-cut changelog's *Unreleased* heading), the band offers
`▶ Release` (`r` on the desktop app), which runs `relay:go release`, beside `relay:go` in a fresh
conversation or alone after a turn; it checks with `gh`, again for a few
minutes after a turn while release-please opens its pull request. Once a turn
has released what the conversation found releasable, the band offers `/clear`
as it does after a handoff. While the repository has relay changes it has not
reviewed (its `.agents/relay.toml` stamp is missing or below the installed
relay's latest level) and no chunk is in flight, the band offers
`↑ relay:update` at its right edge (`u` on the desktop app), which runs
`relay:update`.

```sh
claude plugin install relay-band@relay
```

Both need git and an authenticated [GitHub CLI](https://cli.github.com/)
(`gh`) in the repositories where you use the workflow.

## Usage

In a repository, start a session and run `relay:setup`. It writes the
*Relay workflow* section of `AGENTS.md` (creating `AGENTS.md`, a `CLAUDE.md`
that imports it, and a decision log if the repository has none) and the local
`.relay/` files. Then shape the first piece of work:

```text
/relay:project add an export command that writes CSV
/relay:quick the export drops the header row when the table is empty
```

From then on, open a fresh session for each step and run `/relay:go` (or
`$relay:go` in Codex). It tells you which step it is running and why, and asks
when the next step is not clear.

After you update the plugin, `relay:go` says when a new version has changes
for your repository. Run `relay:update` to choose which to apply, or to change
a relay setting.

## Releases

relay doesn't cut releases: the tool your `AGENTS.md`'s *Releases* section
names does, so releases work the same with or without relay. relay keeps the
parts only it knows. Sessions record changes as they make them (changelog
lines under a hand-cut changelog, Conventional Commit titles under
release-please), and when something is waiting to be released and no chunk
is being built or reviewed, `relay:go` offers a release. On a yes, it follows
the *Releases* section; `relay:go release` asks for one directly. Without a
*Releases* section, nothing is offered.

relay tells the release system from the repository: a
`release-please-config.json` means release-please; otherwise a *Releases*
section means hand-cut releases from the changelog. Any release tool will do;
[repokit](https://github.com/johnfoland/repokit) is one option.

## Development

`make check` runs everything CI runs: `tools/check.py` (manifests, skill
frontmatter, cross-references between skills), its tests,
[`stamp-check`](https://github.com/chocs-cat/stamp-spec) (the migrations file and
the stamps in `.agents/`), and `claude plugin validate` when Claude Code is
installed. It needs [uv](https://docs.astral.sh/uv/). To try a change
without installing it, start Claude Code with `claude --plugin-dir plugins/relay`
(add `--plugin-dir plugins/relay-band` for the band). `make check` also runs the
band's tests with `claude plugin test`.

## License

MIT; see [LICENSE](LICENSE).
