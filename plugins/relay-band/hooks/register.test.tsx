import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const ROOT = '/work/app'

// gh's output, never cut short.
const WHOLE = { isStdoutTruncated: false, isStderrTruncated: false }

const props = (isWorking = false) => ({
  hasSurvey: false,
  isCollapsed: false,
  isWorking,
  maxRows: 10,
  bodyColumns: 80,
  scroll: { offset: 0, bodyRows: 9 },
  view: {},
})

// Stands in for the engine beneath the plugin: its own band, the session's
// prompt count, its repository, the files in it, and gh, which answers
// `prs()` and records each command it is asked to run in `ran`.
const session = (
  on: On,
  {
    turns = 0,
    files = {} as Record<string, string>,
    prs = (): number[] | undefined => [],
    ran = [] as string[][],
  } = {},
) => {
  on('process.run', (_$, e) => {
    ran.push([...e.argv])
    const found = prs()
    return {
      value:
        found === undefined
          ? { exitCode: 1, stdout: '', stderr: 'gh: not logged in', ...WHOLE }
          : { exitCode: 0, stdout: JSON.stringify(found.map(number => ({ number }))), stderr: '', ...WHOLE },
    }
  })
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box key="engine" />
  })
  on('session.turns', () => ({ value: turns }))
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('session.end', (_$, e) => ({ sessionId: e.sessionId }))
  on('turn.start', (_$, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_$, e) => ({ text: e.answer }))
  on('session.repo', () => ({ value: { root: ROOT, remote: null, internal: false, name: null } }))
  on('fs.read', (_$, e) => {
    const text = files[e.path]
    if (text === undefined) {
      throw new Error(`ENOENT: ${e.path}`)
    }
    return { value: text }
  })
}

const RELAY_AGENTS = '# app\n\n## Commands\n\n- make check\n\n## Relay workflow\n\n- Gate: make check\n'

// A Releases section says how to release; release-please's config file says
// which system it is. Without the section, nothing is offered.
const RELEASES_AGENTS = `${RELAY_AGENTS}\n## Releases\n\n- Cut with the release tool.\n`
const RELEASE_PLEASE = { [`${ROOT}/AGENTS.md`]: RELEASES_AGENTS, [`${ROOT}/release-please-config.json`]: '{}' }
const HAND_CUT_AGENTS = RELEASES_AGENTS

// relay:update's stamp, at a level no migration has reached yet: current.
const STAMP = `${ROOT}/.agents/relay.toml`
const CURRENT = 'stamp = 1\nlevel = 9999\n'

const status = (run: string, why: string) =>
  `# Status\n\n## Next\n\n- **Run:** ${run}\n- **Why:** ${why}\n- **Set by:** \`relay:plan\`, 2026-10-10\n\n## In flight\n\n- **State:** none\n`

const complete = (reason: 'answer' | 'aborted' | 'error' = 'answer') => ({
  answer: 'done',
  durationMs: 1,
  isAborted: reason === 'aborted',
  turnId: 't1',
  reason,
})

