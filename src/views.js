import { date, escapeText as esc, icon, money, slug } from './format.js';

const statuses = ['Paid', 'Pending', 'Refunded'];
const colors = { Paid: 'success', Pending: 'warning', Refunded: 'danger' };
const fields = {
    orders: ['id', 'customer', 'product', 'date', 'status', 'total'],
    customers: ['customer', 'email', 'city', 'date', 'count', 'revenue'],
    products: ['product', 'category', 'price', 'count', 'revenue'],
};
const labels = {
    id: 'Order ID', product: 'Product', customer: 'Customer', status: 'Status', total: 'Amount',
    email: 'Email', city: 'City', revenue: 'Revenue', category: 'Category', price: 'Unit price',
};

export function rowId(row) {
    return row.id || slug(row.email || row.product);
}

function picture(product) {
    return `<img src="./products/${slug(product)}.svg" width="36" height="36" alt="">`;
}

function badge(status) {
    return `<wje-badge color="${colors[status]}">${status}</wje-badge>`;
}

function person(name) {
    return `<wje-avatar initials label="${esc(name)}" aria-hidden="true"></wje-avatar>`;
}

function cell(field, row) {
    const value = row[field];
    switch (field) {
        case 'total':
        case 'revenue':
        case 'price': return money(value);
        case 'date': return date(value, true);
        case 'customer': return `<div class="identity">${person(value)}${esc(value)}</div>`;
        case 'product': return `<div class="identity">${picture(value)}${esc(value)}</div>`;
        case 'status': return badge(value);
        default: return esc(value);
    }
}

export function statusSelect(status, id, all = false) {
    const choices = all ? ['All', ...statuses] : statuses;
    return `<wje-select id="${id}" aria-label="${all ? 'Filter by status' : 'Payment status'}"
        variant="standard" value="${status}" ${all ? 'portaled' : ''}>
        <template><wje-icon slot="check" name="check"></wje-icon></template>
        ${choices.map(s => `<wje-option value="${s}">${s === 'All' ? 'All statuses' : s}</wje-option>`).join('')}
    </wje-select>`;
}

/** One table pattern for the overview, order history and both directories. */
export function renderTable(host, rows, { view, status, page, size, sort, ascending }) {
    const overview = view === 'overview';
    const keys = fields[view] || fields.orders;
    const columns = { ...labels, date: view === 'customers' ? 'Last order' : 'Date',
        count: view === 'products' ? 'Units sold' : 'Orders' };
    const visible = rows.slice(page * size, (page + 1) * size);
    const heading = overview ? 'Recent orders' : view === 'orders' ? 'Order history' : view === 'customers' ? 'Customer directory' : 'Product sales';
    const toolbar = overview ? `<wje-button fill="link" color="primary" href="#/orders">View all ${icon('arrow-right', 'end')}</wje-button>`
        : view === 'orders' ? statusSelect(status, 'filter', true) : '';
    host.innerHTML = `<wje-card>
        <div class="table-head"><h2>${heading}${overview ? '' : ` <small>${rows.length}</small>`}</h2>${toolbar}</div>
        ${rows.length ? `<div class="scroll"><table aria-label="${heading}"><thead><tr>
            ${keys.map(key => `<th scope="col" data-col="${key}" ${key === sort ? `aria-sort="${ascending ? 'ascending' : 'descending'}"` : ''}>
                ${overview ? columns[key] : `<button type="button" data-sort="${key}">${columns[key]}
                    ${icon(key !== sort ? 'arrows-sort' : ascending ? 'arrow-up' : 'arrow-down')}</button>`}
            </th>`).join('')}
        </tr></thead><tbody>
            ${visible.map(row => `<tr tabindex="0" data-id="${rowId(row)}" aria-haspopup="dialog">
                ${keys.map(key => `<td data-col="${key}">${cell(key, row)}</td>`).join('')}
            </tr>`).join('')}
        </tbody></table></div>` :
        `<div class="empty">${icon('search')}<h3>No matching ${view}</h3>
            <p>Try a different search or a longer reporting period.</p><wje-button id="clear">Clear filters</wje-button></div>`}
        ${rows.length > size && !overview ? `<div class="pager">
            <span>${page * size + 1}–${page * size + visible.length} of ${rows.length}</span>
            <wje-pagination total-items="${rows.length}" page="${page}" page-size="${size}" max-pages="3"></wje-pagination>
        </div>` : ''}
    </wje-card>`;
}

function facts(items) {
    return `<dl>${Object.entries(items).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

/** Details use the same order records as the totals and CSV export. */
export function renderDetail(host, row, orders) {
    const image = row.id || !row.email ? picture(row.product) : person(row.customer);
    const title = row.id || row.customer || row.product;
    const type = row.id ? 'Order' : row.email ? 'Customer' : 'Product';
    const related = orders.filter(o => row.email ? o.email === row.email : o.product === row.product);
    host.innerHTML = `<h2 id="detail-title">${type} details</h2>
        <div class="subject">${image}<div><h3>${esc(title)}</h3>
            <p>${row.id ? date(row.date, true) : esc(row.email || row.category)}</p></div>
            ${row.id ? badge(row.status) : ''}</div>
        ${row.id ? `
            <h4>Purchase</h4>
            ${facts({ Product: row.product, Quantity: row.quantity, 'Unit price': money(row.total / row.quantity),
                Channel: row.channel, Total: money(row.total) })}
            <h4>Customer</h4>
            ${facts({ Name: row.customer, Email: row.email, City: row.city })}
            <h4>Payment status</h4>
            ${statusSelect(row.status, 'payment')}
            <p>Changes affect demo data in this browser only.</p>
            <div class="actions"><wje-button id="cancel">Cancel</wje-button>
                <wje-button color="primary" id="save">Save changes</wje-button></div>`
            : `<h4>Selected period</h4>
            ${facts(row.email ? { City: row.city, Orders: row.count, Revenue: money(row.revenue) }
                : { 'Unit price': money(row.price), 'Units sold': row.count, Revenue: money(row.revenue) })}
            <h4>Orders (${related.length})</h4>
            ${related.map(order => `<a class="purchase" href="#/orders/${order.id}">
                <span>${order.id}<small>${date(order.date, true)}</small></span>${badge(order.status)}
                <b>${money(order.total)}</b>${icon('chevron-right')}</a>`).join('')}`}`;
    host.scrollTop = 0;
}
