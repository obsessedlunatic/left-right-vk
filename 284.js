function isLogEnabled() {
    try {
        if ("u" > typeof localStorage && '1' === localStorage.getItem('vk-bridge-log')) return true;
        if ("u" > typeof location) {
            const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
            if ('1' === hash.get('vk_log')) return true;
            const search = new URLSearchParams(location.search);
            if ('1' === search.get('vk_log')) return true;
        }
    } catch  {}
    return false;
}
function extractRequestId(data) {
    if (data && 'object' == typeof data && 'request_id' in data) {
        const rid = data.request_id;
        return null != rid ? rid : void 0;
    }
}
function createTap(bridge) {
    const pending = [];
    const onSend = (method, props)=>{
        pending.push({
            id: 0,
            dir: 'out',
            method: String(method ?? ''),
            data: props,
            ts: Date.now(),
            requestId: props?.request_id
        });
    };
    const incomingListener = (event)=>{
        const data = event?.detail?.data;
        pending.push({
            id: 0,
            dir: 'in',
            method: String(event?.detail?.type ?? ''),
            data,
            ts: Date.now(),
            requestId: extractRequestId(data)
        });
    };
    bridge.__setOnSend?.(onSend);
    bridge.subscribe(incomingListener);
    return {
        pending,
        incomingListener,
        onSend
    };
}
function removeTap(bridge, handle) {
    bridge.__setOnSend?.(void 0);
    bridge.unsubscribe?.(handle.incomingListener);
}
export { createTap, isLogEnabled, removeTap };

//# sourceMappingURL=284.js.map