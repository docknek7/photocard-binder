import { useState } from 'react'
import { Binder } from './Binder'
import { cards, cloud, commit, upload, type Album } from './cloud'
import { deleteImage, loadMeta, saveImage, saveMeta, type BinderMeta } from './storage'

import { Viewing } from './Viewing'

export default function App({initial, shared, login}: {initial?: Album; shared:boolean; login:()=>void}) {
  const [album, setAlbum] = useState(initial)
  const [meta, setMeta] = useState(() => initial?.meta ?? loadMeta())
  const [busy, setBusy] = useState(false)
  const filled = meta.pages.reduce((n,page) => n + page.slots.filter(Boolean).length,0)

  async function run(task:()=>Promise<void>) {
    if (busy || shared) return
    setBusy(true)
    try { await task() }
    catch { alert('操作未确认。请检查网络或存储空间，刷新后查看最新卡册。') }
    finally { setBusy(false) }
  }

  async function update(next: BinderMeta, published = album?.published ?? false) {
    if (album) setAlbum(await commit(album,next,published))
    else saveMeta(next)
    setMeta(next)
  }

  function change(pageId:string, slot:number, file?:File) {
    return run(async () => {
      const next = structuredClone(meta)
      const page = next.pages.find(p=>p.id===pageId)!
      const previous = page.slots[slot]
      let id = null
      if (file) {
        id = album ? await upload(album.owner,file) : crypto.randomUUID()
        if (!album) await saveImage(id,file)
      }
      page.slots[slot] = id
      await update(next)
      if (previous) {
        if (album) {
          const {error} = await cards!.remove([previous])
          if (error) alert('卡册已更新，但旧图片未能从云端删除。')
        } else await deleteImage(previous)
      }
    })
  }

  function addSpread() {
    void run(()=>update({...meta,pages:[...meta.pages,
      ...Array.from({length:2},()=>({id:crypto.randomUUID(),slots:[null,null]}))
    ]}))
  }

  function toggle() {
    if (!album || (!album.published && !confirm('公开后，任何人都能查看、保存本册现有和以后添加的小卡。改回私密无法收回已保存的副本。确定公开吗？'))) return
    void run(()=>update(meta,!album.published))
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="eyebrow">Photocard collection</p>
          <input className="title-input" key={meta.title} defaultValue={meta.title} maxLength={60}
            readOnly={shared || busy} aria-label="卡册名称"
            onKeyDown={e=>{if(e.key==='Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur()}}
            onBlur={e=>{
              const title = e.target.value.trim() || meta.title
              e.target.value = meta.title
              if (title!==meta.title) void run(()=>update({...meta,title}))
            }}/>
        </div>
        <div className="topbar-actions">
          <p className="count">{filled} / {meta.pages.length * 2} 张</p>
          {!shared && <button disabled={busy} onClick={addSpread}>＋ 加页</button>}
        </div>
      </header>
      <nav className="account">
        <span role="status">{busy ? '正在保存…' : shared ? '公开卡册 · 只读' : album ? album.published ? '云端 · 已公开' : '云端 · 私密' : '仅保存在本浏览器'}</span>
        {shared ? <a href={location.pathname}>我的卡册</a> : album ? <>
          <button disabled={busy} onClick={toggle}>{album.published ? '改为私密' : '公开卡册'}</button>
          {album.published && <button onClick={async ()=>{
            const link = location.origin+location.pathname+'?album='+album.id
            try { await navigator.clipboard.writeText(link); alert('链接已复制') }
            catch { prompt('复制公开链接',link) }
          }}>复制链接</button>}
          <button disabled={busy} onClick={async ()=>{
            const {error} = await cloud!.auth.signOut({scope:'local'})
            if (error) alert('退出失败，请重试')
            else location.reload()
          }}>退出</button>
        </> : cloud && <button onClick={login}>登录 / 注册</button>}
      </nav>
      <Viewing.Provider value={shared}>
        <div className="album-area" inert={busy}>
          <Binder title={meta.title} pages={meta.pages} onUpload={change} onClear={change}/>
        </div>
      </Viewing.Provider>
    </div>
  )
}

