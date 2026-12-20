import { renderInsights } from './charts.js';
import { createData, summarize } from './data.js';
import { date, icon } from './format.js';
import { csv, records } from './records.js';
import { renderDetail, renderTable, rowId } from './views.js';
import './locale.js';
import 'wj-elements/wje-icon.js';
import 'wj-elements/wje-button.js';
import 'wj-elements/wje-aside.js';
import 'wj-elements/wje-avatar.js';
import 'wj-elements/wje-badge.js';
import 'wj-elements/wje-card.js';
import 'wj-elements/wje-input.js';
import 'wj-elements/wje-menu-item.js';
import 'wj-elements/wje-menu.js';
import 'wj-elements/wje-option.js';
import 'wj-elements/wje-options.js';
import 'wj-elements/wje-popup.js';
import 'wj-elements/wje-select.js';
import 'wj-elements/wje-pagination.js';
import 'wj-elements/wje-sliding-container.js';
import 'wj-elements/wje-toast.js';
import '@fontsource-variable/inter';
import 'wj-elements/light.css';
import 'wj-elements/dark.css';
import 'wj-elements/style.css';
import './style.css';

const get = id => document.getElementById(id);
const app = get('app');
const drawer = get('drawer');
const sidebar = get('sidebar');
const search = get('search');
const title = document.querySelector('h1');
const workspace = document.querySelector('.workspace');
const narrow = matchMedia('(max-width: 768px)');
const views = {
    overview: ['Overview', 'layout-dashboard'],
    orders: ['Orders', 'shopping-bag'],
    customers: ['Customers', 'users'],
    products: ['Products', 'package'],
};
const shortcuts = { Pending: ['Pending', 'clock-hour-4'], Refunded: ['Refunded', 'receipt-refund'] };
const state = { view: 'overview', days: 30, query: '', status: 'All', sort: '', ascending: false, page: 0 };
const orders = createData();
const original = new Map(orders.map(o => [o.id, o.status]));
let report, rows, selected, returnFocus;
let changes = {};
try {
    const saved = JSON.parse(localStorage.getItem('forma.orders'));
    if (saved?.date === orders[0].date) {
        for (const o of orders) {
            const status = saved.changes?.[o.id];
            if (['Paid', 'Pending', 'Refunded'].includes(status)) o.status = changes[o.id] = status;
        }
    }
} catch { /* The demo can also run with browser storage disabled. */ }

function persist(key, value) {
    try { localStorage.setItem('forma.' + key, value); } catch { /* Keep this session in memory. */ }
}

function announce(text) {
    const toast = Object.assign(document.createElement('wje-toast'), {
        textContent: text, color: 'primary', stackPosition: 'bottom-center', duration: 2500, closable: true,
    });
    toast.start();
}

function menu(items) {
    return Object.entries(items).map(([key, [label, symbol]]) => `
        <wje-menu-item data-page="${key}" tabindex="0">${icon(symbol)}${label}
            ${shortcuts[key] ? `<span slot="end" id="count-${key}"></span>` : ''}
        </wje-menu-item>`).join('');
}
get('navigation').innerHTML = menu(views);
get('shortcuts').innerHTML = menu(shortcuts);
get('theme').firstElementChild.setAttribute('name', document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
if (!navigator.platform.includes('Mac')) search.querySelector('kbd').textContent = 'Ctrl K';

function toggleNav(open) {
    const wasOpen = sidebar.classList.contains('open');
    sidebar.classList.toggle('open', open && narrow.matches);
    get('shade').hidden = !(open && narrow.matches);
    workspace.inert = open && narrow.matches;
    if (wasOpen && !open) get('menu').focus();
    if (open && narrow.matches) sidebar.querySelector('[data-page]').focus();
}

get('menu').addEventListener('wje-button:click', () => {
    if (narrow.matches) toggleNav(true);
    else app.classList.toggle('compact');
});
get('shade').onclick = () => toggleNav(false);
narrow.onchange = () => { toggleNav(false); app.classList.remove('compact'); };
get('theme').addEventListener('wje-button:click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    get('theme').firstElementChild.setAttribute('name', theme === 'dark' ? 'sun' : 'moon');
    persist('theme', theme);
});

