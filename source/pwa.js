(() => {
  if (!isSecureContext || !/^https?:$/.test(location.protocol)) return;
  const manifest = document.querySelector('link[rel="manifest"]');
  const get = id => document.getElementById(id);
  const release = document.currentScript.dataset.release;
  const installed = matchMedia('(display-mode: standalone)');
  const install = get('pwa-install');
  const guide = get('pwa-install-guide');
  let prompt;
  const isInstalled = () => installed.matches || navigator.standalone;
  const showInstall = () => {
    get('pwa-install-row').hidden = !!isInstalled();
    install.textContent = prompt ? '安装应用' : '安装方法';
    if (isInstalled()) guide.hidden = true;
  };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    showInstall();
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    get('pwa-install-row').hidden = true;
  });
  installed.addEventListener('change', showInstall);
  showInstall();
  install.addEventListener('click', async () => {
    if (prompt) {
      const request = prompt;
      prompt = null;
      showInstall();
      try { await request.prompt(); return; } catch { /* Show the manual steps. */ }
    }
    const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    guide.textContent = appleMobile
      ? '在 Safari 点「分享」→「添加到主屏幕」。如有「作为网页 App 打开」，请开启。'
      : /Android/i.test(navigator.userAgent)
        ? '在 Chrome 点「⋮」→「安装应用」或「添加到主屏幕」。'
        : '在 Chrome 或 Edge 的地址栏或菜单里安装。在 macOS Safari 可用「文件」→「添加到程序坞」。';
    guide.hidden = !guide.hidden;
  });

  if (!('serviceWorker' in navigator)) return;
  const workers = navigator.serviceWorker;
  const status = get('pwa-cache-status');
  const update = get('pwa-update');
  const notice = get('pwa-notice');
  let registration, lastCheck = 0, activating = false, newerController = false;
  function render() {
    status.textContent = workers.controller ? '离线学习已就绪' : '正在准备离线学习…';
    notice.hidden = !registration?.waiting && !newerController;
    update.disabled = activating;
  }
  function checkController() {
    if (!workers.controller) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = ({data}) => {
      channel.port1.close();
      newerController = data !== release;
      render();
    };
    workers.controller.postMessage('get-release', [channel.port2]);
    setTimeout(() => channel.port1.close(), 5000);
  }
  workers.addEventListener('controllerchange', () => {
    if (activating) location.reload();
    else {
      render();
      checkController();
    }
  });
  update.addEventListener('click', () => {
    if (unsaved) {
      toast('当前有未保存的记录，请先在学习设置中导出备份。');
      return;
    }
    if (!confirm('现在重新打开应用？已保存的学习记录会保留，当前单词识别轮次将重新开始。')) return;
    if (!registration?.waiting) {
      location.reload();
      return;
    }
    activating = true;
    render();
    registration.waiting.postMessage('activate-update');
    setTimeout(() => { activating = false; render(); }, 10000);
  });
  async function checkUpdate() {
    if (!navigator.onLine || Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    try {
      if (registration) {
        await registration.update();
      } else {
        registration = await workers.register(new URL('sw.js', manifest.href), {updateViaCache: 'none'});
        registration.addEventListener('updatefound', watchInstallation);
        watchInstallation();
      }
      render();
      checkController();
    } catch {
      if (!workers.controller) status.textContent = '离线准备失败，请联网后重新打开。';
    }
  }
  function watchInstallation() {
    const installing = registration.installing;
    installing?.addEventListener('statechange', () => {
      render();
      if (installing.state === 'redundant' && !workers.controller) {
        status.textContent = '离线准备失败，请联网后重新打开。';
      }
    });
  }
  render();
  checkUpdate();
  window.addEventListener('online', checkUpdate);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkUpdate();
  });
  setInterval(() => { if (!document.hidden) checkUpdate(); }, 5 * 60 * 1000);
})();
