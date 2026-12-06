(() => {
    const script = document.currentScript;
    const root = document.baseURI;
    const targetPath = script.dataset.target;
    const targetUrl = new URL(targetPath, root).href;
    const base = new URL(script.dataset.base, root);
    const delta = new URL(script.dataset.delta, root);
    const baseBytes = Number(script.dataset.baseBytes);
    const startupBytes = Number(script.dataset.startupBytes);
    const expectedDigest = script.dataset.startupSha256;
    const fetchAsset = window.fetch.bind(window);

    async function readAsset(url, options) {
        const response = await fetchAsset(url, options);
        if (!response.ok) throw new Error(`Startup asset ${response.status}`);
        return response.arrayBuffer();
    }

    function compose(original, updates) {
        const source = new Uint8Array(original);
        const changes = new Uint8Array(updates);
        const instructions = new DataView(updates);
        const invalid = () => new Error('Invalid startup patch');
        if (source.length !== baseBytes || changes.length < 12 ||
            instructions.getUint32(0) !== 0x53515031 || instructions.getUint32(4, true) !== startupBytes) {
            throw invalid();
        }

        const result = new Uint8Array(startupBytes);
        const runs = instructions.getUint32(8, true);
        let cursor = 12;
        let position = 0;
        for (let index = 0; index < runs; index++) {
            if (cursor + 5 > changes.length) throw invalid();
            const type = changes[cursor++];
            const length = instructions.getUint32(cursor, true);
            cursor += 4;
            if (!length || position + length > result.length) throw invalid();

            if (type === 1) {
                if (cursor + 4 > changes.length) throw invalid();
                const offset = instructions.getUint32(cursor, true);
                cursor += 4;
                if (offset + length > source.length) throw invalid();
                result.set(source.subarray(offset, offset + length), position);
            } else if (type === 0) {
                if (cursor + length > changes.length) throw invalid();
                result.set(changes.subarray(cursor, cursor + length), position);
                cursor += length;
            } else {
                throw invalid();
            }
            position += length;
        }
        if (position !== result.length || cursor !== changes.length) throw invalid();
        return result;
    }

    async function fetchStartup(options) {
        const [original, updates] = await Promise.all([readAsset(base, options), readAsset(delta, options)]);
        const assembled = compose(original, updates);
        const checksum = await crypto.subtle.digest('SHA-256', assembled);
        const hex = Array.from(new Uint8Array(checksum), byte => byte.toString(16).padStart(2, '0')).join('');
        if (hex !== expectedDigest) throw new Error('Startup package checksum mismatch');
        return new Response(assembled, {headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(startupBytes),
        }});
    }

    window.fetch = (resource, options) => {
        if (resource === targetPath || resource === targetUrl) {
            return fetchStartup(options);
        }
        return fetchAsset(resource, options);
    };
})();
