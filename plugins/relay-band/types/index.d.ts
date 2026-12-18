export type HasTurn = boolean
// The status file's Next block as the conversation's first turn found it.
export type NextAtStart = string | null
// The step a successful turn queued, shown beside the /clear button.
export type Handoff = string | null
// Whether an open release pull request or unreleased changelog entries wait.
export type Releasable = boolean
// Whether this conversation has seen something releasable.
export type WasReleasable = boolean
// Whether a turn that answered has since left nothing to release.
export type Released = boolean

declare module 'claude-code' {
  interface PluginState {
    'relay-band': {
      hasTurn: HasTurn
      nextAtStart: NextAtStart
      handoff: Handoff
      releasable: Releasable
      wasReleasable: WasReleasable
      released: Released
    }
  }
}
