import { useEffect, useState } from 'react'
import { cloud, readAlbum, type Album } from './cloud'
import App from './App'

const share = new URLSearchParams(location.search).get('album')
const home = location.pathname
const messages: Record<string,string> = {
  email_address_not_authorized: '当前邮件服务仅向项目团队邮箱发送验证邮件，其他邮箱可先使用本机卡册。',
  over_email_send_rate_limit: '验证邮件发送过于频繁，请稍后再试。',
  email_not_confirmed: '请先打开邮箱里的确认链接。',
  invalid_credentials: '邮箱或密码不正确。',
  user_already_exists: '此邮箱已注册，请直接登录。',
}

export default function Account() {
  const [user, setUser] = useState<string | null>(cloud ? null : '')
  const [album, setAlbum] = useState<Album>()
  const [failed, setFailed] = useState(false)
  const [login, setLogin] = useState(false)
  const [sending, setSending] = useState(false)
  const [note, setNote] = useState('')
  useEffect(() => {
    if (!cloud) return
    const {data} = cloud.auth.onAuthStateChange((_,session) => {
      setUser(session?.user.id ?? '')
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (user === null || (!user && !share) || !cloud) return
    let active = true
    readAlbum(user,share).then(result => {
      if (active) setAlbum(result)
    }).catch(() => { if (active) setFailed(true) })
    return () => {active = false}
  }, [user])
  if (failed || (share && !cloud)) return <p className="notice">{share ? '卡册未公开或加载失败。' : '云端卡册加载失败，请联网后重试。'} <a href={home}>{share ? '返回我的卡册' : '重新加载'}</a></p>
  if (user === null || ((share || user) && (!album || (!share && album.owner !== user)))) {
    return <p className="notice">正在打开卡册…</p>
  }
  if (!user && !share && login) return (
    <form className="login" onSubmit={async e => {
      e.preventDefault()
      const fields = new FormData(e.currentTarget)
      const credentials = {email:String(fields.get('email')).trim(), password:String(fields.get('password'))}
      const signup = (e.nativeEvent as SubmitEvent).submitter?.id === 'signup'
      if (sending) return
      setSending(true)
      setNote('请稍候…')
      const {error} = signup ? await cloud!.auth.signUp(credentials) : await cloud!.auth.signInWithPassword(credentials)
      setSending(false)
      setNote(error ? messages[error.code ?? ''] ?? error.message : signup ? '请查收确认邮件，验证后登录。' : '正在打开卡册…')
    }}>
      <h2>我的云端卡册</h2>
      <p>登录后打开独立的云端卡册。本机小卡不会自动上传。</p>
      <input name="email" autoComplete="email" type="email" placeholder="邮箱" required />
      <input name="password" autoComplete="current-password" type="password" placeholder="密码（至少 8 位）" minLength={8} required />
      <div><button disabled={sending}>登录</button><button disabled={sending} id="signup">注册</button>
        <button type="button" onClick={()=>setLogin(false)}>返回</button></div>
      <p role="status">{note}</p>
    </form>
  )
  return <App key={share || user || 'local'} initial={share || user ? album : undefined}
    shared={!!share} login={()=>setLogin(true)} />
}
