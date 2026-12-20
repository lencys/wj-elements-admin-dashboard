const orderFields = ['id', 'email', 'product', 'customer', 'city', 'channel', 'category'];
const customerFields = ['customer', 'email', 'city'];
const productFields = ['product', 'category'];

/** Aggregate the whole period before searching so a match never changes a group's totals. */
function records(orders, view, query = '', status = 'All') {
    const term = query.trim().toLowerCase();
    const matches = (row, fields) => !term || fields.some(key => row[key].toLowerCase().includes(term));
    const products = view === 'products';
    if (!products && view !== 'customers') {
        return orders.filter(row => (status === 'All' || row.status === status) && matches(row, orderFields));
    }

    const groups = new Map();
    for (const { customerId, customer, email, city, date, product, category, quantity, total, status } of orders) {
        const key = products ? product : customerId || email;
        if (!groups.has(key)) {
            groups.set(key, products
                ? { product, category, price: total / quantity, count: 0, revenue: 0 }
                : { customer, email, city, count: 0, revenue: 0, date });
        }
        const row = groups.get(key);
        if (!products) {
            if (customerId) row.customerId = customerId;
            row.count++;
            if (date > row.date) row.date = date;
        }
        if (status === 'Paid') {
            row.revenue += total;
            if (products) row.count += quantity;
        }
    }

    return [...groups.values()]
        .filter(row => matches(row, products ? productFields : customerFields))
        .sort((a, b) => b.revenue - a.revenue);
}

const orderColumns = {
    id: 'Order ID', date: 'Date', customer: 'Customer', email: 'Email', city: 'City',
    product: 'Product', category: 'Category', quantity: 'Quantity', total: 'Total (USD)',
    status: 'Status', channel: 'Channel',
};
const customerColumns = {
    customer: 'Customer', email: 'Email', city: 'City', count: 'Orders', revenue: 'Revenue (USD)', date: 'Last order',
};
const productColumns = {
    product: 'Product', category: 'Category', price: 'Unit price (USD)', count: 'Units sold', revenue: 'Revenue (USD)',
};

function csvCell(key, value) {
    if (['total', 'price', 'revenue'].includes(key)) return (value / 100).toFixed(2);
    // Customer fields are editable. Keep formula-like values as text in spreadsheets.
    const text = /^\s*[=+@-]/.test(value) ? "'" + value : String(value);
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

/** Export the supplied rows in their on-screen order, including a header even for an empty view. */
function csv(rows, view) {
    const columns = view === 'products' ? productColumns : view === 'customers' ? customerColumns : orderColumns;
    const keys = Object.keys(columns);
    const lines = rows.map(row => keys.map(key => csvCell(key, row[key])).join(','));
    return [Object.values(columns).join(','), ...lines].join('\r\n');
}

// The optional Node tests exercise the same functions as the browser.
if (typeof module !== "undefined") module.exports = { csv, records };
