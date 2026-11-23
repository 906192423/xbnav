const services = {
  nas: { host: 'xbnas.daliwyz.com', protocol: 'https:' },
  gitlab: { host: 'xbgitlab.daliwyz.com', protocol: 'https:' },
  sub2: { host: 'xbsub2.daliwyz.com', protocol: 'https:' },
  vpn: { host: 'xbvpn.daliwyz.com' },
};

const dnsEndpoint = 'https://cloudflare-dns.com/dns-query';
const toast = document.querySelector('#toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
}

async function lookupPort(host) {
  const url = new URL(dnsEndpoint);
  url.searchParams.set('name', `port.${host}`);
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

async function refreshService(key, service) {
  const row = document.querySelector(`[data-service="${key}"]`);
  if (key === 'vpn') {
    const endpoint = row.querySelector('[data-endpoint]');
    endpoint.classList.remove('unavailable');
    endpoint.innerHTML = '<span class="spinner"></span><span>读取中</span>';
    row.querySelector('[data-copy]').disabled = true;
  } else {
    const link = row.querySelector('[data-open]');
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    link.classList.remove('ready');
    setStatus(row, 'loading', '读取中');
  }
  try {
    const port = await lookupPort(service.host);
    if (key === 'vpn') {
      const endpoint = `${service.host}:${port}`;
      row.querySelector('[data-endpoint]').textContent = `${endpoint} · UDP`;
      row.querySelector('[data-copy]').disabled = false;
      row.querySelector('[data-copy]').dataset.value = endpoint;
    } else {
      const link = row.querySelector('[data-open]');
      link.href = `${service.protocol}//${service.host}:${port}`;
      link.removeAttribute('aria-disabled');
      link.classList.add('ready');
      setStatus(row, 'ready', `端口 ${port}`);
    }
    return true;
  } catch {
    if (key === 'vpn') {
      const endpoint = row.querySelector('[data-endpoint]');
      endpoint.textContent = 'UDP 端口暂不可用';
      endpoint.classList.add('unavailable');
      row.querySelector('[data-copy]').disabled = true;
    } else {
      setStatus(row, 'unavailable', '端口暂不可用');
    }
    return false;
  }
}

async function refreshAll() {
  const button = document.querySelector('#refresh');
  button.disabled = true;
  button.classList.add('spinning');
  const results = await Promise.all(Object.entries(services).map(([key, service]) => refreshService(key, service)));
  document.querySelector('#updated').textContent = `更新于 ${new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date())}`;
  if (results.some(Boolean)) showToast('端口信息已更新');
  button.disabled = false;
  button.classList.remove('spinning');
}

document.querySelector('#refresh').addEventListener('click', refreshAll);
document.querySelector('[data-copy]').addEventListener('click', async (event) => {
  try {
    await navigator.clipboard.writeText(event.currentTarget.dataset.value);
    showToast('VPN 地址已复制');
  } catch {
    showToast('复制失败，请检查浏览器权限');
  }
});

refreshAll();
