# XB Home Navigator

静态家庭服务导航页，部署地址为 `https://xbnav.daliwyz.com`。服务在 `public/src/app.js` 的配置数组中维护。NAS、GitLab、Harbor 和 Sub2 共用 `port.xbnas.daliwyz.com`，OpenVPN 单独读取自己的 UDP 端口记录。

## Cloudflare Pages

创建一个连接本仓库的 Pages 项目，生产分支使用 `main`，构建命令留空，输出目录填 `public`。在 Pages 项目中绑定自定义域名 `xbnav.daliwyz.com`。Cloudflare DNS 写入凭据保存在路由器上。

## DNS 记录约定

NATMap 通知脚本维护 NAS 与 VPN 的动态记录：

- `xbnas.daliwyz.com` 的 A 记录和 `port.xbnas.daliwyz.com` TXT 记录分别保存 NAS 公网 IPv4 和 TCP 端口。`xbgitlab.daliwyz.com`、`harbor.daliwyz.com` 和 `xbsub2.daliwyz.com` 使用 CNAME 指向 `xbnas.daliwyz.com`，由 NAS 上的 Nginx 按域名转发。
- `xbvpn.daliwyz.com` 的 A 记录和 `port.xbvpn.daliwyz.com` TXT 记录保存 OpenVPN 公网 IPv4 和 UDP 端口。
- 路由器的 `natmap-cloudflare-sync.sh` 在开机时读取 NATMap 新生成的状态文件并同步 DNS，NATMap 后续报告映射变化时仍由通知脚本更新。
- NAS 服务使用 HTTPS；OpenVPN 显示 UDP 地址。浏览器不能验证 UDP 握手是否成功。

## Local verification

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

打开 `http://127.0.0.1:8080` 检查静态资源加载。路由器脚本位于 `router/natmap-cloudflare-ddns.sh`，安装时将 `router/cloudflare.env.example` 复制为 `/etc/natmap/cloudflare.env`，填入新建的最小权限 Cloudflare DNS API token，并设置权限为 `600`。
