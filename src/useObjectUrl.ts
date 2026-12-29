import { useEffect, useState } from 'react'
import { getImage } from './storage'
import { cards } from './cloud'

export function useObjectUrl(imageId: string | null) {
  const [loaded, setLoaded] = useState<{id:string; url:string} | null>(null)
  useEffect(() => {
    if (!imageId) return
    let cancelled = false
    let url = ''
    const request = imageId.includes('/')
      ? cards!.download(imageId).then(({data}) => data)
      : getImage(imageId)
    request.then(blob => {
      if (!cancelled) {
        if (blob) url = URL.createObjectURL(blob)
        setLoaded({id:imageId,url})
      }
    }).catch(() => {
      if (!cancelled) setLoaded({id:imageId,url:''})
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [imageId])
  return loaded?.id === imageId ? loaded.url : null
}