function highlightNav() {
    const active = state.view === 'orders' && shortcuts[state.status] ? state.status : state.view;
    for (const el of sidebar.querySelectorAll('[data-page]')) {
        if (el.dataset.page === active) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
    }
    for (const status of Object.keys(shortcuts)) {
        get('count-' + status).textContent = report.current.filter(o => o.status === status).length;
    }
}

function table() {
    rows = records(report.current, state.view, state.query, state.status);
    const key = state.sort;
    if (key) rows = [...rows].sort((a, b) => {
        const compare = typeof a[key] === 'number' ? a[key] - b[key] : a[key].localeCompare(b[key]);
        return state.ascending ? compare : -compare;
    });
    state.size = state.view === 'overview' ? 5 : 10;
    state.page = Math.min(state.page, Math.max(0, Math.ceil(rows.length / state.size) - 1));
    get('export').toggleAttribute('disabled', !rows.length);
    renderTable(get('records'), rows, state);
    highlightNav();
    rememberTable();
}

/** Preserve filtering, sort and page across a visit to a related order. */
function rememberTable() {
    const {view, query, sort, ascending, page} = state;
    history.replaceState({...history.state, days: state.days, table: {view, query, sort, ascending, page}}, '');
}

function render() {
    report = summarize(orders, state.days);
    const heading = views[state.view][0];
    title.textContent = heading;
    document.title = heading + ' · Forma';
    get('insights').hidden = state.view !== 'overview';
    if (state.view === 'overview') renderInsights(get('insights'), report);
    table();
    const dates = get('dates');
    dates.textContent = date(report.series[0].date) + ' – ' + date(report.series.at(-1).date, true);
    if (Object.keys(changes).length) {
        dates.insertAdjacentHTML('beforeend', ' <wje-button id="reset" fill="link" color="primary">Reset demo</wje-button>');
    }
}

function navigate(key) {
    toggleNav(false);
    const status = shortcuts[key] ? key : 'All';
    const page = shortcuts[key] ? 'orders' : key;
    state.query = search.value = '';
    if (state.view === page) {
        state.status = status;
        state.page = 0;
        state.sort = '';
        render();
        workspace.scrollTop = 0;
    } else {
        location.hash = '/' + page + (status === 'All' ? '' : '?status=' + status);
    }
    updateFilterUrl();
}

function updateFilterUrl() {
    if (state.view === 'orders' && location.hash.split('?')[0] === '#/orders') {
        history.replaceState(history.state, '', '#/orders' + (state.status === 'All' ? '' : '?status=' + state.status));
    }
}

function closeDetail() {
    selected = null;
    if (drawer.isOpen) drawer.close();
}

function openDetail(row) {
    selected = row;
    renderDetail(get('detail'), row, report.current);
    app.inert = true;
    if (!drawer.isOpen) drawer.open();
    else get('detail').focus();
}

/** Routes keep a table visible behind its detail, including on deep links and browser Back. */
function route() {
    const [path, params] = location.hash.slice(2).split('?');
    const [key, id] = path.split('/');
    const view = Object.hasOwn(views, key) ? key : 'overview';
    const status = new URLSearchParams(params).get('status');
    if (!id) closeDetail();
    const restoreFocus = !id && returnFocus;
    if (view !== state.view) {
        if (state.view !== 'overview' || !state.query) state.query = search.value = '';
        Object.assign(state, { view, page: 0, sort: '', status: 'All' });
        workspace.scrollTop = 0;
    }
    const savedTable = history.state?.table;
    if (savedTable?.view === view) {
        Object.assign(state, savedTable);
        if (search.value !== state.query) search.value = state.query;
    }
    state.status = view === 'orders' && ['Paid', 'Pending', 'Refunded'].includes(status) ? status : 'All';
    render();
    if (restoreFocus && !drawer.isOpen && !app.inert) focusRow();
    if (id) {
        const item = records(report.current, view).find(r => rowId(r) === id);
        if (item) openDetail(item);
        else {
            closeDetail();
            history.replaceState(null, '', '#/' + view);
            announce('This record is outside the current reporting period.');
        }
    }
}

function rememberChanges() {
    persist('orders', JSON.stringify({date: orders[0].date, changes}));
}

function saveOrder() {
    const status = get('payment').value[0];
    if (!selected || !['Paid', 'Pending', 'Refunded'].includes(status)) return;
    selected.status = status;
    if (original.get(selected.id) === status) delete changes[selected.id];
    else changes[selected.id] = status;
    rememberChanges();
    announce(selected.id + ' saved');
    closeDetail();
    render();
}

