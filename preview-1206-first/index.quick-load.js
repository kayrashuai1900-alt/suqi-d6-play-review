(() => {
    const status = document.getElementById('status');
    const start = document.getElementById('hy-enter');
    const retry = document.getElementById('hy-retry');
    const notice = document.getElementById('status-notice');
    const progress = document.getElementById('status-progress');
    const amount = document.getElementById('hy-percent');
    const loading = document.getElementById('hy-loading');
    const {config, engineScript, mainPack, workerControl, workerScript} = JSON.parse(
        document.getElementById('hy-boot-config').textContent
    );

    // The game can replace one loader UI with another during a scene handoff.
    const loadingOwners = new Set();
    window.suqiChapterLoading = (id, active) => {
        if (active) loadingOwners.add(id);
        else loadingOwners.delete(id);
        document.documentElement.classList.toggle('suqi-content-loading', loadingOwners.size > 0);
    };

    let starting = false;
    let percent = 0;
    const firstFrame = () => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
    );

    async function prepareCache() {
        if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
        const workers = navigator.serviceWorker;
        let timeout;
        let onController;
        try {
            const expected = new URL(workerScript, location.href);
            const isCurrent = () => workers.controller &&
                new URL(workers.controller.scriptURL).href === expected.href;
            const controlling = new Promise(resolve => {
                onController = () => {
                    if (isCurrent()) resolve();
                };
                workers.addEventListener('controllerchange', onController);
                onController();
            });
            const registration = workers.register(expected, {updateViaCache: 'none'});
            await Promise.race([
                registration.then(() => controlling),
                new Promise(resolve => { timeout = setTimeout(resolve, workerControl); }),
            ]);
        } catch (error) {
            console.info('Game cache is unavailable', error.name);
        } finally {
            clearTimeout(timeout);
            if (onController) workers.removeEventListener('controllerchange', onController);
        }
    }

    function loadEngine() {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = engineScript;
            script.onload = resolve;
            script.onerror = () => reject(new Error('Game engine script did not load'));
            document.head.appendChild(script);
        });
    }

    function updateProgress(current, total) {
        if (!(total > 0)) return;
        percent = Math.max(percent, Math.min(100, Math.floor(100 * current / total)));
        progress.value = percent;
        amount.value = percent + '%';
        if (percent === 100) loading.textContent = '已下载 100%，正在启动…';
    }

    async function boot() {
        if (starting) return;
        starting = true;
        start.hidden = true;
        status.dataset.mode = 'loading';
        await firstFrame();
        try {
            await prepareCache();
            await loadEngine();
            const missing = Engine.getMissingFeatures({threads: false});
            if (missing.length) throw new Error(missing.join(', '));
            const engine = new Engine(config);
            await engine.startGame({mainPack, onProgress: updateProgress});
            status.remove();
        } catch (error) {
            console.error(error);
            status.dataset.mode = 'error';
            notice.textContent = '加载失败，请检查网络后重试。';
            retry.hidden = false;
            retry.focus();
        }
    }

    start.addEventListener('click', boot);
    start.disabled = false;
    retry.addEventListener('click', () => {
        const next = new URL(location.href);
        next.searchParams.set('boot-retry', Date.now().toString(36));
        location.replace(next);
    });
    if (new URLSearchParams(location.search).has('boot-retry')) boot();
})();
