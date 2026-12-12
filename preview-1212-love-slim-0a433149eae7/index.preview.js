(() => {
    const previewContent = new URL('./content/', location.href);
    const sharedContent = new URL('../content/', location.href);
    const previousContent = new URL('../preview-1207/content/', location.href);
    const localChunks = new Set(["call-26d605544d7850c44a00.pck", "call-27aaadbdebe24d0af115.pck", "call-814464530c80043a1e51.pck", "call-afabb39471df148e4488.pck", "call-bab23d080866a897ec31.pck", "call-bd69b36b95f66b45af04.pck", "call-cd6bb9ab0ebc07ccf58e.pck", "chengdu-464f0c627f974f120541.pck", "estate-9280b0b8d55912e134a3.pck", "finale-38826e857df3777fe780.pck", "finale-4a13bbb895099618f051.pck", "finale-6ae365ebc05885bee7d7.pck", "finale-cc0ee7d9c5f49ff48f14.pck", "hainan-3916ace6ba5626d2efae.pck", "hainan-a0b093781b1dd77109e8.pck", "hainan-e25508d0d100867e7186.pck", "hongkong-284844fcfefa0831bcf5.pck", "hongkong-6b144bdd401099288c5d.pck", "hongkong-86b15fe712f94a01421b.pck", "hongkong-a0660de1902305cecfb2.pck", "hongkong-adc3ce4999713e8f1c2f.pck", "hongkong-b7787ed08d8955337b02.pck", "hongkong-cf7fdd72b3f75ee71106.pck", "hongkong-f0443061b3ea421fe5fd.pck", "love-core-221966ddf9bc8cb3f5f2.pck", "love-core-7c1e0c495b72616b6f8e.pck", "love-core-91ab18207db677494397.pck", "love-core-ac624d80fdc8340add7a.pck", "love-core-c655ebbbfcbad7e3d5eb.pck", "love-core-fb87681bc3cee3b3369a.pck", "love-core-ffc2e08209d57b87e1a4.pck", "shanghai-7389e7767c4b8bc1a1e6.pck", "shanghai-78d74048c01fee200528.pck", "shanghai-8e343217991c6d401433.pck", "shanghai-b98636bfe70aab3ce1fc.pck", "shizuoka-01bdef112e99c0243862.pck", "shizuoka-0a9d501102e4973e7e9e.pck", "shizuoka-421f295202bb22b7394d.pck", "shizuoka-9d6453070db6c32d0ec0.pck", "shizuoka-b27866595015027c4cbc.pck", "shizuoka-bead9bee1a797fd09cdd.pck", "shizuoka-bf4f222587611919a659.pck", "shizuoka-e30a0f290c8b659d0606.pck", "shizuoka-f8676ad7d5807e2e87e8.pck", "world-e4dbf55e65ca0208f7fd.pck"]);
    const previousChunks = new Set(["estate-4cf810017b04535ec6b4.pck", "village-53a4024393a213855863.pck", "world-d9f3f9ffd8af4e73417a.pck"]);
    const fetchAsset = window.fetch.bind(window);
    window.fetch = (resource, options) => {
        if (typeof resource === 'string') {
            const source = new URL(resource, document.baseURI);
            if (source.origin === previewContent.origin &&
                source.pathname.startsWith(previewContent.pathname)) {
                const filename = source.pathname.slice(previewContent.pathname.length);
                if (/^[a-z0-9_-]+-[a-f0-9]{20}\.pck$/.test(filename)) {
                    const bucket = localChunks.has(filename) ? previewContent : previousChunks.has(filename) ? previousContent : sharedContent;
                    resource = new URL(filename + source.search, bucket).href;
                }
            }
        }
        return fetchAsset(resource, options);
    };
    window.suqiPreview = Object.freeze({
        checkpointKey: 'hongyuan_friends_preview_street_0a433149eae7_save.json',
    });
})();