for (const surface of ['terminal', 'desktop'] as const) {
  const mount = ($: Engine, isWorking = false) =>
    $.ui.mount({ plugin: 'relay-band', surface, component: 'AbovePrompt', props: props(isWorking) })

  test(`${surface}: a fresh session in a relay repo shows the button, and pressing it runs relay:go`, async ($, on) => {
    const ran: string[] = []
    session(on, { files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })
    on('command.run', (_$, e) => {
      ran.push(e.command)
      return {}
    })

    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()

    await ui.press({ key: 'relay-go' })
    expect(ran).toEqual(['relay:go'])
  })

  test(`${surface}: no /exit, and nothing drawn after a turn that queued nothing`, async ($, on) => {
    const files = relayFiles()
    session(on, { files })

    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-exit' })).toBeUndefined()
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await $.turn.complete(complete())
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
    await handOff($, files)
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'relay-exit' })).toBeUndefined()
  })

  test(`${surface}: hidden once a turn starts`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
  })

  test(`${surface}: hidden in a resumed session`, async ($, on) => {
    session(on, { turns: 3, files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    expect(await (await mount($)).find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
  })

  test(`${surface}: back after a /clear`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
  })

  test(`${surface}: stays hidden after an end that is not a /clear`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await $.session.end({ reason: 'resume', sessionId: 's1', resume: { id: 's1' } })
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
  })

  test(`${surface}: hidden while a turn runs`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })

    expect(await (await mount($, true)).find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
  })

  test(`${surface}: hidden where AGENTS.md has no Relay workflow section`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: '# app\n\nSee the *Relay workflow* notes elsewhere.\n' } })

    expect(await (await mount($)).find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
  })

  test(`${surface}: hidden where the repository has no AGENTS.md`, async ($, on) => {
    session(on)

    expect(await (await mount($)).find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
  })

  test(`${surface}: shows the queued step beside the button`, async ($, on) => {
    session(on, {
      files: {
        [`${ROOT}/AGENTS.md`]: RELAY_AGENTS,
        [`${ROOT}/.relay/status.md`]: status('`relay:execute`', 'P0002-C03 is ready for an\n  executor.'),
      },
    })

    const hint = await (await mount($)).find({ type: 'Text', text: /relay:execute/ })
    expect(hint?.text).toBe(' relay:execute · P0002-C03 is ready for an executor.')
  })

  test(`${surface}: reads the status file where the settings put it`, async ($, on) => {
    const agents = `${RELAY_AGENTS}- **Status:** \`process/status.md\` (local)\n\n## Other\n\n- **Status:** \`elsewhere.md\`\n`
    session(on, {
      files: {
        [`${ROOT}/AGENTS.md`]: agents,
        [`${ROOT}/process/status.md`]: status('`relay:review`', 'P0002-C03 is awaiting review.'),
      },
    })

    expect(await (await mount($)).find({ type: 'Text', text: /relay:review/ })).toBeDefined()
  })

  test(`${surface}: no hint when nothing is queued`, async ($, on) => {
    session(on, {
      files: {
        [`${ROOT}/AGENTS.md`]: RELAY_AGENTS,
        [`${ROOT}/.relay/status.md`]: status('—', 'nothing is queued yet.'),
      },
    })

    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /queued/ })).toBeUndefined()
  })

  test(`${surface}: no hint without a status file`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: RELAY_AGENTS } })

    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
    expect(await ui.findAll({ type: 'Text', text: /·/ })).toHaveLength(0)
  })

  test(`${surface}: after a /clear, shows the step the last conversation queued`, async ($, on) => {
    const files = {
      [`${ROOT}/AGENTS.md`]: RELAY_AGENTS,
      [`${ROOT}/.relay/status.md`]: status('`relay:execute`', 'P0002-C03 is ready for an executor.'),
    }
    session(on, { files })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    files[`${ROOT}/.relay/status.md`] = status('`relay:review`', 'P0002-C03 is awaiting review.')
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
    expect(await ui.find({ type: 'Text', text: /relay:review/ })).toBeDefined()
  })

  // A turn that starts on the plan's handoff and ends having queued review.
  const handOff = async ($: Engine, files: Record<string, string>, reason?: 'answer' | 'aborted' | 'error') => {
    await $.turn.start({ text: '/relay:go', turnId: 't1' })
    files[`${ROOT}/.relay/status.md`] = status('`relay:review`', 'P0002-C03 is awaiting review.')
    await $.turn.complete(complete(reason))
  }

  const relayFiles = (): Record<string, string> => ({
    [`${ROOT}/AGENTS.md`]: RELAY_AGENTS,
    [STAMP]: CURRENT,
    [`${ROOT}/.relay/status.md`]: status('`relay:execute`', 'P0002-C03 is ready for an executor.'),
  })

  test(`${surface}: a turn that queues the next step offers /clear, and pressing it runs clear`, async ($, on) => {
    const ran: string[] = []
    const files = relayFiles()
    session(on, { files })
    on('command.run', (_$, e) => {
      ran.push(e.command)
      return {}
    })

    const ui = await mount($)
    await handOff($, files)
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
    const hint = await ui.find({ type: 'Text', text: /queued/ })
    expect(hint?.text).toBe('queued: relay:review · P0002-C03 is awaiting review.')

    await ui.press({ key: 'relay-clear' })
    expect(ran).toEqual(['clear'])
  })

  test(`${surface}: no /clear after a turn that left the Next block as it was`, async ($, on) => {
    session(on, { files: relayFiles() })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await $.turn.complete(complete())
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  for (const reason of ['aborted', 'error'] as const) {
    test(`${surface}: no /clear after a turn that ended ${reason}`, async ($, on) => {
      const files = relayFiles()
      session(on, { files })

      const ui = await mount($)
      await handOff($, files, reason)
      expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
    })
  }

  test(`${surface}: no /clear when the turn left nothing queued`, async ($, on) => {
    const files = relayFiles()
    session(on, { files })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    files[`${ROOT}/.relay/status.md`] = status('—', 'nothing is queued yet.')
    await $.turn.complete(complete())
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  test(`${surface}: /clear stays offered after a later turn that answered`, async ($, on) => {
    const files = relayFiles()
    session(on, { files })

    const ui = await mount($)
    await handOff($, files)
    await $.turn.start({ text: 'thanks', turnId: 't2' })
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
    await $.turn.complete({ ...complete(), turnId: 't2' })
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
  })

  test(`${surface}: after the /clear, the go button offers the queued step`, async ($, on) => {
    const files = relayFiles()
    session(on, { files })

    const ui = await mount($)
    await handOff($, files)
    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /relay:review/ })).toBeDefined()
  })

  test(`${surface}: no /clear where AGENTS.md has no Relay workflow section`, async ($, on) => {
    const files = { ...relayFiles(), [`${ROOT}/AGENTS.md`]: '# app\n' }
    session(on, { files })

    const ui = await mount($)
    await handOff($, files)
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  // A quick change that merged and left nothing queued.
  const finishQuick = async ($: Engine, files: Record<string, string>) => {
    await $.turn.start({ text: '/relay:quick', turnId: 't1' })
    files[`${ROOT}/.relay/status.md`] = status('—', 'nothing is queued.')
    await $.turn.complete(complete())
  }

  const pleaseFiles = () => ({ ...relayFiles(), ...RELEASE_PLEASE })

  test(`${surface}: a turn that leaves nothing queued offers Release while a release pull request is open`, async ($, on) => {
    const ran: string[] = []
    const files = pleaseFiles()
    const clock = mock.clock(on)
    session(on, { files, prs: () => [110] })
    on('command.run', (_$, e) => {
      ran.push(`${e.command} ${e.args}`)
      return {}
    })

    const ui = await mount($)
    await finishQuick($, files)
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()

    await ui.press({ key: 'relay-release' })
    expect(ran).toEqual(['relay:go release'])
  })

  test(`${surface}: Release appears once release-please opens its pull request`, async ($, on) => {
    let prs: number[] = []
    const files = pleaseFiles()
    const clock = mock.clock(on)
    session(on, { files, prs: () => prs })

    const ui = await mount($)
    await finishQuick($, files)
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()
    prs = [110]
    await clock.advance(30_000)
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeDefined()
  })

  test(`${surface}: a fresh conversation offers Release beside relay:go when nothing is queued`, async ($, on) => {
    const clock = mock.clock(on)
    session(on, { files: RELEASE_PLEASE, prs: () => [110] })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeDefined()
  })

  if (surface === 'terminal') {
    test(`${surface}: Release is drawn in the theme's blue, alone or beside relay:go`, async ($, on) => {
      const files = pleaseFiles()
      files[`${ROOT}/.relay/status.md`] = status('—', 'nothing is queued.')
      const clock = mock.clock(on)
      session(on, { files, prs: () => [110] })

      await $.session.start({ cwd: ROOT, surface, isInteractive: true })
      await clock.settle()
      const ui = await mount($)
      expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
      expect((await ui.find({ type: 'Text', text: / ▶ Release / }))?.props.backgroundColor).toBe('ide')

      await finishQuick($, files)
      await clock.settle()
      expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
      expect((await ui.find({ type: 'Text', text: / ▶ Release / }))?.props.backgroundColor).toBe('ide')
    })
  }

  test(`${surface}: no Release while a step is queued`, async ($, on) => {
    const files = pleaseFiles()
    const clock = mock.clock(on)
    session(on, { files, prs: () => [110] })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()
    await handOff($, files)
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()
  })

  test(`${surface}: no Release when gh fails`, async ($, on) => {
    const files = pleaseFiles()
    const clock = mock.clock(on)
    session(on, { files, prs: () => undefined })

    const ui = await mount($)
    await finishQuick($, files)
    await clock.advance(200_000)
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()
  })

  test(`${surface}: gh is not asked where release-please has no Releases section to follow`, async ($, on) => {
    const ran: string[][] = []
    const files = { ...relayFiles(), [`${ROOT}/release-please-config.json`]: '{}' }
    const clock = mock.clock(on)
    session(on, { files, prs: () => [110], ran })

    const ui = await mount($)
    await finishQuick($, files)
    await clock.advance(200_000)
    expect(ran).toEqual([])
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()
  })

  test(`${surface}: gh is not asked where the repo has no release system`, async ($, on) => {
    const ran: string[][] = []
    const files = relayFiles()
    const clock = mock.clock(on)
    session(on, { files, prs: () => [110], ran })

    const ui = await mount($)
    await finishQuick($, files)
    await clock.advance(200_000)
    expect(ran).toEqual([])
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()
  })

  // A release through the Releases section, merging release-please's pull request.
  const release = async ($: Engine, reason?: 'answer' | 'aborted' | 'error') => {
    await $.turn.start({ text: '/relay:go release', turnId: 't1' })
    await $.turn.complete(complete(reason))
  }

  test(`${surface}: a turn that releases what was releasable offers /clear`, async ($, on) => {
    let prs = [110]
    const clock = mock.clock(on)
    session(on, { files: pleaseFiles(), prs: () => prs })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    prs = []
    await release($)
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'relay-release' })).toBeUndefined()

    await $.session.end({ reason: 'clear', sessionId: 's1', resume: { id: 's1' } })
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
  })

  test(`${surface}: no /clear when the release pull request is still open`, async ($, on) => {
    const clock = mock.clock(on)
    session(on, { files: pleaseFiles(), prs: () => [110] })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    await release($)
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  test(`${surface}: no /clear after a release turn that did not answer`, async ($, on) => {
    let prs = [110]
    const clock = mock.clock(on)
    session(on, { files: pleaseFiles(), prs: () => prs })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    prs = []
    await release($, 'aborted')
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  test(`${surface}: no /clear when gh fails after the release`, async ($, on) => {
    let prs: number[] | undefined = [110]
    const clock = mock.clock(on)
    session(on, { files: pleaseFiles(), prs: () => prs })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    prs = undefined
    await release($)
    await clock.advance(200_000)
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  test(`${surface}: no /clear when nothing was releasable to begin with`, async ($, on) => {
    const files = pleaseFiles()
    const clock = mock.clock(on)
    session(on, { files, prs: () => [] })

    const ui = await mount($)
    await finishQuick($, files)
    await clock.advance(200_000)
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeUndefined()
  })

  test(`${surface}: hand-cut, a turn that empties Unreleased offers /clear`, async ($, on) => {
    const changelog = (entries: string) =>
      `# Changelog\n\n## [Unreleased]\n\n${entries}\n## [0.13.0] - 2026-12-01\n\n- Earlier.\n`
    const files: Record<string, string> = {
      ...relayFiles(),
      [`${ROOT}/AGENTS.md`]: HAND_CUT_AGENTS,
      [`${ROOT}/CHANGELOG.md`]: changelog('- Fixed the footer.\n'),
    }
    const clock = mock.clock(on)
    session(on, { files })

    await $.session.start({ cwd: ROOT, surface, isInteractive: true })
    await clock.settle()
    const ui = await mount($)
    files[`${ROOT}/CHANGELOG.md`] = changelog('')
    await release($)
    await clock.settle()
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
  })

  for (const [entries, isOffered] of [
    ['- Fixed the footer.\n', true],
    ['', false],
  ] as const) {
    test(`${surface}: hand-cut, ${isOffered ? 'an' : 'no'} Unreleased entry ${isOffered ? 'offers' : 'offers no'} Release`, async ($, on) => {
      const ran: string[][] = []
      const files = {
        ...relayFiles(),
        [`${ROOT}/AGENTS.md`]: HAND_CUT_AGENTS,
        [`${ROOT}/CHANGELOG.md`]: `# Changelog\n\n## [Unreleased]\n\n${entries}\n## [0.13.0] - 2026-12-01\n\n- Earlier.\n`,
      }
      const clock = mock.clock(on)
      session(on, { files, ran })

      const ui = await mount($)
      await finishQuick($, files)
      await clock.settle()
      expect(!!(await ui.find({ type: 'Button', key: 'relay-release' }))).toBe(isOffered)
      expect(ran).toEqual([])
    })
  }

  test(`${surface}: a stamp behind relay's latest level offers relay:update on the right, and pressing it runs it`, async ($, on) => {
    const ran: string[] = []
    session(on, { files: { ...relayFiles(), [STAMP]: 'stamp = 1\nlevel = 1\n' } })
    on('command.run', (_$, e) => {
      ran.push(e.command)
      return {}
    })

    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeDefined()
    await ui.press({ key: 'relay-update' })
    expect(ran).toEqual(['relay:update'])
  })

  if (surface === 'terminal') {
    test(`${surface}: relay:update is drawn in the theme's green`, async ($, on) => {
      session(on, { files: { ...relayFiles(), [STAMP]: 'stamp = 1\nlevel = 1\n' } })

      const label = await (await mount($)).find({ type: 'Text', text: /relay:update/ })
      expect(label?.props.backgroundColor).toBe('success')
    })
  }

  test(`${surface}: no stamp offers relay:update, even after a turn that queued nothing`, async ($, on) => {
    const files = relayFiles()
    delete files[STAMP]
    session(on, { files })

    const ui = await mount($)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await $.turn.complete(complete())
    expect(await ui.find({ type: 'Button', key: 'relay-update' })).toBeDefined()
  })

  test(`${surface}: no relay:update at the latest level`, async ($, on) => {
    session(on, { files: relayFiles() })

    expect(await (await mount($)).find({ type: 'Button', key: 'relay-update' })).toBeUndefined()
  })

  test(`${surface}: no relay:update while a chunk is in flight`, async ($, on) => {
    const files = relayFiles()
    delete files[STAMP]
    files[`${ROOT}/.relay/status.md`] = status('`relay:review`', 'awaiting review.').replace(
      '**State:** none',
      '**State:** awaiting review',
    )
    session(on, { files })

    expect(await (await mount($)).find({ type: 'Button', key: 'relay-update' })).toBeUndefined()
  })
}
