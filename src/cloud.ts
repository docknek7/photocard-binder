import { createClient } from '@supabase/supabase-js'
import { defaultMeta, layout, type BinderMeta } from './storage'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const cloud = url && key?.startsWith('sb_publishable_') ? createClient(url, key) : null
export const cards = cloud?.storage.from('photocards')
export type Album = { id: string; owner: string; revision: number; published: boolean; meta: BinderMeta }

export async function readAlbum(owner: string, share: string | null): Promise<Album> {
  const table = cloud!.from('binders')
  const q = table.select()
  const result = await (share ? q.eq('id', share).eq('published', true) : q.eq('owner', owner)).maybeSingle()
  if (result.error) throw result.error
  if (result.data) {
    const row = result.data as Album
    const valid = typeof row.meta.title === 'string' && Array.isArray(row.meta.pages) && row.meta.pages.length > 0 && row.meta.pages.length % 2 === 0 &&
      row.meta.pages.every(page => typeof page.id === 'string' && Array.isArray(page.slots) &&
        page.slots.length === layout(row.meta) && page.slots.every(path => path === null ||
          (typeof path === 'string' && path.startsWith(row.owner + '/') &&
            /^[a-f0-9-]{36}\/[a-f0-9-]{36}\.jpg$/.test(path))))
    if (!valid) throw Error('Invalid album')
    return row
  }
  if (share) throw Error('Unavailable')
  const created = await table.insert({meta: defaultMeta()}).select().single()
  if (created.error) throw created.error
  return created.data as Album
}

export async function commit(album: Album, meta: BinderMeta, published: boolean) {
  const { data, error } = await cloud!.from('binders')
    .update({meta, published, revision: album.revision + 1})
    .eq('id', album.id).eq('revision', album.revision).select().single()
  if (error) throw error
  return data as Album
}

export async function upload(owner: string, file: File) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve,'image/jpeg',.9))
  if (!jpeg) throw Error('Invalid image')
  const path = owner + '/' + crypto.randomUUID() + '.jpg'
  const { error } = await cards!.upload(path,jpeg,{cacheControl:'0'})
  if (error) throw error
  return path
}

