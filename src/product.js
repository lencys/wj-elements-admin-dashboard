// The route owns the page. A promotion changes its preview, never historical order totals.
function renderProduct(host, product, orders, days, { saved, showOrders, download }) {
    const name = product.product;
    const id = rowId(product);
    const sku = 'FM-' + id.split('-').map(word => word.slice(0, 3)).join('-').toUpperCase();
    const paid = orders.filter(order => order.status === 'Paid').length;
    const percent = Math.round(paid / orders.length * 100);
    const offer = offers.getOffer(product);
    const price = offer?.active ? promotionPrice(product.price, offer.discount) : product.price;
    const image = offer?.active && offer.image || './products/' + id + '.svg';
    const questions = [
        ['What does a promotion change?', 'An active promotion updates the preview price here. Past purchases and revenue stay at their original amounts. Pause the promotion to show the regular price again.'],
        ['How are sales calculated?', 'Units and revenue include paid orders from the last ' + days + ' days. The payment bar shows the share of all orders for this product that are paid.'],
        ['Where do my photos go?', 'Your browser creates a small preview for this tab. The demo sends no photos to a server. Use Reset demo to remove all promotions and order edits.'],
    ];
    const photo = `<wje-img src="${escapeText(image)}" alt="${escapeText(name)}" no-lazy></wje-img>`;
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const split = host.clientWidth >= 670;
    const layout = split ? 'wje-split-view' : 'div';
    host.innerHTML = `
        <div class="page-head">
            <wje-breadcrumbs breakpoint="550" breakpoint-collapse="menu" collapsed-variant="back">
                <wje-breadcrumb href="#/overview">Overview</wje-breadcrumb>
                <wje-breadcrumb href="#/products">Products</wje-breadcrumb>
                <wje-breadcrumb>${escapeText(name)}</wje-breadcrumb>
            </wje-breadcrumbs>
            <wje-dropdown placement="bottom-end" offset="6" portaled>
                <wje-button slot="trigger" caret>Actions</wje-button>
                <wje-menu variant="context">
                    <wje-menu-item data-action="orders" tabindex="0">${icon('shopping-bag')}<wje-label>View all orders</wje-label></wje-menu-item>
                    <wje-menu-item data-action="csv" tabindex="0">${icon('download')}<wje-label>Export orders</wje-label></wje-menu-item>
                </wje-menu>
            </wje-dropdown>
        </div>
        <wje-card>
            <${layout} class="product-intro" ${split ? 'initial="' + Math.min(414, Math.round(host.clientWidth * 0.39)) + '"' : ''}>
                <div slot="start" class="product-photo">
                    ${motion ? `<wje-animation name="fadeIn" duration="180" iterations="1">${photo}</wje-animation>` : photo}
                </div>
                <div slot="end" class="product-info">
                    <div class="product-ref">
                        <wje-badge>${escapeText(product.category)}</wje-badge>
                        <small>${sku}</small><wje-copy-button value="${sku}" label="Copy SKU" tooltip></wje-copy-button>
                    </div>
                    <h1 tabindex="-1">${escapeText(name)}</h1>
                    <div class="product-price">
                        <strong>${money(price)}</strong>
                        ${offer?.active ? `<s>${money(product.price)}</s>` : ''}
                        ${offer ? `<wje-badge color="primary" style="--wje-color-primary-2:${offer.color};--wje-color-primary-9:white">${offer.active ? offer.discount + '% off' : 'Paused'}</wje-badge>` : ''}
                    </div>
                    <wje-button id="promotion" color="primary">${icon('tag')}${offer ? 'Edit' : 'Create'} promotion</wje-button>
                    <div class="sales">
                        <div><small>Units sold</small><strong>${product.count}</strong></div>
                        <div><small>Revenue</small><strong>${money(product.revenue, 0)}</strong></div>
                        <div><small>Paid orders · ${percent}%</small>
                            <wje-progress-bar color="primary" progress="${percent}" aria-label="Paid orders"></wje-progress-bar>
                        </div>
                    </div>
                </div>
            </${layout}>
        </wje-card>
        <div class="product-more">
            <wje-card><div class="product-section">
                <div class="chart-head"><h2>Recent orders</h2><small>Last ${days} days</small></div>
                ${orders.slice(0, 4).map(order => `<a class="purchase" href="#/orders/${order.id}">
                    <span>${order.id}<small>${escapeText(order.customer)}</small></span>${badge(order.status)}
                    <b>${money(order.total)}</b>${icon('chevron-right')}</a>`).join('')}
            </div></wje-card>
            <wje-card><div class="product-section">
                <h2>Frequently asked questions</h2>
                <wje-accordion>
                    ${questions.map(([question, answer]) => `<wje-accordion-item>
                        <span slot="headline">${question}</span><p slot="content">${answer}</p>
                    </wje-accordion-item>`).join('')}
                </wje-accordion>
            </div></wje-card>
        </div>`;
    host.querySelector('#promotion').addEventListener('wje-button:click', () => offers.openOffer(product, saved));
    host.querySelector('[data-action=orders]').addEventListener('click', showOrders);
    host.querySelector('[data-action=csv]').addEventListener('click', () => download(orders, 'orders'));
}
