const test = require('node:test');
const assert = require('node:assert/strict');
const { createDirectory } = require('../src/customers.js');
const { createData, summarize } = require('../src/data.js');
const { csv, records } = require('../src/records.js');

const sample = () => createData(new Date(2026, 11, 20));

function memoryStorage() {
    const data = new Map();
    return {
        getItem: key => data.get(key) ?? null,
        setItem: (key, value) => data.set(key, String(value)),
        removeItem: key => data.delete(key),
    };
}

test('renaming a customer updates every linked order without changing IDs, totals or other customers', () => {
    const orders = sample();
    const directory = createDirectory(orders);
    const before = summarize(orders, 30).metrics;
    const { customerId, email } = orders[0];
    const previous = records(orders, 'customers', email)[0];
    assert.ok(customerId && previous.count > 1);
    const fields = { first: 'Ada', last: 'De Vries', email: 'ada@example.com', city: 'Portland' };
    const changed = { customer: 'Ada De Vries', email: fields.email, city: fields.city };
    const expected = orders.map(row => row.customerId === customerId ? { ...row, ...changed } : { ...row });

    assert.equal(directory.save(customerId, { ...directory.get(customerId), ...fields }), undefined);
    assert.deepEqual(orders, expected);
    assert.deepEqual(records(orders, 'orders', email), []);
    assert.deepEqual(records(orders, 'customers', 'de vries'), [{ ...previous, ...changed, customerId }]);
    assert.deepEqual(summarize(orders, 30).metrics, before);
});

test('a fresh directory restores all edited fields and reset clears exactly the customer edits', () => {
    const storage = memoryStorage();
    storage.setItem('forma.orders', 'other data');
    const orders = sample();
    const id = orders[0].customerId;
    const initial = createDirectory(orders, storage);
    const original = { ...initial.get(id) };
    const edited = {
        ...original, first: 'Eli', email: 'eli@example.com', city: 'Albany', phone: '+421 905 123 456',
        kind: 'Wholesale', contact: 'Text', newsletter: false, wrap: true, notes: 'Ring twice.',
    };
    assert.equal(initial.hasChanges(), false);
    assert.equal(initial.save(id, edited), undefined);
    const fresh = sample();
    const restored = createDirectory(fresh, storage);
    assert.equal(restored.hasChanges(), true);
    assert.deepEqual(restored.get(id), edited);
    assert.deepEqual(fresh, orders);
    restored.reset();
    assert.deepEqual(restored.get(id), original);
    assert.deepEqual(fresh, sample());
    assert.equal(createDirectory(sample(), storage).hasChanges(), false);
    assert.equal(storage.getItem('forma.orders'), 'other data');
});

test('email addresses exchanged via a temporary address survive reload', () => {
    const storage = memoryStorage();
    const orders = sample();
    const directory = createDirectory(orders, storage);
    const [{ customerId: a }, { customerId: b }] = orders;
    const first = directory.get(a);
    const second = directory.get(b);
    assert.equal(directory.save(a, { ...first, email: 'temp@example.com' }), undefined);
    assert.equal(directory.save(b, { ...second, email: first.email }), undefined);
    assert.equal(directory.save(a, { ...first, email: second.email }), undefined);
    const reloaded = createDirectory(sample(), storage);
    assert.equal(reloaded.get(a).email, second.email);
    assert.equal(reloaded.get(b).email, first.email);
});

test('invalid saved profiles cannot leave a duplicate email after restoring the original address', () => {
    const orders = sample();
    const [{ customerId: a }, { customerId: b }, { customerId: c }] = orders;
    const initial = createDirectory(orders);
    const storage = memoryStorage();
    storage.setItem('forma.customers', JSON.stringify([
        [a, { ...initial.get(a), email: initial.get(b).email }],
        [b, { ...initial.get(b), email: 'bad' }],
        [c, { ...initial.get(c), city: 'Paris' }],
    ]));
    const restored = createDirectory(orders, storage);
    assert.deepEqual(restored.get(a), initial.get(a));
    assert.deepEqual(restored.get(b), initial.get(b));
    assert.equal(restored.get(c).city, 'Paris');
});

test('invalid edits leave the directory and orders untouched, including case-insensitive email conflicts', () => {
    const orders = sample();
    const id = orders[0].customerId;
    const directory = createDirectory(orders);
    const original = { ...directory.get(id) };
    for (const invalid of [
        { first: '   ' }, { last: '' }, { city: '' }, { email: 'invalid@' }, { email: orders[1].email.toUpperCase() },
        { kind: 'Unknown' }, { contact: 'Chat' }, { contact: 'Text', phone: '' }, { contact: 'Phone', phone: '' },
        { phone: '123456' }, { phone: '1234567890123456' }, { phone: 'call 1234567' },
    ]) {
        assert.ok(directory.save(id, { ...original, ...invalid }), JSON.stringify(invalid));
    }
    assert.ok(directory.save('missing-id', { ...original, email: 'unknown@example.com' }));
    assert.equal(directory.hasChanges(), false);
    assert.deepEqual(directory.get(id), original);
    assert.deepEqual(orders, sample());
    for (const phone of ['', '123-4567', '+123456789012345']) {
        assert.equal(directory.save(id, { ...original, contact: 'Email', phone }), undefined);
    }
});

test('unavailable browser storage still allows editing and resetting in memory', () => {
    const blocked = () => { throw new Error('Storage disabled'); };
    const orders = sample();
    const directory = createDirectory(orders, { getItem: blocked, setItem: blocked, removeItem: blocked });
    const id = orders[0].customerId;
    assert.equal(directory.save(id, { ...directory.get(id), first: 'Ren' }), undefined);
    assert.equal(directory.hasChanges(), true);
    assert.match(orders[0].customer, /^Ren /);
    directory.reset();
    assert.equal(directory.hasChanges(), false);
    assert.deepEqual(orders, sample());
});

test('CSV treats formula-like customer fields as text in both exports', () => {
    const orders = sample();
    const directory = createDirectory(orders);
    const id = orders[0].customerId;
    const profile = { ...directory.get(id), first: '=1+2', last: 'Lee', email: '+lee@example.com', city: '@Town' };
    assert.equal(directory.save(id, profile), undefined);
    for (const view of ['customers', 'orders']) {
        const row = records(orders, view, profile.email)[0];
        const line = csv([row], view).split('\r\n')[1];
        assert.ok(line.includes("'=1+2 Lee,'+lee@example.com,'@Town,"));
    }
    assert.equal(orders[0].city, '@Town');
});
