(() => {
    const canvas = document.getElementById('canvas');
    const root = document.documentElement;
    const visual = window.visualViewport;
    const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
    const settleDelay = 160;
    const keyboardDrop = 150;
    const designWidth = 540;
    let layout;
    let frame;
    let pending;
    let resizeTimer;
    let focusTimer;
    let lock;
    let fieldBottom;
    let pan = 0;
    // Full-viewport frame: the canvas takes the whole visible area instead of a centred 9:16 box.
    // On by default; the wedding world (estate and village) switches it off and keeps its own frame.
    let fill = true;

    function sample() {
        return {
            width: visual?.width || innerWidth,
            height: visual?.height || innerHeight,
            left: visual?.offsetLeft || 0,
            top: visual?.offsetTop || 0,
            scale: visual?.scale || 1,
        };
    }

    function editing() {
        const active = document.activeElement;
        return active instanceof HTMLElement && !active.matches(':disabled,[readonly]') &&
            (active.matches('textarea,input:not([type]),input[type="text"],input[type="password"],input[type="email"],input[type="tel"],input[type="search"],input[type="url"],input[type="number"]') ||
                active.isContentEditable);
    }

    function inset(side, styles) {
        return Math.max(0, parseFloat(styles.getPropertyValue('--suqi-safe-' + side)) || 0);
    }

    function setPan(next) {
        const rounded = Math.round(next);
        if (pan === rounded) return;
        pan = rounded;
        root.style.setProperty('--suqi-keyboard-pan', pan + 'px');
    }

    function keyboardPan(bounds) {
        if (!frame || fieldBottom == null || !lock?.sawDrop) return;
        const bottom = frame.top + frame.height * fieldBottom;
        const visibleBottom = bounds.top + bounds.height - 16;
        setPan(Math.min(0, visibleBottom - bottom));
    }

    function apply(bounds) {
        layout = bounds;
        const styles = getComputedStyle(root);
        const left = inset('left', styles);
        const right = inset('right', styles);
        const top = inset('top', styles);
        const bottom = inset('bottom', styles);
        const dpr = devicePixelRatio || 1;
        const scale = Math.max(1, Math.floor(Math.min(
            (bounds.width - left - right) * dpr / 9,
            (bounds.height - top - bottom) * dpr / 16
        )));
        const backingWidth = fill ? Math.round(bounds.width * dpr) : 9 * scale;
        const backingHeight = fill ? Math.round(bounds.height * dpr) : 16 * scale;
        const width = backingWidth / dpr;
        const height = backingHeight / dpr;
        const x = Math.round((fill ? bounds.left : bounds.left + left + (bounds.width - left - right - width) / 2) * dpr) / dpr;
        const y = Math.round((fill ? bounds.top : bounds.top + top + (bounds.height - top - bottom - height) / 2) * dpr) / dpr;
        window.suqiViewport.safeInsets = fill ? [top, right, bottom, left] : [0, 0, 0, 0];

        if (frame && frame.width === width && frame.height === height && frame.left === x && frame.top === y) return;
        frame = {width, height, left:x, top:y};
        for (const [name, value] of Object.entries({vw:width, vh:height, x, y})) {
            root.style.setProperty('--suqi-' + name, value + 'px');
        }
        root.style.setProperty("--suqi-unit", ((fill ? Math.min(width, height * 9 / 16) : width) / designWidth) + "px");
        if (canvas.width !== backingWidth) canvas.width = backingWidth;
        if (canvas.height !== backingHeight) canvas.height = backingHeight;
        window.suqiViewport.width = width;
        window.suqiViewport.height = height;
    }

    function freeze(sawDrop) {
        clearTimeout(resizeTimer);
        lock = {sawDrop, baseline:layout};
        root.dataset.suqiKeyboard = 'holding';
    }

    function release(bounds) {
        clearTimeout(resizeTimer);
        lock = null;
        setPan(0);
        delete root.dataset.suqiKeyboard;
        apply(bounds);
    }

    function scheduleResize() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => apply(pending), settleDelay);
    }

    function onViewport() {
        const bounds = sample();
        if (Math.abs(bounds.scale - 1) > .05) return;
        pending = bounds;
        if (Math.abs(bounds.width - layout.width) > 35) {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => release(pending), settleDelay);
            return;
        }
        const fallen = layout.height - bounds.height > keyboardDrop;
        if (!lock && (editing() || touch && fallen && !ignoreLargeChange(bounds))) freeze(fallen);
        if (!lock) {
            scheduleResize();
            return;
        }

        clearTimeout(resizeTimer);
        const drop = lock.baseline.height - bounds.height;
        if (drop > 70) lock.sawDrop = true;
        if (drop > 70) keyboardPan(bounds);
        if (drop <= 50 && (lock.sawDrop || !editing())) {
            resizeTimer = setTimeout(() => release(pending), settleDelay);
        }
    }

    function ignoreLargeChange(bounds) {
        // A touch-capable desktop can genuinely resize its layout window.
        return innerWidth >= 768 && Math.abs(bounds.height - innerHeight) < 2;
    }

    window.suqiViewport = {
        width: 0,
        height: 0,
        safeInsets: [0, 0, 0, 0],
        setFill(active) {
            active = !!active;
            if (fill === active) return;
            fill = active;
            root.classList.toggle('suqi-fill', fill);
            apply(layout || sample());
        },
        inputRect(bottom) {
            fieldBottom = Number.isFinite(bottom) && bottom >= 0 ? Math.min(1, bottom) : null;
            if (lock?.sawDrop && fieldBottom != null) keyboardPan(sample());
        },
    };

    document.addEventListener('focusin', () => {
        if (!editing()) return;
        clearTimeout(focusTimer);
        if (!lock) freeze(false);
    });
    document.addEventListener('focusout', () => {
        clearTimeout(focusTimer);
        focusTimer = setTimeout(onViewport, 0);
    });
    window.addEventListener('resize', onViewport);
    window.addEventListener('orientationchange', () => {
        pending = sample();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => release(sample()), settleDelay * 2);
    });
    visual?.addEventListener('resize', onViewport);
    visual?.addEventListener('scroll', onViewport);
    root.classList.toggle('suqi-fill', fill);
    apply(sample());
})();
