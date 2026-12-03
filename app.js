const portSources = {
  nas: 'port.xbnas.daliwyz.com',
  vpn: 'port.xbvpn.daliwyz.com',
};

const services = [
  { key: 'nas', name: 'NAS', description: '文件与媒体服务', host: 'xbnas.daliwyz.com', protocol: 'https:', portSource: 'nas', icon: 'green', action: 'open' },
  { key: 'gitlab', name: 'GitLab', description: '代码仓库', host: 'xbgitlab.daliwyz.com', protocol: 'https:', portSource: 'nas', icon: 'orange', action: 'open' },
  { key: 'harbor', name: 'Harbor', description: '容器镜像仓库', host: 'harbor.daliwyz.com', protocol: 'https:', portSource: 'nas', icon: 'red', action: 'open' },
  { key: 'sub2', name: 'Sub2', description: '订阅与管理服务', host: 'xbsub2.daliwyz.com', protocol: 'https:', portSource: 'nas', icon: 'blue', action: 'open' },
  { key: 'vpn', name: 'OpenVPN', description: 'VPN 远程接入', host: 'xbvpn.daliwyz.com', portSource: 'vpn', icon: 'purple', action: 'copy' },
];

const icons = {
  green: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
  orange: '<path d="m12 21 8.7-6.3L18 5l-2 6H8L6 5l-2.7 9.7L12 21Z"/><path d="m6 5-1 3M18 5l1 3M8 11l4 10 4-10"/>',
  red: '<path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3M9 11v5M12 11v5M15 11v5"/>',
  blue: '<path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z"/><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>',
  purple: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
};

const dnsEndpoint = 'https://cloudflare-dns.com/dns-query';
const serviceList = document.querySelector('#service-list');
const toast = document.querySelector('#toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
}

function createServiceRow(service) {
  const row = document.createElement('article');
  row.className = `service-row${service.action === 'copy' ? ' vpn-row' : ''}`;
  row.dataset.service = service.key;

  const icon = document.createElement('div');
  icon.className = `service-icon icon-${service.icon}`;
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = `<svg viewBox="0 0 24 24">${icons[service.icon]}</svg>`;

  const info = document.createElement('div');
  info.className = 'service-info';
  const name = document.createElement('h2');
  name.textContent = service.name;
  const description = document.createElement('p');
  description.textContent = service.description;
  const host = document.createElement('span');
  host.className = 'service-host';
  host.textContent = service.host;
  info.append(name, description, host);

  row.append(icon, info);
  if (service.action === 'copy') {
    const endpoint = document.createElement('div');
    endpoint.className = 'vpn-endpoint';
    endpoint.dataset.endpoint = '';
    endpoint.innerHTML = '<span class="spinner"></span><span>读取中</span>';
    const copy = document.createElement('button');
    copy.className = 'copy-button';
    copy.dataset.copy = '';
    copy.type = 'button';
    copy.disabled = true;
    copy.setAttribute('aria-label', '复制 OpenVPN 地址');
    copy.title = '复制 OpenVPN 地址';
    copy.innerHTML = '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>';
    copy.addEventListener('click', copyEndpoint);
    row.append(endpoint, copy);
  } else {
    const status = document.createElement('div');
    status.className = 'service-status';
    status.dataset.status = '';
    status.innerHTML = '<span class="spinner"></span><span>读取中</span>';
    const link = document.createElement('a');
    link.className = 'open-link';
    link.dataset.open = '';
    link.setAttribute('aria-label', `打开 ${service.name}`);
    link.setAttribute('aria-disabled', 'true');
    link.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>';
    row.append(status, link);
  }
  return row;
}

function renderServices() {
  serviceList.replaceChildren(...services.map(createServiceRow));
}

async function lookupPort(recordName) {
  const url = new URL(dnsEndpoint);
  url.searchParams.set('name', recordName);
  url.searchParams.set('type', 'TXT');
  const response = await fetch(url, {
    headers: { accept: 'application/dns-json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('DNS lookup failed');
  const data = await response.json();
  if (data.Status !== 0) throw new Error('DNS record unavailable');
  const answer = data.Answer?.find((item) => item.type === 16)?.data;
  const port = answer?.replace(/^"|"$/g, '').replaceAll('" "', '');
  if (!/^\d{1,5}$/.test(port ?? '') || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('Invalid port');
  }
  return Number(port);
}

function setStatus(row, state, message) {
  const node = row.querySelector('[data-status]');
  node.className = `service-status ${state}`;
  node.replaceChildren();
  if (state === 'loading') {
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    node.append(spinner);
  }
  const label = document.createElement('span');
  label.textContent = message;
  node.append(label);
}

function setServiceUnavailable(service) {
  const row = document.querySelector(`[data-service="${service.key}"]`);
  if (service.action === 'copy') {
    const endpoint = row.querySelector('[data-endpoint]');
    endpoint.textContent = 'UDP 端口暂不可用';
    endpoint.classList.add('unavailable');
    row.querySelector('[data-copy]').disabled = true;
  } else {
    setStatus(row, 'unavailable', '端口暂不可用');
  }
}

function setServiceReady(service, port) {
  const row = document.querySelector(`[data-service="${service.key}"]`);
  if (service.action === 'copy') {
    const endpoint = `${service.host}:${port}`;
    row.querySelector('[data-endpoint]').textContent = `${endpoint} · UDP`;
    row.querySelector('[data-copy]').disabled = false;
    row.querySelector('[data-copy]').dataset.value = endpoint;
    return;
  }
  const link = row.querySelector('[data-open]');
  link.href = `${service.protocol}//${service.host}:${port}`;
  link.removeAttribute('aria-disabled');
  link.classList.add('ready');
  setStatus(row, 'ready', `端口 ${port}`);
}

async function refreshAll() {
  const button = document.querySelector('#refresh');
  button.disabled = true;
  button.classList.add('spinning');
  services.forEach((service) => {
    if (service.action === 'copy') {
      const endpoint = document.querySelector(`[data-service="${service.key}"] [data-endpoint]`);
      endpoint.classList.remove('unavailable');
      endpoint.innerHTML = '<span class="spinner"></span><span>读取中</span>';
      return;
    }
    const row = document.querySelector(`[data-service="${service.key}"]`);
    const link = row.querySelector('[data-open]');
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    link.classList.remove('ready');
    setStatus(row, 'loading', '读取中');
  });

  const ports = new Map();
  await Promise.all(Object.entries(portSources).map(async ([source, recordName]) => {
    try {
      ports.set(source, await lookupPort(recordName));
    } catch {
      ports.set(source, null);
    }
  }));

  let ready = false;
  services.forEach((service) => {
    const port = ports.get(service.portSource);
    if (port) {
      setServiceReady(service, port);
      ready = true;
    } else {
      setServiceUnavailable(service);
    }
  });
  document.querySelector('#updated').textContent = `更新于 ${new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date())}`;
  if (ready) showToast('端口信息已更新');
  button.disabled = false;
  button.classList.remove('spinning');
}

async function copyEndpoint(event) {
  try {
    await navigator.clipboard.writeText(event.currentTarget.dataset.value);
    showToast('VPN 地址已复制');
  } catch {
    showToast('复制失败，请检查浏览器权限');
  }
}

renderServices();
document.querySelector('#refresh').addEventListener('click', refreshAll);
refreshAll();
