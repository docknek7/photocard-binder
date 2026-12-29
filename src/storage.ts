const DB_NAME = 'photocard-binder'
const DB_VERSION = 1
const STORE = 'images'
const META_KEY = 'photocard-binder-meta'

export type PageRecord = {
  id: string
  slots: Array<string | null>
}

export type BinderMeta = {
  title: string
  pages: PageRecord[]
}

export function defaultMeta(): BinderMeta {
  return {
    title: 'My Photocard Binder',
    pages: Array.from({ length: 6 }, () => ({
      id: crypto.randomUUID(),
      slots: [null, null],
    })),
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
        slots: [page.slots?.[0] ?? null, page.slots?.[1] ?? null],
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
