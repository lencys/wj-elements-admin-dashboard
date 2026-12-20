/** Display USD from integer cents. Use whole dollars in the compact summaries. */
export function money(cents, digits = 2) {
    return (cents / 100).toLocaleString('en-US', {
        style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits,
    });
}

export function date(iso, year = false) {
    return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: year ? 'numeric' : undefined,
    });
}

export function slug(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/** Escape text before placing it in a quoted attribute or text node. */
export function escapeText(text) {
    return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function icon(name, slot = 'start') {
    return `<wje-icon name="${name}" slot="${slot}" aria-hidden="true"></wje-icon>`;
}