drawer.addEventListener('wje-sliding-container:open', () => {
    // Escape or browser Back may arrive while the opening animation is still running.
    if (!selected) drawer.close();
    else get('detail').focus();
});
drawer.addEventListener('wje-sliding-container:afterClose', () => {
    selected = null;
    app.inert = false;
    get('detail').replaceChildren();
    // The native close button and Esc should consume the row navigation only once.
    if (history.state?.fromTable) {
        history.back();
        return;
    }
    if (location.hash.split('?')[0].split('/')[2]) {
        history.replaceState(null, '', '#/' + state.view);
        updateFilterUrl();
    }
    focusRow();
});

async function focusRow() {
    // WJ Card reveals its slotted table after the component finishes rendering.
    await get('records').querySelector('wje-card').updateComplete;
    if (app.inert) return;
    const trigger = document.querySelector('tr[data-id="' + returnFocus + '"]');
    (trigger || title).focus({preventScroll: true});
    returnFocus = null;
}

function activate(target) {
    const link = target.closest('[data-page]');
    if (link) navigate(link.dataset.page);
    const row = target.closest('tr[data-id]');
    if (row) {
        returnFocus = row.dataset.id;
        const params = state.status === 'All' ? '' : '?status=' + state.status;
        history.pushState({fromTable: true, table: history.state?.table}, '',
            '#/' + state.view + '/' + returnFocus + params);
        route();
    }
}

app.addEventListener('click', event => {
    activate(event.target);
    if (event.target.closest('.brand')) toggleNav(false);
    const sort = event.target.closest('[data-sort]')?.dataset.sort;
    if (sort) {
        state.ascending = state.sort === sort ? !state.ascending : !['date', 'total', 'count', 'price', 'revenue'].includes(sort);
        state.sort = sort;
        state.page = 0;
        table();
        document.querySelector('[data-sort="' + sort + '"]').focus({preventScroll: true});
    }
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        if (sidebar.classList.contains('open')) toggleNav(false);
        else if (selected && !get('payment')?.classList.contains('active')) closeDetail();
        else if (event.target === search) clearSearch();
    }
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-page],tr[data-id]')) {
        event.preventDefault();
        activate(event.target);
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !app.inert) {
        event.preventDefault();
        toggleNav(false);
        search.focus();
    }
});

function clearSearch() {
    state.query = search.value = '';
    state.page = 0;
    table();
}

search.addEventListener('wje-input:input', () => {
    state.query = search.value.trim();
    state.page = 0;
    if (state.view === 'overview' && state.query) {
        history.pushState(null, '', '#/orders');
        route();
    }
    else table();
    workspace.scrollTop = 0;
});
search.addEventListener('wje-input:clear', clearSearch);

document.addEventListener('wje-select:change', event => {
    const select = event.detail.context;
    const value = select.value[0];
    if (select.id === 'range' && [7, 30, 90].includes(Number(value)) && state.days !== Number(value)) {
        state.days = Number(value);
        state.page = 0;
        render();
    } else if (select.id === 'filter' && value && value !== state.status) {
        state.status = value;
        state.page = 0;
        updateFilterUrl();
        table();
    }
});

get('records').addEventListener('wje-pagination:page-change', event => {
    if (state.page === event.detail.page) return;
    state.page = event.detail.page;
    table();
    workspace.scrollTop = 0;
});

document.addEventListener('wje-button:click', event => {
    switch (event.target.id) {
        case 'clear': navigate(state.view); break;
        case 'save': saveOrder(); break;
        case 'cancel': closeDetail(); break;
        case 'reset':
            for (const order of orders) order.status = original.get(order.id);
            changes = {};
            rememberChanges();
            render();
            announce('Demo data restored');
            break;
        case 'export': {
            const file = new Blob(['\uFEFF', csv(rows, state.view)], { type: 'text/csv;charset=utf-8' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(file);
            link.download = `forma-${state.view}-${state.days}d.csv`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            break;
        }
    }
});

window.addEventListener('hashchange', route);
await Promise.all([drawer.updateComplete, get('range').updateComplete]);
if ([7, 90].includes(history.state?.days)) {
    state.days = history.state.days;
    get('range').value = String(state.days);
}
route();
