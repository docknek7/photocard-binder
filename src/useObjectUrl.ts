import { useCallback, useSyncExternalStore } from 'react'
import { getImage } from './storage'
import { cards } from './cloud'

type Entry = {
  url: string | null
  listeners: Set<() => void>
}

// A stationary sleeve and its moving copy exchange ownership in the same
// commit. Reuse the decoded image so it doesn't blink out during that handoff.
const active = new Map<string, Entry>()

function load(id: string, entry: Entry) {
  const request = id.includes('/')
    ? cards!.download(id).then(({data}) => data)
    : getImage(id)
  request.catch(() => null).then(blob => {
    if (active.get(id) !== entry) return
    entry.url = blob ? URL.createObjectURL(blob) : ''
    entry.listeners.forEach(notify => notify())
  })
}

export function useObjectUrl(imageId: string | null) {
  const subscribe = useCallback((notify: () => void) => {
    if (!imageId) return () => {}
    const entry = active.get(imageId) ?? {url: null, listeners: new Set<() => void>()}
    if (!active.has(imageId)) {
      active.set(imageId, entry)
      load(imageId, entry)
    }
    entry.listeners.add(notify)
    return () => {
      entry.listeners.delete(notify)
      queueMicrotask(() => {
        if (entry.listeners.size || active.get(imageId) !== entry) return
        if (entry.url) URL.revokeObjectURL(entry.url)
        active.delete(imageId)
      })
    }
  }, [imageId])

  return useSyncExternalStore(subscribe, () => imageId ? active.get(imageId)?.url ?? null : null)
}
