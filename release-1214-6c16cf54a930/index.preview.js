(() => {
    // The entry may be served at / or inside the version directory.
    // Only the router script is guaranteed to live alongside its content.
    const release = new URL('./', document.currentScript.src);
    const site = new URL('../', release);
    const previewContent = new URL('content/', release);
    const sharedContent = new URL('content/', site);
    const previousContent = new URL('preview-1207/content/', site);
    const localChunks = new Set(["call-6d94fdcb2a6fab9559e5.pck", "chengdu-a00eafe2311e57da7a17.pck", "finale-04adccdd23708e8315e2.pck", "finale-2d0a015e7e05167390e9.pck", "finale-301b103daedb98f6bc24.pck", "finale-31b7134ce797260726ec.pck", "hainan-6ec77e4879fd55e15d4a.pck", "hongkong-05818bc1bc9a10443ed8.pck", "hongkong-d43b06103a83459ef20f.pck", "love-base-17d184e092bcd64905d1.pck", "love-base-19a156baa85ec988543c.pck", "love-base-62d88a7b1d4d42fb2e15.pck", "love-base-7717990255598b4cf9a1.pck", "love-base-ab3753a674c75f022122.pck", "love-base-c0bfc687f71e9b077ba3.pck", "love-base-cb8e8c698b1b535a904b.pck", "love-base-d884712432882edcdf22.pck", "love-base-faf3dc14f769574bcd6c.pck", "shanghai-e75e2a0b3a06a4d1338c.pck", "shizuoka-31ecd610cd96a117871d.pck", "shizuoka-410bb6eba8a24c8b427a.pck"]);
    const previousChunks = new Set(["estate-4cf810017b04535ec6b4.pck", "village-53a4024393a213855863.pck", "world-d9f3f9ffd8af4e73417a.pck"]);
    const slimContent = new URL('preview-1212-love-slim-0a433149eae7/content/', site);
    const slimChunks = new Set(["call-26d605544d7850c44a00.pck", "call-27aaadbdebe24d0af115.pck", "call-814464530c80043a1e51.pck", "call-afabb39471df148e4488.pck", "call-bab23d080866a897ec31.pck", "call-bd69b36b95f66b45af04.pck", "call-cd6bb9ab0ebc07ccf58e.pck", "chengdu-464f0c627f974f120541.pck", "finale-4a13bbb895099618f051.pck", "finale-6ae365ebc05885bee7d7.pck", "finale-cc0ee7d9c5f49ff48f14.pck", "hainan-3916ace6ba5626d2efae.pck", "hainan-a0b093781b1dd77109e8.pck", "hainan-e25508d0d100867e7186.pck", "hongkong-284844fcfefa0831bcf5.pck", "hongkong-6b144bdd401099288c5d.pck", "hongkong-86b15fe712f94a01421b.pck", "hongkong-a0660de1902305cecfb2.pck", "hongkong-adc3ce4999713e8f1c2f.pck", "hongkong-b7787ed08d8955337b02.pck", "hongkong-cf7fdd72b3f75ee71106.pck", "hongkong-f0443061b3ea421fe5fd.pck", "shanghai-7389e7767c4b8bc1a1e6.pck", "shanghai-78d74048c01fee200528.pck", "shanghai-8e343217991c6d401433.pck", "shanghai-b98636bfe70aab3ce1fc.pck", "shizuoka-01bdef112e99c0243862.pck", "shizuoka-0a9d501102e4973e7e9e.pck", "shizuoka-421f295202bb22b7394d.pck", "shizuoka-9d6453070db6c32d0ec0.pck", "shizuoka-b27866595015027c4cbc.pck", "shizuoka-bead9bee1a797fd09cdd.pck", "shizuoka-bf4f222587611919a659.pck", "shizuoka-e30a0f290c8b659d0606.pck", "shizuoka-f8676ad7d5807e2e87e8.pck"]);
    const fetchAsset = window.fetch.bind(window);
    window.fetch = (resource, options) => {
        const request = resource instanceof Request;
        const source = new URL(request ? resource.url : resource, document.baseURI);
        if (source.origin === site.origin) {
            const entry = [previewContent, sharedContent].find(base => source.pathname.startsWith(base.pathname));
            const filename = entry && source.pathname.slice(entry.pathname.length);
            if (filename && /^[a-z0-9_-]+-[a-f0-9]{20}\.pck$/.test(filename)) {
                const bucket = localChunks.has(filename) ? previewContent :
                    previousChunks.has(filename) ? previousContent :
                    slimChunks.has(filename) ? slimContent : sharedContent;
                const target = new URL(filename + source.search, bucket);
                if (target.href !== source.href) {
                    resource = request ? new Request(target.href, resource) : target.href;
                }
            }
        }
        return fetchAsset(resource, options);
    };
    window.suqiPreview = Object.freeze({
        checkpointKey: 'hongyuan_friends_save.json',
    });
})();
