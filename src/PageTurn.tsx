import { createSheet } from './sheet'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

type TurnProps = {
  direction: 'next' | 'prev'
  rigid: boolean
  single: boolean
  upper: number
  lower: number
  front: ReactNode
  back: ReactNode
  finish: () => void
}

export function PageTurn({ direction, rigid, upper, lower, single, front, back, finish }: TurnProps) {
  const sources = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const done = useRef(finish)
  useLayoutEffect(() => { done.current = finish })

  useLayoutEffect(() => {
    const root = surface.current!
    const templates = sources.current!
    const sign = direction === 'next' ? 1 : -1
    const {width, height} = root.getBoundingClientRect()
    root.style.transform = 'scaleX(' + sign + ')'
    const copies: (() => void)[] = []

    // Geometry always runs outwards from the spine. Mirror the backing texture
    // independently so text and photos read correctly in both directions.
    const sheet = createSheet((left, size, clip) => {
      const part = document.createElement('div')
      part.className = 'segment'
      const span = size + (left + size < width - .01 ? .8 : 0)
      part.style.width = span + 'px'
      if (clip) part.style.clipPath = clip
      root.append(part)
      const faces = [sign, -sign].map((side, index) => {
        const face = document.createElement('div')
        face.className = 'slice'
        if (side < 0) face.style.transform = 'scaleX(-1)'
        const copy = () => {
          const content = templates.children[index].cloneNode(true) as HTMLElement
          content.style.width = width + 'px'
          content.style.left = (side > 0 ? -left : left + span - width) + 'px'
          face.replaceChildren(content)
        }
        copies.push(copy)
        copy()
        part.append(face)
        return face
      })
      return (transform, normalZ) => {
        part.style.transform = transform
        faces[0].hidden = normalZ < 0
        faces[1].hidden = normalZ >= 0
        part.style.setProperty('--shade', String(.21 * (1 - normalZ ** 2)))
      }
    }, width, height, rigid, upper, lower, single)

    const observer = new MutationObserver(() => copies.forEach(copy => copy()))
    observer.observe(templates, {childList:true, subtree:true, characterData:true})
    let frame = 0
    const start = performance.now()
    const draw = (now: number) => {
      const t = Math.min(1, Math.max(0, (now-start)/sheet.duration))
      const reach = sheet.draw(t)
      const cast = shadow.current!
      cast.style.opacity = String(.24 * Math.sin(Math.PI * t))
      cast.style.transform = 'scaleX(' + sign * reach + ')'
      if (t < 1) frame = requestAnimationFrame(draw)
      else done.current()
    }
    draw(start)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      root.replaceChildren()
    }
  }, [direction, rigid, upper, lower, single])

  return <div className="turn" inert aria-hidden="true">
    <div ref={sources} hidden>
      <div className={direction==='next'?'right-stack':'left-stack'}>{front}</div>
      <div className={direction==='next'?'left-stack':'right-stack'}>{back}</div>
    </div>
    <div className="cast" ref={shadow} />
    <div className="surface" ref={surface} />
  </div>
}

