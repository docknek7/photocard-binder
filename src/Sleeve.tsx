import { Viewing } from './Viewing'
import { useRef, useContext } from 'react'
import { useObjectUrl } from './useObjectUrl'

type SleeveProps = {
  imageId: string | null
  onUpload: (file: File) => void
  onClear: () => void
}

export function Sleeve({ imageId, onUpload, onClear }: SleeveProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const url = useObjectUrl(imageId)

  const shared = useContext(Viewing)

  return (
    <div className={`sleeve ${imageId ? 'filled' : 'empty'}`}>
      {!shared && <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onUpload(file)
          event.target.value = ''
        }}
      />}
      {url ? (
        <>
          <img src={url} alt="Photocard" draggable={false} />
          {!shared && <button type="button" className="card-menu" aria-label="小卡操作"
            onClick={e=>e.currentTarget.focus()}/>}
          {!shared && <div className="sleeve-actions">
            <button type="button" onClick={() => inputRef.current?.click()}>
              替换
            </button>
            <button type="button" onClick={onClear}>
              移除
            </button>
          </div>}
        </>
      ) : imageId ? <p className="loading">{url === null ? "加载中…" : "图片不可用"}</p> : shared ? null : (
        <button
          type="button"
          className="sleeve-add"
          onClick={() => inputRef.current?.click()}
        >
          <span>+</span>
          放入小卡
        </button>
      )}
    </div>
  )
}

