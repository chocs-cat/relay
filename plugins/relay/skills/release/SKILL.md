---
name: release
description: Retired. relay no longer cuts releases; a repo's releases follow its AGENTS.md "Releases" section and the release tool it names, and relay:go offers a release when something is releasable. This stub only says so. Use for "relay:release", so a habitual call gets an answer.
---

# Releases moved to the Releases section

relay no longer cuts releases. Do not cut one from this skill, and do not
reconstruct its old steps from memory.

Tell the user, in a few plain lines:

- Releases now follow AGENTS.md's *Releases* section and the release tool it
  names, so they work the same in repositories that don't use relay.
- relay still records changes as they are made and notices when something is
  releasable: `relay:go` offers a release once nothing is in flight, and
  `relay:go release` asks for one now. On a yes, it follows the *Releases*
  section.

Then read AGENTS.md. If it has a *Releases* section, quote what it says cuts a
release. If the section still names `relay:release`, or names nothing that
cuts a release, say the repo needs a release tool described there, and that
`relay:update` replaces the old pointer. With no *Releases* section, say the
repo has no release instructions yet.

This skill is removed in a later release.
