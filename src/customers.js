// A customer's original ID stays the same when their name or email changes.
function createDirectory(orders, storage) {
    const key = 'forma.customers';
    const originals = new Map();
    const edits = new Map();
    const notes = [
        'Call before delivery. The building entrance is on the side street.',
        'Leave smaller packages at the front desk. Ask for the concierge.',
        'Use the courtyard entrance for furniture deliveries.',
        'Weekday deliveries work best. Please avoid the lunch hour.',
        'Send a tracking link when the order leaves the warehouse.',
    ];
    for (const { customerId, customer, email, city } of orders) {
        if (originals.has(customerId)) continue;
        const i = originals.size;
        const [first, ...rest] = customer.split(' ');
        originals.set(customerId, {
            first, last: rest.join(' '), email, city,
            phone: '+1 ' + (i < 100 ? '202' : '312') + ' 555 01' + String(i % 100).padStart(2, '0'),
            kind: ['Retail', 'Retail', 'Trade', 'Retail', 'Wholesale'][i % 5],
            contact: ['Email', 'Phone', 'Text'][i % 3],
            newsletter: i % 3 !== 2, wrap: i % 4 === 1, notes: notes[i % notes.length],
        });
    }

    function get(id) {
        return edits.get(id) || originals.get(id);
    }

    function validate(id, profile) {
        if (!profile.first.trim() || !profile.last.trim() || !profile.city.trim()) return 'Enter a first name, last name and city.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) return 'Enter a valid email address.';
        for (const other of originals.keys()) {
            if (other !== id && get(other).email.toLowerCase() === profile.email.toLowerCase()) {
                return 'Another customer already uses this email address.';
            }
        }
        if (!['Retail', 'Trade', 'Wholesale'].includes(profile.kind)) return 'Select a customer type.';
        if (!['Email', 'Phone', 'Text'].includes(profile.contact)) return 'Choose a contact method.';
        if (!profile.phone && profile.contact !== 'Email') return 'Add a phone number or choose Email.';
        if (profile.phone && (!/^\+?[\d ()-]+$/.test(profile.phone) || !/^\d{7,15}$/.test(profile.phone.replace(/\D/g, '')))) {
            return 'Enter a phone number with 7 to 15 digits.';
        }
    }

    function syncOrders() {
        for (const order of orders) {
            const profile = get(order.customerId);
            order.customer = profile.first + ' ' + profile.last;
            order.email = profile.email;
            order.city = profile.city;
        }
    }

    try {
        const stored = new Map(JSON.parse(storage?.getItem(key) || '[]'));
        for (const [id, profile] of stored) {
            const base = originals.get(id);
            if (base && Object.keys(base).every(k => typeof base[k] === typeof profile?.[k])) {
                edits.set(id, profile);
            }
        }
        // Validate the final addresses together. A customer may have taken another's old email.
        // Restoring an invalid profile to its original address can reveal a further conflict.
        let changed;
        do {
            changed = false;
            for (const [id, profile] of edits) {
                if (validate(id, profile)) {
                    edits.delete(id);
                    changed = true;
                }
            }
        } while (changed);
    } catch { /* The demo can run without browser storage. */ }
    if (edits.size) syncOrders();

    function save(id, profile) {
        if (!originals.has(id)) return 'Customer not found.';
        const error = validate(id, profile);
        if (error) return error;
        edits.set(id, profile);
        syncOrders();
        try { storage?.setItem(key, JSON.stringify([...edits])); } catch { /* Keep edits in memory. */ }
    }

    function reset() {
        edits.clear();
        syncOrders();
        try { storage?.removeItem(key); } catch { /* Storage is optional. */ }
    }

    return { get, save, reset, hasChanges: () => edits.size > 0 };
}

if (typeof module !== 'undefined') module.exports = { createDirectory };
