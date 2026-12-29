const DB_NAME = 'photocard-binder'
const DB_VERSION = 1
const STORE = 'images'
const META_KEY = 'photocard-binder-meta'

export type PageRecord = {
  id: string
  slots: Array<string | null>
}

export type Grid = 1 | 2

export function newPage(size: Grid): PageRecord {
  return {id: crypto.randomUUID(), slots: Array(size).fill(null)}
}

export function layout(meta: BinderMeta): Grid {
  return meta.pages[0]?.slots.length === 1 ? 1 : 2
}

// Keep intentional gaps and all card IDs, including those on the reverse side.
export function reflow(meta: BinderMeta, size: Grid): BinderMeta {
  if (layout(meta) === size) return meta
  const slots = meta.pages.flatMap(page => page.slots)
  const count = 2 * Math.ceil(slots.length / (2 * size))
  return {...meta, pages: Array.from({length:count}, (_, index) => ({
    id: crypto.randomUUID(),
    slots: Array.from({length:size}, (_, slot) => slots[index * size + slot] ?? null),
  }))}
}

export type BinderMeta = {
  title: string
  pages: PageRecord[]
}

export function defaultMeta(): BinderMeta {
  return {
    title: 'My Photocard Binder',
    pages: Array.from({ length: 6 }, () => newPage(2)),
  }
}

export function loadMeta(): BinderMeta {
  try {
    const raw = localStorage.getItem(META_KEY)
    if (!raw) return defaultMeta()
    const parsed = JSON.parse(raw) as BinderMeta
    if (!parsed.pages?.length) return defaultMeta()
    return {
      title: parsed.title || 'My Photocard Binder',
      pages: parsed.pages.map((page) => ({
        id: page.id || crypto.randomUUID(),
        slots: Array.from({length: layout(parsed)}, (_, i) => page.slots?.[i] ?? null),
      })),
    }
  } catch {
    return defaultMeta()
  }
}

export function saveMeta(meta: BinderMeta) {
  localStorage.setItem(META_KEY, JSON.stringify(meta))
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveImage(id: string, blob: Blob) {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.objectStore(STORE).put(blob, id)
  })
  db.close()
}

export async function getImage(id: string): Promise<Blob | undefined> {
  const db = await openDb()
  const blob = await new Promise<Blob | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const request = tx.objectStore(STORE).get(id)
    request.onsuccess = () => resolve(request.result as Blob | undefined)
    request.onerror = () => reject(request.error)
  })
  db.close()
  return blob
}

export async function deleteImage(id: string) {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.objectStore(STORE).delete(id)
  })
  db.close()
}
