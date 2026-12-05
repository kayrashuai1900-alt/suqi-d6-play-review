(() => {
    const previewContent = new URL('./content/', location.href);
    const sharedContent = new URL('../content/', location.href);
    const localChunks = new Set(["estate-9280b0b8d55912e134a3.pck", "village-53a4024393a213855863.pck", "world-e4dbf55e65ca0208f7fd.pck"]);
    const fetchAsset = window.fetch.bind(window);
    window.fetch = (resource, options) => {
        if (typeof resource === 'string') {
            const source = new URL(resource, document.baseURI);
            if (source.origin === previewContent.origin &&
                source.pathname.startsWith(previewContent.pathname)) {
                const filename = source.pathname.slice(previewContent.pathname.length);
                if (/^[a-z0-9_-]+-[a-f0-9]{20}\.pck$/.test(filename) && !localChunks.has(filename)) {
                    resource = new URL(filename + source.search, sharedContent).href;
                }
            }
        }
        return fetchAsset(resource, options);
    };
    window.suqiPreview = Object.freeze({
        checkpointKey: 'hongyuan_friends_preview_1206_first_save.json',
    });
})();
