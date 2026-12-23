import { __webpack_require__ } from "./0~rslib-runtime.js";
import { isLogEnabled, removeTap, createTap } from "./284.js";
var logger_namespaceObject = {};
__webpack_require__.r(logger_namespaceObject);
__webpack_require__.d(logger_namespaceObject, {
    attachLogger: ()=>attachLogger,
    attachLoggerIfEnabled: ()=>attachLoggerIfEnabled
});
function createLogStore(options = {}) {
    const maxSize = options.maxSize ?? 500;
    const entries = [];
    let counter = 0;
    const listeners = new Set();
    function notify() {
        for (const fn of listeners)try {
            fn();
        } catch  {}
    }
    function nextId() {
        counter += 1;
        if (counter > 0x7fffffff) counter = 1;
        return counter;
    }
    return {
        maxSize,
        push (entry) {
            const full = {
                id: nextId(),
                ...entry
            };
            entries.push(full);
            if (entries.length > maxSize) entries.splice(0, entries.length - maxSize);
            notify();
        },
        all () {
            return entries.slice();
        },
        filter (query) {
            const q = query.trim().toLowerCase();
            if (!q) return entries.slice();
            return entries.filter((e)=>{
                if (e.method.toLowerCase().includes(q)) return true;
                try {
                    return JSON.stringify(e.data).toLowerCase().includes(q);
                } catch  {
                    return false;
                }
            });
        },
        clear () {
            entries.length = 0;
            notify();
        },
        getById (id) {
            return entries.find((e)=>e.id === id) ?? null;
        },
        serialize (list) {
            try {
                return JSON.stringify(list, null, 2);
            } catch  {
                return JSON.stringify(list.map((e)=>({
                        ...e,
                        data: '[unserializable]'
                    })), null, 2);
            }
        },
        onChange (fn) {
            listeners.add(fn);
            return ()=>listeners.delete(fn);
        }
    };
}
function copyText(text) {
    if ("u" > typeof navigator && navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).catch(()=>fallbackCopy(text));
    return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
    if ("u" < typeof document) return;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
        document.execCommand('copy');
    } catch  {}
    ta.remove();
}
const PREFIX = 'vk-bridge-log';
const STYLE_ID = `${PREFIX}-style`;
function ensureStyles() {
    if ("u" < typeof document || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
.${PREFIX}-root{all:initial;position:fixed;z-index:2147483647;right:12px;bottom:12px;
  width:360px;max-width:calc(100vw - 24px);height:320px;max-height:calc(100vh - 24px);
  display:flex;flex-direction:column;font:12px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
  color:#e8e8e8;background:#1e1e1e;border:1px solid #3a3a3a;border-radius:8px;
  box-shadow:0 8px 24px rgba(0,0,0,.4);box-sizing:border-box}
.${PREFIX}-root *{all:revert;box-sizing:border-box}
.${PREFIX}-head{display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:move;touch-action:none;
  background:#252526;border-bottom:1px solid #3a3a3a;border-radius:8px 8px 0 0;user-select:none}
.${PREFIX}-title{font-weight:600;font-size:12px;flex:0 0 auto}
.${PREFIX}-count{font-size:10px;color:#9aa;background:#333;padding:1px 5px;border-radius:8px;flex:0 0 auto}
.${PREFIX}-filter{flex:1 1 auto;min-width:40px;font-size:11px;padding:2px 6px;border:1px solid #444;
  border-radius:4px;background:#1e1e1e;color:#e8e8e8}
.${PREFIX}-btn{font-size:11px;padding:2px 6px;border:1px solid #444;border-radius:4px;background:#2d2d2d;
  color:#ddd;cursor:pointer;flex:0 0 auto}
.${PREFIX}-btn:hover{background:#3a3a3a}
.${PREFIX}-exec{display:flex;flex-direction:column;gap:6px;padding:6px 8px;
  background:#252526;border-bottom:1px solid #3a3a3a}
.${PREFIX}-exec-method{font-size:11px;padding:2px 6px;border:1px solid #444;border-radius:4px;
  background:#1e1e1e;color:#e8e8e8}
.${PREFIX}-exec-params{font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  padding:4px 6px;border:1px solid #444;border-radius:4px;background:#1e1e1e;color:#e8e8e8;
  resize:vertical;min-height:56px}
.${PREFIX}-exec-row{display:flex;align-items:center;gap:6px}
.${PREFIX}-exec-error{font-size:10px;color:#f48771;flex:1 1 auto;min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.${PREFIX}-list{flex:1 1 auto;overflow-y:auto;padding:4px 0}
.${PREFIX}-row{display:flex;align-items:flex-start;gap:6px;padding:3px 8px;border-bottom:1px solid #2a2a2a}
.${PREFIX}-row:hover{background:#262626}
.${PREFIX}-dir{flex:0 0 auto;font-weight:700;width:12px;text-align:center}
.${PREFIX}-dir-out{color:#4ec9b0}
.${PREFIX}-dir-in{color:#569cd6}
.${PREFIX}-body{flex:1 1 auto;min-width:0;cursor:pointer}
.${PREFIX}-method{font-weight:600;color:#dcdcaa;word-break:break-all}
.${PREFIX}-meta{color:#888;font-size:10px}
.${PREFIX}-data{color:#ccc;font-size:11px;white-space:pre-wrap;word-break:break-word;margin-top:2px;
  max-height:240px;overflow:auto}
.${PREFIX}-copy{flex:0 0 auto;font-size:10px}
.${PREFIX}-empty{padding:16px;text-align:center;color:#777}
.${PREFIX}-group-children{margin-left:18px;border-left:1px solid #333;padding-left:4px}
.${PREFIX}-child-row{display:flex;align-items:flex-start;gap:6px;padding:2px 4px}
.${PREFIX}-group-count{font-size:10px;color:#9aa;background:#333;padding:1px 5px;border-radius:8px;flex:0 0 auto}
.${PREFIX}-caret{flex:0 0 auto;width:10px;color:#888;cursor:pointer;text-align:center}
.${PREFIX}-fab{all:initial;position:fixed!important;z-index:2147483647!important;right:12px!important;
  bottom:12px!important;width:44px!important;height:44px!important;box-sizing:border-box!important;
  border-radius:50%!important;background:#0077ff!important;color:#fff!important;
  font:600 16px/44px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif!important;
  text-align:center;cursor:pointer;border:none;box-shadow:0 4px 12px rgba(0,0,0,.4);
  touch-action:none;user-select:none;display:flex;align-items:center;justify-content:center}
.${PREFIX}-fab:hover{background:#0066dd}
.${PREFIX}-fab-badge{position:absolute;top:-4px;right:-4px;min-width:16px;height:16px;padding:0 4px;
  border-radius:8px;background:#e64646;color:#fff;font-size:10px;line-height:16px;text-align:center;
  font-weight:700;display:none}
`.replace(/\n\s*/g, '');
    document.head.appendChild(style);
}
function formatTime(ts) {
    const d = new Date(ts);
    const pad = (n)=>String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}
function dataToString(entry, pretty) {
    try {
        if (void 0 === entry.data) return '';
        return pretty ? JSON.stringify(entry.data, null, 2) : JSON.stringify(entry.data);
    } catch  {
        return String(entry.data);
    }
}
function bodyWithoutRequestId(data) {
    if (data && 'object' == typeof data) {
        const { request_id: _omit, ...rest } = data;
        return rest;
    }
    return {};
}
function isBridgeEvent(entry) {
    return entry.method.startsWith('VKWebApp');
}
function entryMatchesQuery(entry, q) {
    if (entry.method.toLowerCase().includes(q)) return true;
    try {
        return JSON.stringify(entry.data).toLowerCase().includes(q);
    } catch  {
        return false;
    }
}
function countUnseen(entries, lastSeenId) {
    const maxId = entries.length > 0 ? entries[entries.length - 1].id : 0;
    return Math.max(0, maxId - lastSeenId);
}
function buildGroups(entries) {
    const byReqId = new Map();
    const groups = [];
    const order = [];
    for (const entry of entries)if (null != entry.requestId) {
        const rid = String(entry.requestId);
        let bucket = byReqId.get(rid);
        if (!bucket) {
            bucket = [];
            byReqId.set(rid, bucket);
            order.push(rid);
        }
        bucket.push(entry);
    } else {
        const standaloneKey = `__s_${entry.id}`;
        byReqId.set(standaloneKey, [
            entry
        ]);
        order.push(standaloneKey);
    }
    for (const rid of order){
        const items = byReqId.get(rid);
        if (items) groups.push({
            key: items[0].id,
            items
        });
    }
    return groups;
}
function makeDraggable(el, handlers) {
    const threshold = handlers.threshold ?? 0;
    let pointerId = -1;
    let startX = 0;
    let startY = 0;
    let dragging = false;
    el.addEventListener('pointerdown', (e)=>{
        if (!e.isPrimary) return;
        if (handlers.onStart?.(e) === false) return;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        dragging = false;
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
    });
    el.addEventListener('pointermove', (e)=>{
        if (e.pointerId !== pointerId) return;
        if (!dragging) {
            if (Math.abs(e.clientX - startX) < threshold && Math.abs(e.clientY - startY) < threshold) return;
            dragging = true;
        }
        handlers.onMove(e, e.clientX - startX, e.clientY - startY);
    });
    const end = (e)=>{
        if (e.pointerId !== pointerId) return;
        pointerId = -1;
        const moved = dragging;
        dragging = false;
        handlers.onEnd?.(moved);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
}
function renderEntryRow(store, state, onSend, rerender, entry, indent) {
    const row = document.createElement('div');
    row.className = indent ? `${PREFIX}-child-row` : `${PREFIX}-row`;
    const dir = document.createElement('span');
    dir.className = `${PREFIX}-dir ${PREFIX}-dir-${entry.dir}`;
    dir.textContent = 'out' === entry.dir ? '↑' : '↓';
    const body = document.createElement('div');
    body.className = `${PREFIX}-body`;
    const method = document.createElement('div');
    method.className = `${PREFIX}-method`;
    method.textContent = entry.method;
    const meta = document.createElement('div');
    meta.className = `${PREFIX}-meta`;
    meta.textContent = formatTime(entry.ts) + (entry.requestId ? ` · #${entry.requestId}` : '');
    body.append(method, meta);
    if (state.expanded.has(entry.id)) {
        const data = document.createElement('div');
        data.className = `${PREFIX}-data`;
        data.textContent = dataToString(entry, state.prettyIds.has(entry.id));
        body.appendChild(data);
    }
    body.addEventListener('click', ()=>{
        if (state.expanded.has(entry.id)) state.expanded.delete(entry.id);
        else state.expanded.add(entry.id);
        rerender();
    });
    const prettyBtn = document.createElement('button');
    prettyBtn.className = `${PREFIX}-btn ${PREFIX}-copy`;
    prettyBtn.type = 'button';
    prettyBtn.textContent = 'pretty';
    prettyBtn.addEventListener('click', (e)=>{
        e.stopPropagation();
        if (state.prettyIds.has(entry.id)) state.prettyIds.delete(entry.id);
        else {
            state.prettyIds.add(entry.id);
            state.expanded.add(entry.id);
        }
        rerender();
    });
    row.append(dir, body, prettyBtn);
    if ('out' === entry.dir && onSend) {
        const sendBtn = document.createElement('button');
        sendBtn.className = `${PREFIX}-btn ${PREFIX}-copy`;
        sendBtn.type = 'button';
        sendBtn.textContent = 'send';
        sendBtn.addEventListener('click', (e)=>{
            e.stopPropagation();
            onSend(entry.method, bodyWithoutRequestId(entry.data));
        });
        row.append(sendBtn);
    }
    const copyBtn = document.createElement('button');
    copyBtn.className = `${PREFIX}-btn ${PREFIX}-copy`;
    copyBtn.type = 'button';
    copyBtn.textContent = 'copy';
    copyBtn.addEventListener('click', (e)=>{
        e.stopPropagation();
        copyText(store.serialize([
            entry
        ]));
    });
    row.append(copyBtn);
    return row;
}
function parseParams(text) {
    const trimmed = text.trim();
    if ('' === trimmed) return {
        ok: true,
        value: {}
    };
    let parsed;
    try {
        parsed = JSON.parse(trimmed);
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : 'Invalid JSON'
        };
    }
    if ('object' != typeof parsed || null === parsed || Array.isArray(parsed)) return {
        ok: false,
        error: 'Params must be a JSON object'
    };
    return {
        ok: true,
        value: parsed
    };
}
function uniqueMethods(entries) {
    const names = new Set();
    for (const entry of entries)if (entry.method) names.add(entry.method);
    return [
        ...names
    ].sort();
}
const MAX_VISIBLE = 200;
const EXEC_METHODS_ID = `${PREFIX}-exec-methods`;
const BODY_POLL_MS = 50;
const BODY_WAIT_CAP_MS = 5000;
function whenBodyReady(onReady, doc) {
    if (doc.body) return void onReady();
    const started = Date.now();
    let done = false;
    const tryMount = ()=>{
        if (done) return;
        if (doc.body) {
            done = true;
            onReady();
            return;
        }
        if (Date.now() - started > BODY_WAIT_CAP_MS) {
            done = true;
            return;
        }
        setTimeout(tryMount, BODY_POLL_MS);
    };
    if ('loading' === doc.readyState) doc.addEventListener('DOMContentLoaded', tryMount, {
        once: true
    });
    tryMount();
}
function mountPanel(store, onSend) {
    if ("u" < typeof document) return {
        show () {},
        hide () {}
    };
    ensureStyles();
    const root = document.createElement('div');
    root.className = `${PREFIX}-root`;
    root.style.display = 'none';
    const fab = document.createElement('button');
    fab.className = `${PREFIX}-fab`;
    fab.type = 'button';
    fab.title = 'VK Bridge Log';
    fab.textContent = '🪵';
    const fabBadge = document.createElement('span');
    fabBadge.className = `${PREFIX}-fab-badge`;
    fabBadge.textContent = '0';
    fab.append(fabBadge);
    const head = document.createElement('div');
    head.className = `${PREFIX}-head`;
    const title = document.createElement('span');
    title.className = `${PREFIX}-title`;
    title.textContent = 'VK Bridge Log';
    const count = document.createElement('span');
    count.className = `${PREFIX}-count`;
    count.textContent = '0';
    const filter = document.createElement('input');
    filter.className = `${PREFIX}-filter`;
    filter.type = 'text';
    filter.placeholder = 'filter…';
    filter.value = '';
    const exportBtn = document.createElement('button');
    exportBtn.className = `${PREFIX}-btn`;
    exportBtn.type = 'button';
    exportBtn.textContent = 'export';
    const sortBtn = document.createElement('button');
    sortBtn.className = `${PREFIX}-btn`;
    sortBtn.type = 'button';
    const clearBtn = document.createElement('button');
    clearBtn.className = `${PREFIX}-btn`;
    clearBtn.type = 'button';
    clearBtn.textContent = 'clear';
    const hideBtn = document.createElement('button');
    hideBtn.className = `${PREFIX}-btn`;
    hideBtn.type = 'button';
    hideBtn.textContent = '×';
    const execBtn = document.createElement('button');
    execBtn.className = `${PREFIX}-btn`;
    execBtn.type = 'button';
    execBtn.textContent = 'exec';
    execBtn.title = 'Execute a method with custom params';
    const execSection = document.createElement('div');
    execSection.className = `${PREFIX}-exec`;
    execSection.style.display = 'none';
    const methodInput = document.createElement('input');
    methodInput.className = `${PREFIX}-exec-method`;
    methodInput.type = 'text';
    methodInput.placeholder = 'VKWebAppGetUserInfo';
    methodInput.autocomplete = 'off';
    methodInput.setAttribute('list', EXEC_METHODS_ID);
    const methodsList = document.createElement('datalist');
    methodsList.id = EXEC_METHODS_ID;
    const paramsInput = document.createElement('textarea');
    paramsInput.className = `${PREFIX}-exec-params`;
    paramsInput.placeholder = '{"key": "value"}';
    paramsInput.rows = 4;
    paramsInput.spellcheck = false;
    const execRow = document.createElement('div');
    execRow.className = `${PREFIX}-exec-row`;
    const execError = document.createElement('span');
    execError.className = `${PREFIX}-exec-error`;
    const execSendBtn = document.createElement('button');
    execSendBtn.className = `${PREFIX}-btn`;
    execSendBtn.type = 'button';
    execSendBtn.textContent = 'send';
    execRow.append(execError, execSendBtn);
    execSection.append(methodInput, methodsList, paramsInput, execRow);
    function showError(message) {
        execError.textContent = message;
    }
    function refreshMethodSuggestions() {
        methodsList.replaceChildren(...uniqueMethods(store.all()).map((name)=>{
            const option = document.createElement('option');
            option.value = name;
            return option;
        }));
    }
    function toggleExec() {
        if ('none' !== execSection.style.display) {
            execSection.style.display = 'none';
            return;
        }
        refreshMethodSuggestions();
        execSection.style.display = 'flex';
        methodInput.focus();
    }
    function doSend() {
        const method = methodInput.value.trim();
        if (!method) return void showError('method is required');
        const params = parseParams(paramsInput.value);
        if (!params.ok) return void showError(params.error);
        showError('');
        onSend?.(method, params.value);
    }
    execBtn.addEventListener('click', toggleExec);
    execSendBtn.addEventListener('click', doSend);
    function submitOnShortcut(event) {
        if ('Enter' === event.key && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            doSend();
        }
    }
    methodInput.addEventListener('keydown', submitOnShortcut);
    paramsInput.addEventListener('keydown', submitOnShortcut);
    if (onSend) head.append(title, count, filter, execBtn, sortBtn, exportBtn, clearBtn, hideBtn);
    else head.append(title, count, filter, sortBtn, exportBtn, clearBtn, hideBtn);
    const list = document.createElement('div');
    list.className = `${PREFIX}-list`;
    root.append(head, execSection, list);
    let mounted = false;
    let showRequested = false;
    let destroyed = false;
    function mount() {
        if (mounted || destroyed || !document.body) return;
        mounted = true;
        document.body.appendChild(root);
        document.body.appendChild(fab);
        if (showRequested) showPanel();
    }
    const state = {
        expanded: new Set(),
        prettyIds: new Set(),
        newestFirst: true,
        filterQuery: ''
    };
    let lastSeenId = 0;
    function renderEntryRowFor(entry, indent) {
        return renderEntryRow(store, state, onSend, render, entry, indent);
    }
    function render() {
        const all = store.all();
        count.textContent = String(all.length);
        const unseen = countUnseen(all, lastSeenId);
        if (unseen > 0) {
            fabBadge.textContent = String(unseen);
            fabBadge.style.display = 'block';
        } else fabBadge.style.display = 'none';
        const q = state.filterQuery.trim().toLowerCase();
        const filtered = all.filter((e)=>isBridgeEvent(e) && (!q || entryMatchesQuery(e, q)));
        const visible = filtered.slice(-MAX_VISIBLE);
        const groups = buildGroups(visible);
        if (state.newestFirst) groups.reverse();
        list.replaceChildren();
        if (0 === groups.length) {
            const empty = document.createElement('div');
            empty.className = `${PREFIX}-empty`;
            empty.textContent = state.filterQuery ? 'no matches' : 'no messages yet';
            list.appendChild(empty);
            return;
        }
        for (const group of groups){
            const isGroup = group.items.length > 1;
            const head = group.items[0];
            if (!isGroup) {
                list.appendChild(renderEntryRowFor(head, false));
                continue;
            }
            const row = document.createElement('div');
            row.className = `${PREFIX}-row`;
            const caret = document.createElement('span');
            caret.className = `${PREFIX}-caret`;
            caret.textContent = state.expanded.has(group.key) ? '▾' : '▸';
            const body = document.createElement('div');
            body.className = `${PREFIX}-body`;
            const method = document.createElement('div');
            method.className = `${PREFIX}-method`;
            method.textContent = head.method;
            const meta = document.createElement('div');
            meta.className = `${PREFIX}-meta`;
            const reqId = head.requestId;
            const dirs = group.items.map((i)=>'out' === i.dir ? '↑' : '↓').join(' ');
            meta.textContent = `${formatTime(head.ts)} · #${reqId} · ${dirs}`;
            body.append(method, meta);
            const copyBtn = document.createElement('button');
            copyBtn.className = `${PREFIX}-btn ${PREFIX}-copy`;
            copyBtn.type = 'button';
            copyBtn.textContent = 'copy';
            copyBtn.addEventListener('click', (e)=>{
                e.stopPropagation();
                copyText(store.serialize(group.items));
            });
            row.append(caret, body, copyBtn);
            const toggleExpand = ()=>{
                if (state.expanded.has(group.key)) state.expanded.delete(group.key);
                else state.expanded.add(group.key);
                render();
            };
            row.addEventListener('click', toggleExpand);
            list.appendChild(row);
            if (state.expanded.has(group.key)) {
                const children = document.createElement('div');
                children.className = `${PREFIX}-group-children`;
                for (const item of group.items)children.appendChild(renderEntryRowFor(item, true));
                list.appendChild(children);
            }
        }
    }
    let renderTimer;
    function scheduleRender() {
        if (renderTimer) return;
        renderTimer = setTimeout(()=>{
            renderTimer = void 0;
            render();
        }, 50);
    }
    let filterTimer;
    filter.addEventListener('input', ()=>{
        if (filterTimer) clearTimeout(filterTimer);
        filterTimer = setTimeout(()=>{
            state.filterQuery = filter.value;
            render();
        }, 150);
    });
    clearBtn.addEventListener('click', ()=>{
        state.expanded.clear();
        store.clear();
    });
    exportBtn.addEventListener('click', ()=>{
        const q = state.filterQuery.trim().toLowerCase();
        copyText(store.serialize(store.all().filter((e)=>isBridgeEvent(e) && (!q || entryMatchesQuery(e, q)))));
    });
    function updateSortBtn() {
        sortBtn.textContent = state.newestFirst ? '↓' : '↑';
        sortBtn.title = state.newestFirst ? 'Newest first' : 'Oldest first';
    }
    sortBtn.addEventListener('click', ()=>{
        state.newestFirst = !state.newestFirst;
        updateSortBtn();
        render();
    });
    updateSortBtn();
    function showPanel() {
        if (!mounted) {
            showRequested = true;
            return;
        }
        root.style.display = 'flex';
        fab.style.display = 'none';
        const all = store.all();
        lastSeenId = all.length > 0 ? all[all.length - 1].id : 0;
        fabBadge.style.display = 'none';
        render();
    }
    function hidePanel() {
        if (!mounted) {
            showRequested = false;
            return;
        }
        root.style.display = 'none';
        fab.style.display = 'flex';
    }
    hideBtn.addEventListener('click', hidePanel);
    const FAB_POS_KEY = 'vk-bridge-log-fab-pos';
    const DRAG_THRESHOLD = 5;
    let suppressFabClick = false;
    let fabGrabOffsetX = 0;
    let fabGrabOffsetY = 0;
    function clampFab(left, top) {
        const width = fab.offsetWidth || 44;
        const height = fab.offsetHeight || 44;
        const maxLeft = Math.max(0, window.innerWidth - width);
        const maxTop = Math.max(0, window.innerHeight - height);
        return {
            left: Math.min(Math.max(0, left), maxLeft),
            top: Math.min(Math.max(0, top), maxTop)
        };
    }
    function setFabPosition(left, top) {
        const pos = clampFab(left, top);
        fab.style.setProperty('left', `${pos.left}px`, 'important');
        fab.style.setProperty('top', `${pos.top}px`, 'important');
        fab.style.setProperty('right', 'auto', 'important');
        fab.style.setProperty('bottom', 'auto', 'important');
    }
    function restoreFabPosition() {
        try {
            const raw = localStorage.getItem(FAB_POS_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if ('number' != typeof parsed.left || 'number' != typeof parsed.top) return;
            setFabPosition(parsed.left, parsed.top);
        } catch  {}
    }
    makeDraggable(fab, {
        threshold: DRAG_THRESHOLD,
        onStart (e) {
            const rect = fab.getBoundingClientRect();
            fabGrabOffsetX = e.clientX - rect.left;
            fabGrabOffsetY = e.clientY - rect.top;
        },
        onMove (e) {
            setFabPosition(e.clientX - fabGrabOffsetX, e.clientY - fabGrabOffsetY);
        },
        onEnd (moved) {
            if (!moved) return;
            suppressFabClick = true;
            const rect = fab.getBoundingClientRect();
            try {
                localStorage.setItem(FAB_POS_KEY, JSON.stringify({
                    left: rect.left,
                    top: rect.top
                }));
            } catch  {}
        }
    });
    fab.addEventListener('click', ()=>{
        if (suppressFabClick) {
            suppressFabClick = false;
            return;
        }
        showPanel();
    });
    restoreFabPosition();
    let startRight = 0;
    let startBottom = 0;
    makeDraggable(head, {
        onStart (e) {
            const target = e.target;
            if (target === filter || target?.closest('button')) return false;
            const rect = root.getBoundingClientRect();
            startRight = window.innerWidth - rect.right;
            startBottom = window.innerHeight - rect.bottom;
        },
        onMove (_e, deltaX, deltaY) {
            const right = Math.max(0, startRight - deltaX);
            const bottom = Math.max(0, startBottom - deltaY);
            root.style.right = `${right}px`;
            root.style.bottom = `${bottom}px`;
        }
    });
    const unsub = store.onChange(scheduleRender);
    render();
    whenBodyReady(mount, document);
    return {
        show () {
            showPanel();
        },
        hide () {
            hidePanel();
        },
        destroy () {
            destroyed = true;
            unsub();
            root.remove();
            fab.remove();
        }
    };
}
function extractRequestId(data) {
    if (data && 'object' == typeof data && 'request_id' in data) {
        const rid = data.request_id;
        return null != rid ? rid : void 0;
    }
}
function attachLogger(bridge, tap) {
    removeTap(bridge, tap);
    const store = createLogStore({
        maxSize: 500
    });
    for (const entry of tap.pending)store.push({
        dir: entry.dir,
        method: entry.method,
        data: entry.data,
        ts: entry.ts,
        requestId: entry.requestId
    });
    bridge.__setOnSend?.((method, props)=>{
        store.push({
            dir: 'out',
            method: String(method ?? ''),
            data: props,
            ts: Date.now(),
            requestId: props?.request_id
        });
    });
    const incomingListener = (event)=>{
        const data = event?.detail?.data;
        store.push({
            dir: 'in',
            method: String(event?.detail?.type ?? ''),
            data,
            ts: Date.now(),
            requestId: extractRequestId(data)
        });
    };
    bridge.subscribe(incomingListener);
    let panel = null;
    try {
        panel = mountPanel(store, (method, props)=>{
            Promise.resolve(bridge.send(method, props)).catch(()=>{});
        });
    } catch  {
        panel = null;
    }
    const api = {
        list () {
            return store.all();
        },
        filter (query) {
            return store.filter(query);
        },
        clear () {
            store.clear();
        },
        copy (id) {
            const entry = store.getById(id);
            if (!entry) return null;
            const serialized = store.serialize([
                entry
            ]);
            copyText(serialized);
            return serialized;
        },
        export (query) {
            const list = query ? store.filter(query) : store.all();
            const serialized = store.serialize(list);
            copyText(serialized);
            return serialized;
        },
        show () {
            panel?.show();
        },
        hide () {
            panel?.hide();
        }
    };
    if ("u" > typeof window) window.__vkBridgeLog = api;
    return api;
}
function attachLoggerIfEnabled(bridge) {
    if (!isLogEnabled() || "u" < typeof window) return null;
    const tap = createTap(bridge);
    return attachLogger(bridge, tap);
}
export { attachLogger, attachLoggerIfEnabled, logger_namespaceObject };

//# sourceMappingURL=218.js.map