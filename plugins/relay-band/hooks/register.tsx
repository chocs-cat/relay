import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Handoff, HasTurn, NextAtStart, Releasable, Released, WasReleasable } from '../types'

// The heading relay:setup writes into AGENTS.md; every relay skill looks for it.
const RELAY_SECTION = /^## Relay workflow[ \t]*$/m

// Whether the conversation has had a model turn. Kept in session state, not
// $.session.turns(), because a /clear fires no session.start and the band's
// drawing is cached: only a state write (or an invalidate) redraws it.
const hasTurn = atom({ plugin: 'relay-band', key: 'hasTurn' } as const, false as HasTurn)

// What a turn compares the Next block against to tell whether this
// conversation queued a step, and the step it queued, once a turn that
// answered leaves the block changed. Both start over with the conversation.
const nextAtStart = atom({ plugin: 'relay-band', key: 'nextAtStart' } as const, null as NextAtStart)
const handoff = atom({ plugin: 'relay-band', key: 'handoff' } as const, null as Handoff)

// Whether something is waiting to be released, as relay:go §4 judges it: an
// open release-please pull request, or entries under a hand-cut changelog's
// Unreleased heading. Checked at a load, after each turn and after a /clear.
const releasable = atom({ plugin: 'relay-band', key: 'releasable' } as const, false as Releasable)

// Whether this conversation has seen something releasable, and whether a turn
// that answered has since left nothing to release: a release is done. A
// release leaves the Next block alone (DEC-4), so this, not a handoff, is what
// offers /clear after one.
const wasReleasable = atom({ plugin: 'relay-band', key: 'wasReleasable' } as const, false as WasReleasable)
const released = atom({ plugin: 'relay-band', key: 'released' } as const, false as Released)

// Chip colors: the step in the theme's accent, Release in the theme's blue
// wherever it sits, relay:update in the theme's green (as repokit's band draws
// its own update), /clear black on white.
const GO = { color: 'inverseText', backgroundColor: 'claude' }
const BLUE = { color: 'inverseText', backgroundColor: 'ide' }
const GREEN = { color: 'inverseText', backgroundColor: 'success' }
const PLAIN = { color: '#000000', backgroundColor: '#ffffff' }

