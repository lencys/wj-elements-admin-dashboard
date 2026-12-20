const test = require('node:test');
const assert = require('node:assert/strict');
const { createData, summarize, promotionPrice } = require('../src/data.js');

const orders = createData(new Date(2024, 2, 12, 0, 5));
const empty = { revenue: 0, orders: 0, customers: 0, average: 0 };

test('sample data stays stable throughout the local day and crosses leap day and DST', () => {
    assert.deepEqual(orders, createData(new Date(2024, 2, 12, 23, 55)));
    const dates = [...new Set(orders.map(order => order.date))];
    assert.equal(dates.length, 180);
    assert.equal(dates[0], '2024-03-12');
    assert.equal(dates[12], '2024-02-29');
    assert.equal(dates.at(-1), '2023-09-15');
    assert.equal(orders[0].id, 'ORD-10428');
    for (let i = 1; i < orders.length; i++) {
        assert.ok(orders[i - 1].date >= orders[i].date);
        assert.ok(orders[i - 1].id > orders[i].id);
    }
});

test('each customer and product has a consistent identity across orders', () => {
    const people = new Map();
    const prices = new Map();
    for (const { customer, city, email, product, total, quantity } of orders) {
        assert.match(email, /@example\.com$/);
        assert.ok(Number.isInteger(total) && total > 0);
        const price = total / quantity;
        if (prices.has(product)) assert.equal(prices.get(product), price);
        if (people.has(email)) assert.deepEqual(people.get(email), { customer, city });
        prices.set(product, price);
        people.set(email, { customer, city });
    }
    assert.equal(people.size, 130);
    assert.equal(new Set([...people.values()].map(person => person.customer)).size, people.size);
    const latest = orders.slice(0, 5);
    assert.equal(new Set(latest.map(order => order.customer)).size, 5);
    assert.equal(new Set(latest.map(order => order.product)).size, 5);
    assert.deepEqual(new Set(latest.map(order => order.status)), new Set(['Paid', 'Pending', 'Refunded']));
});

for (const days of [7, 30, 90]) {
    test(`${days} days of chart points reconcile to both periods and current channels`, () => {
        const { current, previous, series, priorSeries, metrics, priorMetrics, channels } = summarize(orders, days);
        assert.deepEqual([...current, ...previous], orders.slice(0, current.length + previous.length));
        const points = [...priorSeries, ...series];
        assert.equal(points.length, 2 * days);
        for (let i = 1; i < points.length; i++) {
            assert.equal(Date.parse(points[i].date) - Date.parse(points[i - 1].date), 86_400_000);
        }
        for (const [rows, daily, stats] of [[current, series, metrics], [previous, priorSeries, priorMetrics]]) {
            assert.equal(daily.length, days);
            assert.ok(daily.every(point => point.orders > 0));
            assert.equal(rows[0].date, daily.at(-1).date);
            assert.equal(rows.at(-1).date, daily[0].date);
            assert.equal(daily.reduce((sum, point) => sum + point.orders, 0), stats.orders);
            assert.equal(daily.reduce((sum, point) => sum + point.revenue, 0), stats.revenue);
            assert.equal(new Set(rows.map(order => order.email)).size, stats.customers);
        }
        assert.equal(channels.reduce((sum, channel) => sum + channel.revenue, 0), metrics.revenue);
        assert.ok(channels.every((channel, i) => !i || channel.revenue <= channels[i - 1].revenue));
    });
}

test('revenue and rounded average use paid orders only, while customer counts include all statuses', () => {
    const order = { date: '2024-01-03', email: 'alex@example.com', channel: 'Retail', status: 'Paid', total: 115 };
    const rows = [
        order,
        { ...order, total: 110 },
        { ...order, email: 'kim@example.com', status: 'Pending' },
        { ...order, date: '2024-01-01', status: 'Refunded' },
        { ...order, date: '2023-12-29' },
    ];
    const { metrics, priorMetrics, series, previous, channels } = summarize(rows, 2);
    assert.deepEqual(metrics, { revenue: 225, orders: 3, customers: 2, average: 113 });
    assert.deepEqual(priorMetrics, { ...empty, orders: 1, customers: 1 });
    assert.deepEqual(series[0], { date: '2024-01-02', ...empty });
    assert.deepEqual(previous, [rows[3]]);
    assert.deepEqual(channels[0], { name: 'Retail', revenue: 225 });
});

test('a dataset with no dates returns empty periods without inventing a date', () => {
    const result = summarize([], 7);
    assert.deepEqual(result.metrics, empty);
    assert.deepEqual(result.priorMetrics, empty);
    assert.deepEqual(result.series, []);
    assert.deepEqual(result.priorSeries, []);
    assert.throws(() => summarize(orders, 0), RangeError);
});

test('a promotion changes the preview while the original order adds its full value to revenue', () => {
    const data = createData(new Date(2026, 11, 20));
    const order = data.find(row => row.id === 'ORD-10427');
    assert.equal(order.product, 'Cove lounge chair');
    assert.equal(order.status, 'Pending');
    const before = summarize(data, 30).metrics.revenue;
    assert.equal(promotionPrice(order.total, 20), 21520);
    assert.equal(promotionPrice(1001, 15), 851);
    order.status = 'Paid';
    assert.equal(summarize(data, 30).metrics.revenue - before, 26900);
});
