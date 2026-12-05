(() => {
    const canvas = document.getElementById('canvas');
    const viewport = window.visualViewport;
    let scheduled = false;

    function fit() {
        scheduled = false;
        const width = Math.max(1, Math.floor(viewport?.width || innerWidth));
        const height = Math.max(1, Math.floor(viewport?.height || innerHeight));
        const top = Math.max(0, Math.floor(viewport?.offsetTop || 0));
        const left = Math.max(0, Math.floor(viewport?.offsetLeft || 0));
        const pixelRatio = window.devicePixelRatio || 1;
        const bufferWidth = Math.round(width * pixelRatio);
        const bufferHeight = Math.round(height * pixelRatio);
        window.suqiViewport = {width, height};
        document.documentElement.style.setProperty('--suqi-vh', height + 'px');
        document.documentElement.style.setProperty('--suqi-vw', width + 'px');
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        canvas.style.top = top + 'px';
        canvas.style.left = left + 'px';
        if (canvas.width !== bufferWidth) canvas.width = bufferWidth;
        if (canvas.height !== bufferHeight) canvas.height = bufferHeight;
        if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    }

    function queueFit() {
        if (!scheduled) {
            scheduled = true;
            requestAnimationFrame(fit);
        }
    }

    window.addEventListener('resize', queueFit);
    window.addEventListener('orientationchange', queueFit);
    viewport?.addEventListener('resize', queueFit);
    viewport?.addEventListener('scroll', queueFit);
    fit();
})();
