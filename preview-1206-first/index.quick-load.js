(() => {
    const opening = document.getElementById('status');
    const canvas = document.getElementById('canvas');
    const start = document.getElementById('hy-enter');
    const sound = document.getElementById('hy-opening-sound');
    const retry = document.getElementById('hy-retry');
    const notice = document.getElementById('status-notice');
    const progress = document.getElementById('status-progress');
    const amount = document.getElementById('hy-percent');
    const music = document.getElementById('hy-town-music');
    const settings = JSON.parse(document.getElementById('hy-boot-config').textContent);
    const {config,engineScript,mainPack,workerControl,workerScript} = settings;

    const loadingOwners = new Set();
    window.suqiChapterLoading = (id, active) => {
        if (active) loadingOwners.add(id);
        else loadingOwners.delete(id);
        document.documentElement.classList.toggle('suqi-content-loading', loadingOwners.size > 0);
    };

    const audio = window.suqiAudio;
    window.suqiOpenBookOnStart = true;
    let touched = false;
    let inOpening = true;
    let townOpen = false;
    let townWantsMusic = false;
    let engineStarted = false;
    let percent = 0;
    let engineReady;

    function updateSoundButton() {
        const quiet = audio.isMuted();
        sound.setAttribute('aria-label', quiet ? '打开声音' : '关闭声音');
        sound.setAttribute('aria-pressed', String(!quiet));
        music.muted = quiet;
        syncMusic();
    }

    function syncMusic() {
        if (!touched || document.hidden || music.muted || !(inOpening || townOpen && townWantsMusic)) {
            music.pause();
        } else if (music.paused) {
            if (!music.hasAttribute('src')) music.src = music.dataset.src;
            music.play().catch(() => {});
        }
    }

    function activateOpening() {
        touched = true;
        syncMusic();
        if (opening.dataset.mode === 'welcome') {
            opening.dataset.mode = 'offered';
            start.hidden = false;
        }
    }

    sound.addEventListener('click', () => {
        audio.setMuted(!audio.isMuted());
        activateOpening();
    });
    opening.addEventListener('click', event => {
        if (event.target.closest('button')) return;
        activateOpening();
    });
    opening.addEventListener('keydown', event => {
        if (event.target !== opening || !['Enter',' '].includes(event.key)) return;
        event.preventDefault();
        activateOpening();
        if (!start.hidden) start.focus();
    });
    document.addEventListener('visibilitychange', syncMusic);
    window.addEventListener('suqi-audio-changed', updateSoundButton);
    updateSoundButton();

    // The same music element hands off to the existing Godot title controls.
    window.__suqiTownFilm = active => {
        townOpen = active;
        if (!active) townWantsMusic = false;
        syncMusic();
        if (!active && !inOpening && music.readyState > 0) music.currentTime = 0;
        return false;
    };
    window.__suqiTownMusic = action => {
        townWantsMusic = action === 'arm' || action === 'play';
        syncMusic();
        return true;
    };

    const firstFrame = () => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
    );

    async function prepareCache() {
        let worker;
        let timer;
        let onController;
        try {
            worker = navigator.serviceWorker;
            if (typeof worker?.register !== 'function') return;
            const url = new URL(workerScript, location.href);
            if (worker.controller?.scriptURL === url.href) return;
            const controlling = new Promise(resolve => {
                onController = () => {
                    if (worker.controller?.scriptURL === url.href) resolve();
                };
                worker.addEventListener('controllerchange', onController);
            });
            const registration = worker.register(url, {updateViaCache:'none'});
            await Promise.race([
                registration.then(() => {
                    onController();
                    return controlling;
                }),
                new Promise(resolve => { timer = setTimeout(resolve, workerControl); }),
            ]);
        } catch (error) {
            console.info('Game cache is unavailable', error.name);
        } finally {
            clearTimeout(timer);
            if (onController) worker.removeEventListener('controllerchange', onController);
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

    function updateProgress(received,total) {
        if (!(total > 0)) return;
        percent = Math.max(percent,Math.min(100,Math.floor(100 * received / total)));
        progress.value = percent;
        amount.value = percent + '%';
    }

    function failed(error) {
        console.error(error);
        opening.dataset.mode = 'error';
        start.hidden = true;
        notice.hidden = false;
        retry.hidden = false;
        retry.focus();
    }

    async function preload() {
        // The script request starts immediately. A missing or blocked worker
        // cannot hold it, and a slow worker gets only a brief chance to claim.
        await Promise.all([loadEngine(), prepareCache()]);
        if (!Engine.isWebGLAvailable(2) || !Engine.isFetchAvailable()) {
            throw new Error('WebGL 2 and streaming Fetch are required');
        }
        const engine = new Engine({...config,focusCanvas:false,onProgress:updateProgress});
        const executable = config.executable;
        await Promise.all([
            Engine.load(executable, config.fileSizes[executable + '.wasm']),
            engine.preloadFile(mainPack, mainPack),
            engine.init(executable),
        ]);
        updateProgress(1,1);
        return engine;
    }

    function revealGame() {
        inOpening = false;
        opening.remove();
        canvas.inert = false;
        canvas.focus({preventScroll:true});
        syncMusic();
    }

    window.suqiReturnToOpening = () => {
        if (!engineStarted || inOpening) return false;
        inOpening = true;
        start.disabled = false;
        start.hidden = true;
        opening.dataset.mode = 'welcome';
        canvas.inert = true;
        document.body.append(opening);
        syncMusic();
        return true;
    };

    start.addEventListener('click', async () => {
        if (opening.dataset.mode !== 'offered') return;
        start.disabled = true;
        opening.dataset.mode = 'progress';
        await firstFrame();
        const engine = await engineReady;
        if (!engine) return;
        try {
            if (!engineStarted) {
                await engine.start({args:['--main-pack',mainPack,...config.args]});
                engineStarted = true;
                await firstFrame();
            }
            revealGame();
        } catch (error) {
            failed(error);
        }
    });
    retry.addEventListener('click', () => {
        const next = new URL(location.href);
        next.searchParams.set('boot-retry', Date.now().toString(36));
        location.replace(next);
    });
    engineReady = preload().catch(error => {failed(error);return null;});
})();
