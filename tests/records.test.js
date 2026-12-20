const test = require('node:test');
const assert = require('node:assert/strict');
const { csv, records } = require('../src/records.js');

const lamp = {
    id: 'ORD-44', date: '2026-03-16', customer: 'Eva Rossi', email: 'eva@example.com', city: 'Denver',
    product: 'Arc lamp', category: 'Lighting', quantity: 2, total: 7890, status: 'Paid', channel: 'Online store',
};
const table = { ...lamp, id: 'ORD-43', product: 'Side table', category: 'Furniture', quantity: 1, total: 12900 };
const orders = [
    { ...lamp, customer: 'Alex Byrne', email: 'alex@example.com', city: 'Chicago' },
    { ...table, status: 'Pending' },
    { ...table, id: 'ORD-42', date: '2026-03-15' },
    { ...lamp, id: 'ORD-41', date: '2026-03-14', status: 'Refunded' },
];

test('orders and overview match trimmed case-insensitive fields and preserve the original rows', () => {
    for (const term of [' ORD-44 ', 'AlEx@', 'Lamp', 'byrne', 'Chicago', 'Store', 'Lighting']) {
        assert.equal(records(orders, 'orders', term)[0], orders[0]);
    }
    assert.deepEqual(records(orders, 'overview', 'deNver', 'Paid'), [orders[2]]);
    assert.deepEqual(records(orders, 'orders', '  ', 'Paid'), [orders[0], orders[2]]);
    assert.deepEqual(records(orders, 'orders', 'nonexistent'), []);
});

test('customers count all orders, including the most recent pending order, and rank by paid revenue', () => {
    const customers = records(orders, 'customers', '', 'Refunded');
    assert.deepEqual(customers[0], {
        customer: 'Eva Rossi', email: 'eva@example.com', city: 'Denver', count: 3, revenue: 12900, date: '2026-03-16',
    });
    for (const term of ['rossi', ' EVA@ ', 'Denver']) {
        assert.deepEqual(records(orders, 'customers', term), [customers[0]]);
    }
    assert.deepEqual(records(orders, 'customers', 'Lighting'), []);
});

test('products count paid units, derive unit price and ignore order status filters', () => {
    const products = records(orders, 'products', '', 'Pending');
    assert.deepEqual(products, [
        { product: 'Side table', category: 'Furniture', price: 12900, count: 1, revenue: 12900 },
        { product: 'Arc lamp', category: 'Lighting', price: 3945, count: 2, revenue: 7890 },
    ]);
    assert.deepEqual(records(orders, 'products', ' LIGHTING '), [products[1]]);
    assert.deepEqual(records(orders, 'products', 'lamp'), [products[1]]);
    assert.equal(records([orders[1]], 'products')[0].count, 0);
});

test('CSV escapes commas, quotes and newlines, uses decimal USD and retains empty view headers', () => {
    assert.equal(csv([], 'overview'), csv([], 'orders'));
    const row = { ...lamp, product: 'Arc, "large"\nlamp' };
    assert.equal(csv([row], 'orders').split('\r\n')[1],
        'ORD-44,2026-03-16,Eva Rossi,eva@example.com,Denver,"Arc, ""large""\nlamp",Lighting,2,78.90,Paid,Online store');
    assert.equal(csv(records([row], 'customers'), 'customers').split('\r\n')[1],
        'Eva Rossi,eva@example.com,Denver,1,78.90,2026-03-16');
    assert.equal(csv(records([lamp], 'products'), 'products'),
        'Product,Category,Unit price (USD),Units sold,Revenue (USD)\r\nArc lamp,Lighting,39.45,2,78.90');
});
