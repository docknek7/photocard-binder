import { useEffect, useState } from 'react'
import { getImage } from './storage'

const urlCache = new Map<string, string>()

export function useObjectUrl(imageId: string | null) {
  const [url, setUrl] = useState<string | null>(
    imageId ? (urlCache.get(imageId) ?? null) : null,
  )

  useEffect(() => {
    if (!imageId) {
      setUrl(null)
      return
    }

    const cached = urlCache.get(imageId)
    if (cached) {
      setUrl(cached)
      return
    }

    let cancelled = false
    getImage(imageId).then((blob) => {
      if (cancelled || !blob) return
      const next = URL.createObjectURL(blob)
      urlCache.set(imageId, next)
      setUrl(next)
    })

    return () => {
      cancelled = true
    }
  }, [imageId])

  return url
}
