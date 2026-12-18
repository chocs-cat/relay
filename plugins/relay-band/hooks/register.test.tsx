import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const ROOT = '/work/app'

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
// prompt count, its repository, and the files in it.
const session = (on: On, { turns = 0, files = {} as Record<string, string> } = {}) => {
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

  test(`${surface}: /exit is offered in every state, and pressing it runs exit`, async ($, on) => {
    const ran: string[] = []
    const files = relayFiles()
    session(on, { files })
    on('command.run', (_$, e) => {
      ran.push(e.command)
      return {}
    })

    const ui = await mount($)
    expect(await ui.find({ type: 'Button', key: 'relay-exit' })).toBeDefined()
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await $.turn.complete(complete())
    expect(await ui.find({ type: 'Button', key: 'relay-go' })).toBeUndefined()
    expect(await ui.find({ type: 'Button', key: 'relay-exit' })).toBeDefined()
    await handOff($, files)
    expect(await ui.find({ type: 'Button', key: 'relay-clear' })).toBeDefined()
    expect(await ui.find({ type: 'Button', key: 'relay-exit' })).toBeDefined()

    await ui.press({ key: 'relay-exit' })
    expect(ran).toEqual(['exit'])
  })

  test(`${surface}: no /exit while a turn runs or outside a relay repo`, async ($, on) => {
    session(on, { files: { [`${ROOT}/AGENTS.md`]: '# app\n' } })

    expect(await (await mount($)).find({ type: 'Button', key: 'relay-exit' })).toBeUndefined()
    expect(await (await mount($, true)).find({ type: 'Button', key: 'relay-exit' })).toBeUndefined()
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

  const relayFiles = () => ({
    [`${ROOT}/AGENTS.md`]: RELAY_AGENTS,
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
}
