// Each editor revision is immutable. Keep at most one write and the newest
// pending revision. An older completion must never silence a newer edit.
export function deviceQueue({ write, status, persisted, now = Date.now }) {
  let pending,
    running,
    error = '',
    lastBackup = 0,
    keep = false
  const publish = (value) => status(value)
  async function drain() {
    while (pending && !error) {
      const version = pending
      pending = null
      const retain = keep || now() - lastBackup >= 5 * 60 * 1000
      keep = false
      try {
        await write(version, retain)
        if (retain) lastBackup = now()
        if (!pending) {
          persisted(version)
          publish('saved')
        }
      } catch (e) {
        pending ||= version
        keep ||= retain
        error = e?.message === 'conflict' ? 'conflict' : 'failure'
        publish(error)
      }
    }
  }
  function flush() {
    if (!running && pending && !error) {
      publish('saving')
      running = drain().finally(() => {
        running = null
        if (pending && !error) flush()
      })
    }
    return running
  }
  return {
    changed(state, replace = false) {
      pending = state
      keep ||= replace
      flush()
    },
    async finish(retry = false) {
      if (retry && error === 'failure') error = ''
      do {
        await flush()
      } while (!error && (running || pending))
      return !error
    },
  }
}
