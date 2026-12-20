// Product copy stays separate from sales data and follows the same slug as the artwork.
const descriptions = {
    'arc-floor-lamp': 'A slender curved stem brings light over a reading chair while the base stays tucked beside it. Turn the shade to aim the light at your book.',
    'cove-lounge-chair': 'Rounded arms wrap around a deep seat in warm terracotta. Pair it with the Arc floor lamp to turn a quiet corner into a reading nook.',
    'halo-vase': 'A ring of sea-green ceramic frames an open centre. Try a single stem in the narrow neck or leave the vase empty on a sunny windowsill.',
    'oak-side-table': 'A round oak top sits on a fluted base. The small footprint leaves room beside a sofa for a cup of coffee and the book you’re reading.',
    'linen-pendant': 'A folded linen shade softens the light above a table. Hang one over a small dining area or use a pair along a kitchen island.',
    'ridge-shelf': 'Open shelves give books and everyday pieces a home without hiding the wall behind them. Keep larger baskets on the bottom shelf.',
    'loop-stool': 'A round seat rests on a continuous loop of dark metal. Slide it under a desk between visits or pull it up for an extra guest.',
    'pebble-mirror': 'A slim frame follows the outline of a river stone. Hang it above a narrow console to reflect natural light into the hallway.',
    'forma-desk': 'A simple writing desk with a generous work surface and slim legs. Leave one end clear for a notebook or a small task lamp.',
    'dune-cushion': 'Soft bands of sand and amber run across a textured cover. Mix it with plain linen or use it to pick up the tones of a terracotta chair.',
};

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
                        <small>${sku}</small>
                        <wje-tooltip content="Copy SKU">
                            <wje-copy-button value="${sku}" label="Copy SKU"></wje-copy-button>
                        </wje-tooltip>
                    </div>
                    <h1 tabindex="-1">${escapeText(name)}</h1>
                    ${descriptions[id] ? `<p>${escapeText(descriptions[id])}</p>` : ''}
                    <div class="product-price">
                        <strong>${money(price)}</strong>
                        ${offer?.active ? `<s>${money(product.price)}</s>` : ''}
                        ${offer ? `<wje-badge color="primary" style="${offers.badgeStyle(offer.color)}">${offer.active ? offer.discount + '% off' : 'Paused'}</wje-badge>` : ''}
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
