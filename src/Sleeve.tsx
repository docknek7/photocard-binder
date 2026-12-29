import { useRef } from 'react'
import { useObjectUrl } from './useObjectUrl'

type SleeveProps = {
  imageId: string | null
  onUpload: (file: File) => void
  onClear: () => void
}

export function Sleeve({ imageId, onUpload, onClear }: SleeveProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const url = useObjectUrl(imageId)

  return (
    <div className={`sleeve ${imageId ? 'filled' : 'empty'}`}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onUpload(file)
          event.target.value = ''
        }}
      />
      {url ? (
        <>
          <img src={url} alt="Photocard" draggable={false} />
          <div className="sleeve-actions">
            <button type="button" onClick={() => inputRef.current?.click()}>
              替换
            </button>
            <button type="button" onClick={onClear}>
              移除
            </button>
          </div>
        </>
      ) : (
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
