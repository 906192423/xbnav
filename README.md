# XB Home Navigator

静态家庭服务导航页，部署地址为 `https://xbnav.daliwyz.com`。页面通过 Cloudflare 公共 DNS-over-HTTPS 查询 `port.<hostname>` TXT 记录，并在浏览器中拼出当前 NATMap 端口。

## Cloudflare Pages

创建一个连接本仓库的 Pages 项目，生产分支使用 `main`，构建命令留空，输出目录填 `public`。在 Pages 项目中绑定自定义域名 `xbnav.daliwyz.com`。Cloudflare DNS 写入凭据保存在路由器上。

## DNS 记录约定

NATMap 通知脚本维护以下 DNS-only 记录：

- `xbnas.daliwyz.com`、`xbgitlab.daliwyz.com`、`xbsub2.daliwyz.com` 和 `xbvpn.daliwyz.com` 的 A 记录是当前公网 IPv4。
- 对应的 `port.<hostname>` TXT 记录是当前映射端口，例如 `port.xbnas.daliwyz.com`。
- NAS、GitLab、Sub2 使用 HTTPS 链接；OpenVPN 展示 `xbvpn.daliwyz.com:<port>` 的 UDP 地址。浏览器不能验证 UDP 握手是否成功。

## Local verification

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

打开 `http://127.0.0.1:8080` 检查静态资源加载。路由器脚本位于 `router/natmap-cloudflare-ddns.sh`，安装时将 `router/cloudflare.env.example` 复制为 `/etc/natmap/cloudflare.env`，填入新建的最小权限 Cloudflare DNS API token，并设置权限为 `600`。
