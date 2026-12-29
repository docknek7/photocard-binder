import { useLayoutEffect, useRef, type ReactNode } from 'react'

type TurnProps = {
  direction: 'next' | 'prev'
  rigid: boolean
  front: ReactNode
  back: ReactNode
  finish: () => void
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

export function PageTurn({ direction, rigid, front, back, finish }: TurnProps) {
  const sources = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const done = useRef(finish)
  useLayoutEffect(() => { done.current = finish })

  useLayoutEffect(() => {
    const root = surface.current!
    const templates = sources.current!
    const sign = direction === 'next' ? 1 : -1
    const width = root.getBoundingClientRect().width
    const count = rigid ? 1 : 28
    const step = width / count

    // Each face loads its photos once. The strips share those same blob URLs.
    const segments = Array.from({length: count}, (_, i) => {
      const part = document.createElement('div')
      part.className = 'segment'
      part.style.width = (step + (rigid ? 0 : .8)) + 'px'
      root.append(part)
      const faces = [sign, -sign].map((side, index) => {
        const face = document.createElement('div')
        face.className = 'slice'
        const copy = () => {
          const content = templates.children[index].cloneNode(true) as HTMLElement
          content.style.width = width + 'px'
          content.style.left = -(side > 0 ? i : count - 1 - i) * step + 'px'
          face.replaceChildren(content)
        }
        copy()
        part.append(face)
        return { face, copy }
      })
      return { part, faces }
    })
    const observer = new MutationObserver(() => {
      for (const {faces} of segments) for (const face of faces) face.copy()
    })
    observer.observe(templates, {childList:true, subtree:true, characterData:true})
    let frame = 0
    const start = performance.now()
    const duration = rigid ? 720 : 980
    const draw = (now: number) => {
      const t = Math.min(1, Math.max(0, (now-start)/duration))
      const lift = Math.sin(Math.PI*t)
      let x = 0, z = 0
      // Integrate equal-length links from the binding. The outer lip lifts first,
      // trails the middle through the arc, then settles last under gravity.
      segments.forEach(({part,faces}, i) => {
        const u = (i + .5) / count
        const delay = .29 * u ** 1.6
        const arc = smooth((t - delay) / .70)
        const peel = .56 * u ** 3 * Math.sin(Math.PI * Math.min(1,t/.48)) ** 2
        const bend = .30 * Math.sin(2*Math.PI*t) * lift * (1-u)
        const angle = rigid ? Math.PI*smooth(t) : Math.PI*arc + peel + bend
        const dx = sign * step * Math.cos(angle)
        const dz = step * Math.sin(angle)
        const reverse = Math.cos(angle) < 0
        const rotation = -sign * (angle - (reverse ? Math.PI : 0))
        part.style.transform = 'translate3d(' + (x+dx/2-step/2) + 'px,0,' + (z+dz/2) + 'px) rotateY(' + rotation + 'rad)'
        faces[0].face.hidden = reverse
        faces[1].face.hidden = !reverse
        part.style.setProperty('--shade',String(.21*Math.abs(Math.sin(angle))**2))
        x += dx
        z += dz
      })
      const cast = shadow.current!
      cast.style.opacity = String(.24*lift)
      cast.style.transform = 'scaleX(' + (x/width) + ')'
      if (t < 1) frame = requestAnimationFrame(draw)
      else done.current()
    }
    draw(start)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      root.replaceChildren()
    }
  }, [direction,rigid])

  return <div className="turn" inert aria-hidden="true">
    <div ref={sources} hidden>
      <div className={direction==='next'?'right-stack':'left-stack'}>{front}</div>
      <div className={direction==='next'?'left-stack':'right-stack'}>{back}</div>
    </div>
    <div className="cast" ref={shadow} />
    <div className="surface" ref={surface} />
  </div>
}

