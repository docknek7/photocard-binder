import { pocketLoads } from './sheet'
import { PageTurn } from './PageTurn'
import { useMemo, useState } from 'react'
import { Sleeve } from './Sleeve'
import type { PageRecord } from './storage'

type BinderProps = {
  initialSpread?: number
  title: string
  pages: PageRecord[]
  onUpload: (pageId: string, slot: number, file: File) => void
  onClear: (pageId: string, slot: number) => void
}

type Leaf =
  | { kind: 'blank' }
  | { kind: 'cover'; side: 'front' | 'back' }
  | { kind: 'page'; page: PageRecord; index: number }

export function Binder({ initialSpread = 0, title, pages, onUpload, onClear }: BinderProps) {
  const leaves = useMemo<Leaf[]>(() => {
    return [
      { kind: 'blank' },
      { kind: 'cover', side: 'front' },
      ...pages.map((page, index) => ({ kind: 'page' as const, page, index })),
      { kind: 'cover', side: 'back' },
      { kind: 'blank' },
    ]
  }, [pages])

  const [spread, setSpread] = useState(initialSpread)
  const [motion, setMotion] = useState<'next' | 'prev' | null>(null)
  const maxSpread = Math.max(0, Math.ceil(leaves.length / 2) - 1)

  const left = leaves[spread * 2]
  const right = leaves[spread * 2 + 1]
  const nextLeft = leaves[(spread + 1) * 2]
  const nextRight = leaves[(spread + 1) * 2 + 1]
  const prevLeft = leaves[(spread - 1) * 2]
  const prevRight = leaves[(spread - 1) * 2 + 1]

  const front = motion === 'next' ? right : left
  const back = motion === 'next' ? nextLeft : prevRight

  function flip(direction: 'next' | 'prev') {
    if (motion) return
    if (direction === 'next' && spread >= maxSpread) return
    if (direction === 'prev' && spread <= 0) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSpread(value => value + (direction === 'next' ? 1 : -1))
    } else setMotion(direction)
  }

  return (
    <div className="stage" data-pockets={pages[0].slots.length} onKeyDown={event => {
      if (event.key === 'ArrowLeft') flip('prev')
      if (event.key === 'ArrowRight') flip('next')
    }}>
      <div className="binder-shell">
        <div className="book" onClick={event => {
          const target = event.target as Element
          if (target.closest("button,input,.sleeve-actions")) return
          const side = target.closest(".stack")
          if (side && !side.querySelector(".blank")) flip(side.classList.contains("left-stack") ? "prev" : "next")
        }} data-position={spread === 0 ? "front" : spread === maxSpread ? "back" : "open"} data-motion={motion}>
          <div className="stack left-stack">
            {motion === 'prev' && prevLeft ? (
              <LeafView leaf={prevLeft} title={title} onUpload={onUpload} onClear={onClear} />
            ) : left ? (
              <LeafView leaf={left} title={title} onUpload={onUpload} onClear={onClear} />
            ) : (
              <div className="leaf blank" />
            )}
          </div>

          <div className="spine" aria-hidden="true" />

          <div className="stack right-stack">
            {motion === 'next' && nextRight ? (
              <LeafView leaf={nextRight} title={title} onUpload={onUpload} onClear={onClear} />
            ) : right ? (
              <LeafView leaf={right} title={title} onUpload={onUpload} onClear={onClear} />
            ) : (
              <div className="leaf blank" />
            )}
          </div>

          {motion && front && back && (
            <PageTurn
              direction={motion}
              {...pocketLoads(front.kind === 'page' ? front.page : undefined,
                back.kind === 'page' ? back.page : undefined)}
              rigid={front.kind === 'cover' || back.kind === 'cover'}
              front={<LeafView leaf={front} title={title} onUpload={onUpload} onClear={onClear} />}
              back={<LeafView leaf={back} title={title} onUpload={onUpload} onClear={onClear} />}
              finish={() => {
                setSpread(value => value + (motion === 'next' ? 1 : -1))
                setMotion(null)
              }}
            />
          )}
        </div>
      </div>

      <div className="controls">
        <button aria-label="上一页" title="上一页" type="button" onClick={() => flip('prev')} disabled={spread === 0 || !!motion}>
          <span aria-hidden="true">‹</span>
        </button>
        <p aria-live="polite">
          {spread === 0
            ? '封面'
            : spread === maxSpread
              ? '封底'
              : `${spread} / ${maxSpread - 1}`}
        </p>
        <button aria-label="下一页" title="下一页" type="button" onClick={() => flip('next')} disabled={spread === maxSpread || !!motion}>
          <span aria-hidden="true">›</span>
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
          <p>聚丙烯小卡册</p>
          <small>PHOTOCARD ALBUM</small>
          <h2>{title}</h2>
          <footer>PP  /  <span className="pocket-count" /> <i aria-hidden="true" /></footer>
        </div>
      </div>
    )
  }

  return (
    <div className="leaf paper">
      <p className="page-label">{String(leaf.index + 1).padStart(2, '0')}</p>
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
