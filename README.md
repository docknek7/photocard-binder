# Photocard Binder

[打开卡册](https://docknek7.github.io/photocard-binder/)

运行 npm ci 和 npm run dev。未配置云端时，所有图片和标题仅存于当前浏览器，清除站点数据会删除收藏。不同站点和浏览器之间不自动迁移。

## 可选的云端模式

1. 新建独立的 Supabase 项目。在 SQL Editor 中运行 supabase/setup.sql 一次。保留私有存储桶，不要添加允许所有人读取的其他策略。
2. 在 Authentication 的 URL Configuration 中将 Site URL 设置为 https://docknek7.github.io/photocard-binder/ 。启用邮箱和密码注册。对外开放注册前配置可用的邮件发送服务、注册限流和用量提醒。
3. 在本地根目录 .env.local 配置 VITE_SUPABASE_URL 和 VITE_SUPABASE_PUBLISHABLE_KEY。只使用 sb_publishable_ 开头的公开密钥，切勿使用服务端密钥。
4. 运行 npm run build 和 npm run preview。用两个账号和未登录窗口验证读写隔离、公开、撤回及图片访问。通过后将 dist 内容发布至 gh-pages 分支根目录。main 只存源码。

每个账号一本卡册。公开后所有访客都能读取卡册和图片，链接并非密码。撤回后无法收回已经读取的副本。上传图片会压缩为 JPEG。多个设备同时修改时，版本冲突需刷新再操作。上传中断或写入冲突可能留下未引用文件。面向大规模注册前还需设置用户配额、内容举报和文件清理机制。

## 手机使用

用手机浏览器打开首页后可添加到主屏幕。登录后再从相册选图即可放入云端卡册，未登录时保存在当前浏览器。建议先添加到主屏幕再使用，以免切换浏览器时找不到本机图片。公开链接只提供阅读。使用默认邮件服务时，验证邮件仅能发送到项目团队邮箱。

顶部宫格按钮可以切换一页一张和一页两张。切换时保留卡片顺序与空位，必要时补齐双页。批量导入依次填入空位，不够时自动加页。轻点已有小卡可替换或移除。

运行 node --test tests/*.test.mjs 测试排版及翻页几何（Node 24）。离线缓存仅包含网页程序，云端登录、图片和分享仍需联网。