// The section's setting that moves the status file, and where it is otherwise.
const STATUS_SETTING = /^- \*\*Status:\*\* `([^`]+)`/m
const DEFAULT_STATUS = '.relay/status.md'

// AGENTS.md's Releases section, whose instructions a release follows.
const RELEASES_SECTION = /^## Releases[ \t]*$/m

// The file whose presence means release-please, as relay:go §4 detects it.
const RELEASE_PLEASE_CONFIG = 'release-please-config.json'

// release-please's release pull request carries this label until it merges.
const PENDING_RELEASE = ['gh', 'pr', 'list', '--state', 'open', '--label', 'autorelease: pending', '--json', 'number']

// The highest entry in relay:update's MIGRATIONS.md. The band ships beside
// relay, not inside it, so it cannot read that file: tools/check.py keeps this
// in step with it.
const RELAY_LEVEL = 14

// The repository's stamp, and the level it records it was reviewed against.
const STAMP = '.agents/relay.toml'
const STAMP_LEVEL = /^level[ \t]*=[ \t]*(\d+)/m

// A merge reaches release-please's pull request a minute or so later, so a
// turn that left nothing releasable is checked again after these delays.
const RECHECK_MS = [30_000, 90_000, 180_000]

type Repo = { root: string; statusPath: string; releases: 'release-please' | 'hand-cut' | undefined }

// The repo's root, its status file's absolute path, and its release system, or
// undefined where the repo has no relay section. The root is the main working
// tree's, where the status file lives. The system is detected as relay:go §4
// does: none without a Releases section (there is nothing to follow), else
// release-please where its config file exists, else hand-cut.
const findRepo = async ($: EngineInterface): Promise<Repo | undefined> => {
  const root = (await $.session.repo())?.root ?? (await $.session.cwd())
  let agents: string
  try {
    agents = await $.fs.read(`${root}/AGENTS.md`)
  } catch {
    return undefined
  }
  const section = sectionAfter(agents, RELAY_SECTION)
  if (section === undefined) {
    return undefined
  }
  const path = STATUS_SETTING.exec(section)?.[1] ?? DEFAULT_STATUS
  const releases = sectionAfter(agents, RELEASES_SECTION) === undefined ? undefined : await systemOf($, root)
  return { root, statusPath: path.startsWith('/') ? path : `${root}/${path}`, releases }
}

const systemOf = async ($: EngineInterface, root: string): Promise<Repo['releases']> => {
  try {
    await $.fs.read(`${root}/${RELEASE_PLEASE_CONFIG}`)
    return 'release-please'
  } catch {
    return 'hand-cut'
  }
}

// Whether the repo has something to release; undefined whenever it cannot tell.
const isReleasable = async ($: EngineInterface, repo: Repo): Promise<boolean | undefined> => {
  try {
    if (repo.releases === 'release-please') {
      const { exitCode, stdout } = await $.process.run(PENDING_RELEASE, { cwd: repo.root, timeoutMs: 15_000 })
      const found: unknown = exitCode === 0 ? JSON.parse(stdout) : undefined
      return Array.isArray(found) ? found.length > 0 : undefined
    }
    if (repo.releases === 'hand-cut') {
      const changelog = await $.fs.read(`${repo.root}/CHANGELOG.md`)
      const unreleased = sectionAfter(changelog, /^## \[?Unreleased\]?.*$/im)
      return unreleased !== undefined && /^\s*[-*] \S/m.test(unreleased)
    }
  } catch {
    // No gh, no network, no changelog: offer nothing.
    return undefined
  }
  return false
}

// The text under the heading `heading` matches, up to the next `## ` heading.
const sectionAfter = (text: string, heading: RegExp) => {
  const match = heading.exec(text)
  if (!match) {
    return undefined
  }
  const body = text.slice(match.index + match[0].length)
  const end = body.search(/^## /m)
  return end < 0 ? body : body.slice(0, end)
}

// Whether the repo has relay changes it has not reviewed, as relay:go §5
// judges it: nothing is in flight, and there is no stamp or its level is
// below the latest. relay:update changes docs and settings, so it waits for
// the chunk in flight.
const isOutdated = async ($: EngineInterface, repo: Repo) => {
  let status: string | undefined
  try {
    status = await $.fs.read(repo.statusPath)
  } catch {
    status = undefined
  }
  const state = status === undefined ? undefined : sectionAfter(status, /^## In flight[ \t]*$/m)
  const inFlight = /^- \*\*State:\*\*\s*(.*)$/m.exec(state ?? '')?.[1]?.trim()
  if (inFlight !== undefined && inFlight !== 'none') {
    return false
  }
  let stamp: string
  try {
    stamp = await $.fs.read(`${repo.root}/${STAMP}`)
  } catch {
    return true
  }
  const level = STAMP_LEVEL.exec(stamp)?.[1]
  return level === undefined || Number(level) < RELAY_LEVEL
}

const plain = (text: string) => text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim()

// The status file's Next block, as written, or null where there is none.
const readNextBlock = async ($: EngineInterface, statusPath: string) => {
  let status: string
  try {
    status = await $.fs.read(statusPath)
  } catch {
    return null
  }
  return sectionAfter(status, /^## Next[ \t]*$/m) ?? null
}

// The Next block's fields (`- **Run:** …`, continuation lines indented), as
// the relay skills write them; a hint is shown only when a step is queued.
const hintOf = (block: string | null) => {
  if (block === null) {
    return undefined
  }
  const fields: Record<string, string> = {}
  let field: string | undefined
  for (const line of block.split('\n')) {
    const start = /^- \*\*(\w[\w ]*):\*\*(.*)$/.exec(line)
    if (start) {
      const [, name = '', value = ''] = start
      field = name
      fields[field] = value
    } else if (field !== undefined && /^\s+\S/.test(line)) {
      fields[field] += ` ${line}`
    } else {
      field = undefined
    }
  }
  const run = plain(fields.Run ?? '')
  if (run === '' || run === '—' || run === '-') {
    return undefined
  }
  const why = plain(fields.Why ?? '')
  return why === '' ? run : `${run} · ${why}`
}

// The conversation's first turn, or a resumed session's start, takes the Next
// block that a later turn's handoff is measured against.
const begin = async ($: EngineInterface, repo: Repo | undefined) => {
  if (await read($, hasTurn)) {
    return
  }
  const block = repo === undefined ? null : await readNextBlock($, repo.statusPath)
  await update($, nextAtStart, () => block)
  await update($, hasTurn, () => true)
}

// What one load of the module keeps: the repo, read from AGENTS.md once, and
// the release checks still waiting.
type Band = { repo?: Promise<Repo | undefined>; rechecks: { cancel: () => void }[] }

const findOnce = ($: EngineInterface, band: Band) => (band.repo ??= findRepo($))

const cancelRechecks = (band: Band) => {
  for (const timer of band.rechecks) {
    timer.cancel()
  }
  band.rechecks = []
}

// After a turn that answered, a definite "nothing to release" in a
// conversation that saw something releasable marks the release done.
const checkRelease = async ($: EngineInterface, found: Repo, afterAnswer: boolean) => {
  const value = await isReleasable($, found)
  await update($, releasable, () => value === true)
  if (value === true) {
    await update($, wasReleasable, () => true)
  } else if (value === false && afterAnswer && (await read($, wasReleasable))) {
    await update($, released, () => true)
  }
  return value === true
}

// Release checks run beside the hooks, not in them: gh can take seconds.
// While release-please has not yet opened its pull request after a turn, the
// check runs again; a new turn cancels what is still waiting.
const watchRelease = ($: EngineInterface, band: Band, found: Repo | undefined, afterAnswer = false) => {
  cancelRechecks(band)
  if (found?.releases === undefined) {
    return
  }
  void checkRelease($, found, afterAnswer).then(value => {
    if (!value && found.releases === 'release-please') {
      band.rechecks = RECHECK_MS.map(ms => $.clock.after(ms, () => void checkRelease($, found, afterAnswer)))
    }
  })
}

export const register: Register = on => {
  // AGENTS.md is read once per load. The status file is read at each drawing
  // and each turn's end, so a /clear's redraw shows the step the last
  // conversation queued.
  const band: Band = { rechecks: [] }

  // A resumed session starts with turns of its own.
  on('session.start', async ($, e, next) => {
    const found = await findOnce($, band)
    if ((await $.session.turns()) > 0) {
      await begin($, found)
    }
    watchRelease($, band, found)
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      cancelRechecks(band)
      await begin($, await findOnce($, band))
      await update($, handoff, () => null)
      await update($, released, () => false)
    }
    return next(e)
  })

  // A turn that answered and left a queued step in a Next block the
  // conversation did not start with has handed off: offer /clear, after which
  // the go button runs that step in a fresh conversation. An interrupted or
  // failed turn offers nothing, whatever it wrote.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined || e.reason !== 'answer') {
      return result
    }
    const found = await findOnce($, band)
    if (found === undefined) {
      return result
    }
    const block = await readNextBlock($, found.statusPath)
    const hint = block === (await read($, nextAtStart)) ? undefined : hintOf(block)
    await update($, handoff, () => hint ?? null)
    watchRelease($, band, found, true)
    return result
  })

  // A /clear starts a fresh conversation in the same process.
  on('session.end', { reason: 'clear' }, async ($, e, next) => {
    const result = await next(e)
    await update($, hasTurn, () => false)
    await update($, handoff, () => null)
    await update($, wasReleasable, () => false)
    await update($, released, () => false)
    watchRelease($, band, await findOnce($, band))
    $.ui.invalidate('ui.render')
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const isBusy = e.props.hasSurvey || e.props.isWorking || e.props.view.agentId !== undefined
    if (isBusy) {
      return next(e)
    }
    const found = await findOnce($, band)
    if (found === undefined) {
      return next(e)
    }
    // undefined before the first turn (offer relay:go), null after a turn
    // that queued nothing new (no step on the left), else the queued step.
    const queued = (await read($, hasTurn)) ? await read($, handoff) : undefined
    const offersClear = typeof queued === 'string' || (queued !== undefined && (await read($, released)))
    const hint = queued === undefined ? hintOf(await readNextBlock($, found.statusPath)) : undefined
    // Release only where no step is queued: relay:go never starts one unasked
    // (DEC-4), so the maintainer's press is the decision. It runs
    // `relay:go release`, which checks nothing is in flight and follows the
    // Releases section (DEC-15).
    const offersRelease = (await read($, releasable)) && hint === undefined && typeof queued !== 'string'
    const offersUpdate = await isOutdated($, found)

    const { Box, Button, Text } = $.ui.resolve(e)
    const run = (command: string, args = '') => () =>
      $.command.run({ command, args }).catch((error: unknown) => {
        $.ui.toast(`relay-band: ${error instanceof Error ? error.message : String(error)}`)
      })

    // The terminal's Button chrome pads its label (`[ label ]`); a plain Button
    // holding one filled Text draws a chip instead. It stays one Text: the
    // pointer and the focus invert each child, so parts of different colors
    // would each flip their own way. Other surfaces draw a native button
    // either way, so they keep the label. The marks sit outside the Buttons,
    // so a hover leaves them alone.
    const chip = (
      key: string,
      label: string,
      text: string,
      colors: { color: string; backgroundColor: string },
      onPress: () => void,
      native: { variant: 'primary' | 'secondary'; hotkey?: string },
    ) =>
      e.surface === 'terminal' ? (
        <Button key={key} label={label} plain onPress={onPress}>
          <Text bold {...colors}>
            {text}
          </Text>
        </Button>
      ) : (
        <Button key={key} label={label} {...native} onPress={onPress} />
      )

    const release = (beside: boolean) =>
      chip('relay-release', '/relay:go release', ' ▶ Release ', BLUE, run('relay:go', 'release'), {
        variant: beside ? 'secondary' : 'primary',
        hotkey: 'r',
      })

    // The step on the left: relay:go in a fresh conversation, the step a
    // handoff queued once a turn has made one, and Release beside or
    // in place of those when nothing is queued and something is releasable.
    const step =
      queued === undefined
        ? [
            chip('relay-go', '/relay:go', ' ▶ relay:go ', GO, run('relay:go'), { variant: 'primary', hotkey: 'g' }),
            ...(offersRelease ? [<Text key="relay-gap"> </Text>, release(true)] : []),
            ...(hint === undefined
              ? []
              : [
                  <Box key="relay-hint" flexShrink={1}>
                    <Text dimColor wrap="truncate-end">{` ${hint}`}</Text>
                  </Box>,
                ]),
          ]
        : queued === null
          ? offersRelease
            ? [release(false)]
            : []
          : [
              <Box key="relay-queued" flexShrink={1}>
                <Text dimColor wrap="truncate-end">{`queued: ${queued}`}</Text>
              </Box>,
            ]

    // Nothing to offer: the band draws nothing.
    if (step.length === 0 && !offersClear && !offersUpdate) {
      return next(e)
    }

    // On the right: relay:update while the repo has relay changes it has not
    // reviewed, and /clear after a handoff or a release, which starts the
    // next conversation whose band then offers relay:go.
    return (
      <Box justifyContent="space-between">
        <Box flexShrink={1}>
          {step.length > 0 && <Text color="claude">⇄ </Text>}
          {step}
        </Box>
        {(offersUpdate || offersClear) && (
          <Box flexShrink={0} columnGap={1}>
            {offersUpdate &&
              chip('relay-update', '/relay:update', ' ↑ relay:update ', GREEN, run('relay:update'), {
                variant: 'secondary',
                hotkey: 'u',
              })}
            {offersClear && <Text>⌫</Text>}
            {offersClear &&
              chip('relay-clear', '/clear', ' /clear ', PLAIN, run('clear'), { variant: 'secondary', hotkey: 'c' })}
          </Box>
        )}
      </Box>
    )
  })
}
