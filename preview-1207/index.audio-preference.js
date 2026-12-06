(() => {
    const key = 'suqi_audio_muted';
    const legacy = 'hongyuan_music_off';
    let muted = false;

    function readPreference() {
        try {
            muted = (localStorage.getItem(key) ?? localStorage.getItem(legacy)) === '1';
        } catch (_) { /* The current page keeps its existing choice. */ }
    }

    function announce() {
        window.dispatchEvent(new CustomEvent('suqi-audio-changed', {detail: muted}));
    }

    readPreference();
    window.suqiAudio = Object.freeze({
        isMuted: () => muted,
        setMuted(quiet) {
            const value = Boolean(quiet);
            if (value === muted) return muted;
            muted = value;
            try { localStorage.setItem(key, muted ? '1' : '0'); } catch (_) {}
            announce();
            return muted;
        },
    });
    window.addEventListener('storage', event => {
        if (event.key !== key && event.key !== legacy && event.key !== null) return;
        const previous = muted;
        readPreference();
        if (previous !== muted) announce();
    });
})();
