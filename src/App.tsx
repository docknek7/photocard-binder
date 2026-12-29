import { useMemo, useState } from 'react'
import { Binder } from './Binder'
import {
  deleteImage,
  loadMeta,
  saveImage,
  saveMeta,
  type BinderMeta,
} from './storage'

export default function App() {
  const [meta, setMeta] = useState<BinderMeta>(() => loadMeta())
  const filled = useMemo(
    () => meta.pages.reduce((count, page) => count + page.slots.filter(Boolean).length, 0),
    [meta.pages],
  )

  function update(next: BinderMeta) {
    setMeta(next)
    saveMeta(next)
  }

  async function handleUpload(pageId: string, slot: number, file: File) {
    const id = crypto.randomUUID()
    await saveImage(id, file)
    const page = meta.pages.find((item) => item.id === pageId)
    const previous = page?.slots[slot]
    if (previous) await deleteImage(previous)
    update({
      ...meta,
      pages: meta.pages.map((item) =>
        item.id === pageId
          ? {
              ...item,
              slots: item.slots.map((value, index) => (index === slot ? id : value)),
            }
          : item,
      ),
    })
  }

  async function handleClear(pageId: string, slot: number) {
    const page = meta.pages.find((item) => item.id === pageId)
    const previous = page?.slots[slot]
    if (previous) await deleteImage(previous)
    update({
      ...meta,
      pages: meta.pages.map((item) =>
        item.id === pageId
          ? {
              ...item,
              slots: item.slots.map((value, index) => (index === slot ? null : value)),
            }
          : item,
      ),
    })
  }

  function addSpread() {
    update({
      ...meta,
      pages: [
        ...meta.pages,
        { id: crypto.randomUUID(), slots: [null, null] },
        { id: crypto.randomUUID(), slots: [null, null] },
      ],
    })
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="eyebrow">Self-made photocard binder</p>
          <input
            className="title-input"
            value={meta.title}
            onChange={(event) => update({ ...meta, title: event.target.value })}
            aria-label="Binder title"
          />
        </div>
        <div className="topbar-actions">
          <p className="count">{filled} cards in binder</p>
          <button type="button" onClick={addSpread}>
            Add pages
          </button>
        </div>
      </header>
      <Binder
        title={meta.title}
        pages={meta.pages}
        onUpload={handleUpload}
        onClear={handleClear}
      />
    </div>
  )
}
