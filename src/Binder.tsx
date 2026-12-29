import { useMemo, useState } from 'react'
import { Sleeve } from './Sleeve'
import type { PageRecord } from './storage'

type BinderProps = {
  title: string
  pages: PageRecord[]
  onUpload: (pageId: string, slot: number, file: File) => void
  onClear: (pageId: string, slot: number) => void
}

type Leaf =
  | { kind: 'blank' }
  | { kind: 'cover'; side: 'front' | 'back' }
  | { kind: 'page'; page: PageRecord; index: number }

export function Binder({ title, pages, onUpload, onClear }: BinderProps) {
  const leaves = useMemo<Leaf[]>(() => {
    return [
      { kind: 'blank' },
      { kind: 'cover', side: 'front' },
      ...pages.map((page, index) => ({ kind: 'page' as const, page, index })),
      { kind: 'cover', side: 'back' },
      { kind: 'blank' },
    ]
  }, [pages])

  const [spread, setSpread] = useState(0)
  const [motion, setMotion] = useState<'next' | 'prev' | null>(null)
  const maxSpread = Math.max(0, Math.ceil(leaves.length / 2) - 1)

  const left = leaves[spread * 2]
  const right = leaves[spread * 2 + 1]
  const nextLeft = leaves[(spread + 1) * 2]
  const nextRight = leaves[(spread + 1) * 2 + 1]
  const prevLeft = leaves[(spread - 1) * 2]
  const prevRight = leaves[(spread - 1) * 2 + 1]

  function flip(direction: 'next' | 'prev') {
    if (motion) return
    if (direction === 'next' && spread >= maxSpread) return
    if (direction === 'prev' && spread <= 0) return
    setMotion(direction)
    window.setTimeout(() => {
      setSpread((value) => value + (direction === 'next' ? 1 : -1))
      setMotion(null)
    }, 720)
  }

  return (
    <div className="stage">
      <div className="binder-shell">
        <div className={`book ${spread === 0 ? 'closed-front' : ''} ${spread === maxSpread ? 'closed-back' : ''}`}>
          <div className="stack left-stack">
            {motion === 'prev' && prevLeft ? (
              <LeafView leaf={prevLeft} title={title} onUpload={onUpload} onClear={onClear} />
            ) : left ? (
              <LeafView leaf={left} title={title} onUpload={onUpload} onClear={onClear} />
            ) : (
              <div className="leaf blank" />
            )}
          </div>

          <div className="spine" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} className="ring" />
            ))}
          </div>

          <div className="stack right-stack">
            {motion === 'next' && nextRight ? (
              <LeafView leaf={nextRight} title={title} onUpload={onUpload} onClear={onClear} />
            ) : right ? (
              <LeafView leaf={right} title={title} onUpload={onUpload} onClear={onClear} />
            ) : (
              <div className="leaf blank" />
            )}
          </div>

          {motion === 'next' && right && nextLeft && (
            <div className="turning turn-next">
              <div className="face front">
                <LeafView leaf={right} title={title} onUpload={onUpload} onClear={onClear} />
              </div>
              <div className="face back">
                <LeafView leaf={nextLeft} title={title} onUpload={onUpload} onClear={onClear} />
              </div>
            </div>
          )}

          {motion === 'prev' && left && prevRight && (
            <div className="turning turn-prev">
              <div className="face front">
                <LeafView leaf={left} title={title} onUpload={onUpload} onClear={onClear} />
              </div>
              <div className="face back">
                <LeafView leaf={prevRight} title={title} onUpload={onUpload} onClear={onClear} />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="controls">
        <button type="button" onClick={() => flip('prev')} disabled={spread === 0 || !!motion}>
          ← Previous
        </button>
        <p>
          {spread === 0
            ? 'Front cover'
            : spread === maxSpread
              ? 'Back cover'
              : `Spread ${spread} of ${maxSpread - 1}`}
        </p>
        <button type="button" onClick={() => flip('next')} disabled={spread === maxSpread || !!motion}>
          Next →
        </button>
      </div>
    </div>
  )
}

function LeafView({
  leaf,
  title,
  onUpload,
  onClear,
}: {
  leaf: Leaf
  title: string
  onUpload: (pageId: string, slot: number, file: File) => void
  onClear: (pageId: string, slot: number) => void
}) {
  if (leaf.kind === 'blank') {
    return <div className="leaf blank" />
  }

  if (leaf.kind === 'cover') {
    return (
      <div className={`leaf cover ${leaf.side}`}>
        <div className="cover-inner">
          <p className="cover-kicker">Collectbook</p>
          <h2>{title}</h2>
          <p className="cover-note">
            {leaf.side === 'front' ? 'Tap a sleeve to add a photocard' : 'End of binder'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="leaf paper">
      <p className="page-label">Page {leaf.index + 1}</p>
      <div className="sleeves">
        {leaf.page.slots.map((imageId, slot) => (
          <Sleeve
            key={`${leaf.page.id}-${slot}`}
            imageId={imageId}
            onUpload={(file) => onUpload(leaf.page.id, slot, file)}
            onClear={() => onClear(leaf.page.id, slot)}
          />
        ))}
      </div>
    </div>
  )
}
