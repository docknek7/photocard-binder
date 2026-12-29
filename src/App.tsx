import { useRef, useState } from 'react'
import { Binder } from './Binder'
import { cards, cloud, commit, upload, type Album } from './cloud'
import { deleteImage, layout, newPage, reflow, loadMeta, saveImage, saveMeta, type BinderMeta } from './storage'

import { Viewing } from './Viewing'

export default function App({initial, shared, login}: {initial?: Album; shared:boolean; login:()=>void}) {
  const [album, setAlbum] = useState(initial)
  const [meta, setMeta] = useState(() => initial?.meta ?? loadMeta())
  const [busy, setBusy] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState('')
  const [jump, setJump] = useState<{spread:number; key:string}>()
  const size = layout(meta)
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

  function addPhotos(files: File[]) {
    if (!files.length || busy || shared) return
    if (album?.published && !confirm('这本卡册已公开。确定公开添加选中的 ' + files.length + ' 张图片吗？')) return
    void run(async () => {
      let current = album
      let saved = 0
      let next = structuredClone(meta)
      try {
        for (const file of files) {
          setProgress('放入小卡 ' + (saved + 1) + ' / ' + files.length)
          let index = next.pages.findIndex(page => page.slots.includes(null))
          if (index < 0) {
            index = next.pages.length
            for (let i = 0; i < 2; i++) next.pages.push(newPage(size))
          }
          const slots = next.pages[index].slots
          const id = current ? await upload(current.owner, file) : crypto.randomUUID()
          if (!current) await saveImage(id, file)
          slots[slots.indexOf(null)] = id
          if (current) {
            current = await commit(current, next, current.published)
            setAlbum(current)
          } else saveMeta(next)
          setMeta(next)
          if (!saved) setJump({key:crypto.randomUUID(),spread:Math.floor(index / 2) + 1})
          saved++
          next = structuredClone(next)
        }
      } catch {
        alert('已确认保存 ' + saved + ' 张。请刷新查看卡册，检查网络、可用空间和图片格式后再试。')
      } finally {
        setProgress('')
      }
    })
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
      newPage(size), newPage(size)
    ]}))
  }

  function switchLayout() {
    const next = reflow(meta, size === 2 ? 1 : 2)
    void run(async () => {
      await update(next)
      setJump({key:crypto.randomUUID(),spread:1})
    })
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
          <p className="count">{filled} / {meta.pages.length * size} 张</p>
          {!shared && <button className="layout-toggle" aria-label={size === 2 ? '切换到一宫格' : '切换到二宫格'}
            title={size === 2 ? '切换到一宫格' : '切换到二宫格'}
            disabled={busy} onClick={switchLayout}>
            <span className={'grid-icon grid-' + size} aria-hidden="true" />
            {size === 2 ? '二宫格' : '一宫格'}
          </button>}
          {!shared && <button disabled={busy} onClick={addSpread}>＋ 加页</button>}
        </div>
      </header>
      <nav className="account">
        <span role="status">{busy ? progress || '正在保存…' : shared ? '公开卡册 · 只读' : album ? album.published ? '云端 · 已公开' : '云端 · 私密' : '仅保存在本浏览器'}</span>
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
        </> : cloud && <button disabled={busy} onClick={login}>登录 / 注册</button>}
      </nav>
      <Viewing.Provider value={shared}>
        <div className="album-area" inert={busy}>
          <Binder key={jump ? jump.key : "start"} initialSpread={jump?.spread} title={meta.title} pages={meta.pages} onUpload={change} onClear={change}/>
        </div>
      </Viewing.Provider>
      {!shared && <div className="import-bar">
        <input type="file" ref={picker} hidden multiple accept="image/*" onChange={event=>{
          const files = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ''
          addPhotos(files)
        }}/>
        <button disabled={busy} onClick={()=>picker.current?.click()}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/>
            <path d="m3 18 5-5 3 3 5-6 5 6"/>
          </svg>
          {progress || '从相册选图'}
        </button>
        <p>{filled ? '可多选，轻点已放入的小卡可替换或移除' : '可多选，按顺序放入空位'}</p>
      </div>}
    </div>
  )
}

