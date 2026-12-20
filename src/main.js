async function startDashboard() {
    const get = id => document.getElementById(id);
    const outlet = get('product-page');
    const header = document.querySelector('main > .page-head');
    const app = get('app');
    const drawer = get('drawer');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) drawer.animationDuration = '0';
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
    let storage;
    try { storage = sessionStorage; } catch { /* Local files may have storage disabled. */ }
    const directory = createDirectory(orders, storage);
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

    function announce(text, headline = 'Forma') {
        const saved = headline !== 'Forma';
        const toast = Object.assign(document.createElement('wje-toast'), {
            headline, textContent: text, color: saved ? 'success' : 'primary',
            stackPosition: narrow.matches ? 'top-center' : 'bottom-center', duration: 3000, closable: true,
        });
        toast.insertAdjacentHTML('afterbegin', icon(saved ? 'circle-check' : 'info-circle', 'media'));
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
        if (outlet.hidden) table();
        else highlightNav();
        const dates = get('dates');
        dates.textContent = date(report.series[0].date) + ' – ' + date(report.series.at(-1).date, true);
        if (Object.keys(changes).length || offers.hasOffers() || directory.hasChanges()) {
            dates.insertAdjacentHTML('beforeend', ' <wje-button id="reset" fill="link" color="primary">Reset demo</wje-button>');
        }
    }

    function navigate(key) {
        toggleNav(false);
        const status = shortcuts[key] ? key : 'All';
        const page = shortcuts[key] ? 'orders' : key;
        state.query = search.value = '';
        if (state.view === page && outlet.hidden) {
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
        if (row.id) renderOrder(get('detail'), row);
        else renderCustomer(get('detail'), row, report, directory.get(row.customerId), () => {
            editCustomer(row, directory, () => {
                render();
                const current = records(report.current, 'customers').find(item => item.customerId === row.customerId);
                if (selected === row) {
                    openDetail(current);
                    requestAnimationFrame(() => get('edit-customer')?.focus({ preventScroll: true }));
                }
                announce(current.customer, 'Customer saved');
            });
        });
        app.inert = true;
        if (!drawer.isOpen) drawer.open();
        else get('detail').focus();
    }

    // Keep the route after the hash so a shared link also works on static hosting.
    const routes = get('routes').content.firstElementChild;
    routes.root = location.pathname + '#';
    customElements.define('forma-product', class extends HTMLElement {
        connectedCallback() {
            this.draw();
            requestAnimationFrame(() => this.querySelector('h1')?.focus({preventScroll: true}));
        }

        draw() {
            const product = records(report.current, 'products').find(row => rowId(row) === this.$route.params.id);
            if (!product) {
                this.innerHTML = '<h1>Product not found</h1><a href="#/products">Back to products</a>';
                return;
            }
            document.title = product.product + ' · Forma';
            const related = report.current.filter(order => order.product === product.product);
            renderProduct(this, product, related, state.days, {
                saved: () => {
                    render();
                    this.draw();
                    requestAnimationFrame(() => get('promotion')?.focus({preventScroll: true}));
                    announce(product.product, 'Promotion saved');
                },
                showOrders: () => {
                    history.pushState({table: {view: 'orders', query: product.product, sort: '', page: 0}}, '', '#/orders');
                    route();
                },
                download,
            });
        }
    });
    document.body.append(routes);
    await routes.updateComplete;

    // A narrow product page stacks its photo above the price instead of a draggable split.
    let wide;
    new ResizeObserver(([entry]) => {
        if (outlet.hidden) return;
        const next = entry.contentRect.width >= 670;
        if (wide !== undefined && next !== wide) {
            requestAnimationFrame(() => outlet.querySelector('forma-product')?.draw());
        }
        wide = next;
    }).observe(outlet);

    /** Routes keep a table visible behind its detail, including on deep links and browser Back. */
    function route() {
        const [path, params] = location.hash.slice(2).split('?');
        const [key, id] = path.split('/');
        const view = Object.hasOwn(views, key) ? key : 'overview';
        const status = new URLSearchParams(params).get('status');
        const productPage = view === 'products' && !!id;
        if (productPage || !outlet.hidden) workspace.scrollTop = 0;
        outlet.hidden = !productPage;
        header.hidden = get('records').hidden = productPage;
        if (!id || productPage) closeDetail();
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
        routes.router.dispatch(location.hash.slice(1) || '/');
        if (productPage) return;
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
        announce(selected.id + ' · ' + status, 'Payment saved');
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
        if (!outlet.hidden) return;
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

    document.addEventListener('click', event => {
        const purchase = event.target.closest('a.purchase');
        if (purchase && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
            event.preventDefault();
            history.pushState({fromTable: true}, '', purchase.hash);
            route();
            return;
        }
    });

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
        if (get('offer-editor') || get('customer-editor')) return;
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
        if (!outlet.hidden) {
            history.pushState({table: {view: 'products', query: state.query, page: 0, sort: ''}}, '', '#/products');
            route();
        } else if (state.view === 'overview' && state.query) {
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
                offers.clearOffers();
                directory.reset();
                rememberChanges();
                render();
                outlet.querySelector('forma-product')?.draw();
                announce('Demo data restored');
                break;
            case 'export': download(rows, state.view); break;
        }
    });

    function download(rows, view) {
        const file = new Blob(['\uFEFF', csv(rows, view)], { type: 'text/csv;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = `forma-${view}-${state.days}d.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    window.addEventListener('hashchange', route);
    await Promise.all([drawer.updateComplete, get('range').updateComplete]);
    if ([7, 90].includes(history.state?.days)) {
        state.days = history.state.days;
        get('range').value = String(state.days);
    }
    route();
}
