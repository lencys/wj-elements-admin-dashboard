// Fictional storefront fixtures. All amounts are USD cents.
const products = [
    ['Arc floor lamp', 'Lighting', 18900],
    ['Cove lounge chair', 'Furniture', 26900],
    ['Halo vase', 'Decor', 6900],
    ['Oak side table', 'Furniture', 14900],
    ['Linen pendant', 'Lighting', 11900],
    ['Ridge shelf', 'Furniture', 19900],
    ['Loop stool', 'Furniture', 12900],
    ['Pebble mirror', 'Decor', 15900],
    ['Forma desk', 'Furniture', 24900],
    ['Dune cushion', 'Textiles', 5900],
];

const customers = [
    ['Olivia Martin', 'Portland'], ['Joshua Rivera', 'Denver'], ['Sophie Miller', 'Oakland'],
    ['Julian Brooks', 'Seattle'], ['Isabel Taylor', 'Boston'], ['Ethan Vincent', 'New York'],
    ['Amelia Powell', 'Chicago'], ['Marcus Lawson', 'Austin'], ['Elena Bennett', 'San Diego'],
    ['Oliver Cooper', 'Milwaukee'], ['Vivian Hughes', 'Baltimore'], ['Adrian Flores', 'Phoenix'],
    ['Harper Monroe', 'Philadelphia'], ['Victor Cortez', 'Charlotte'], ['Jasmine Ellis', 'Atlanta'],
    ['Leonardo Park', 'Dallas'], ['Matilde Costa', 'Miami'], ['Callum Turner', 'Nashville'],
    ['Natalie Stone', 'New Orleans'], ['Samuel Morgan', 'San Francisco'], ['Sophia Carter', 'Washington'],
    ['Nolan Freeman', 'Los Angeles'], ['Claudia Jensen', 'Salt Lake City'], ['Simon Emerson', 'Tucson'],
    ['Avery Sanders', 'Boulder'], ['Dylan Roberts', 'Minneapolis'], ['Louise Foster', 'Houston'],
    ['Hector Torres', 'Richmond'], ['Amara Collins', 'Providence'], ['Jordan Murphy', 'Raleigh'],
    ['Nadia Daniels', 'Madison'], ['Henry Gardner', 'Savannah'], ['Marina Nelson', 'Louisville'],
    ['Owen Anderson', 'Fresno'], ['Clara Stevens', 'Sacramento'], ['Jacob Walters', 'Fort Worth'],
    ['Zoe Henderson', 'Columbus'], ['Noah Marshall', 'Cleveland'], ['Simone Vargas', 'Kansas City'],
    ['Felix McBride', 'Orlando'], ['Maya Harrison', 'Saint Paul'], ['Jasper Knight', 'Wichita'],
    ['Morgan Bailey', 'Omaha'], ['Malcolm Davis', 'Pittsburgh'], ['Laura Edwards', 'Honolulu'],
    ['Hudson Nguyen', 'Cincinnati'], ['Esther Harris', 'Boise'], ['Amir Mitchell', 'Albuquerque'],
    ['Lauren Parker', 'Tampa'], ['Oscar Ramirez', 'San Antonio'], ['Aisha Coleman', 'Memphis'],
    ['Isaac Harding', 'Anchorage'], ['Serena Fields', 'St. Louis'], ['Parker Dawson', 'Long Beach'],
    ['Alice Shannon', 'Tulsa'], ['Logan Bennett', 'Birmingham'], ['Freya Wallace', 'Buffalo'],
    ['Colin Maxwell', 'Indianapolis'], ['Elise Russell', 'Newark'], ['Ahmed Hussein', 'Toledo'],
    ['Hannah Fisher', 'San Jose'], ['Hugo Martinez', 'Detroit'], ['Nora Thompson', 'Knoxville'],
    ['Theo Peterson', 'Jacksonville'], ['Sarah Hopkins', 'Huntsville'], ['Mason Elliott', 'Arlington'],
    ['Meera Shankar', 'Santa Fe'], ['Caleb Wheeler', 'Lexington'], ['Sienna Willis', 'Baton Rouge'],
    ['Martin Hudson', 'Grand Rapids'], ['Cora Reynolds', 'Reno'], ['Louis Spencer', 'Bakersfield'],
    ['Chloe Griffin', 'Charleston'], ['Chris Lambert', 'Des Moines'], ['Julia Vincent', 'Tallahassee'],
    ['James Pearson', 'Anaheim'], ['Layla Griffin', 'Augusta'], ['Erik Hamilton', 'Plano'],
    ['Ruby Robinson', 'Lincoln'], ['Miles Collins', 'Durham'], ['Miriam Ortega', 'Aurora'],
    ['Jamie Wallace', 'Chandler'], ['Wendy Johnson', 'Las Vegas'], ['David Webster', 'Montgomery'],
    ['Belinda Romero', 'Burlington'], ['Riley Cameron', 'New Haven'], ['Grace Jenkins', 'Jersey City'],
    ['Alex Reynolds', 'Spokane'], ['Zahra Ibrahim', 'Tacoma'], ['Peter Douglas', 'Little Rock'],
    ['Bella Simmons', 'Pasadena'], ['Austin Palmer', 'Oklahoma City'], ['Diana Carlson', 'Longmont'],
    ['Lucas Hammond', 'Colorado Springs'], ['Anna Campbell', 'Corpus Christi'], ['Ruben Castillo', 'Santa Cruz'],
    ['Renee Parsons', 'Springfield'], ['Blake Daniels', 'Albany'], ['Rosa Santiago', 'Wilmington'],
    ['Omar Harrison', 'Ann Arbor'], ['Emily Delgado', 'Cambridge'], ['Wyatt Madison', 'Irvine'],
    ['Lena Davidson', 'Syracuse'], ['Isaiah Norman', 'Cedar Rapids'], ['Ella Phillips', 'Hoboken'],
    ['Jason Elliott', 'Chattanooga'], ['Pilar Alvarez', 'Newport'], ['Rory Sullivan', 'Asheville'],
    ['Tessa Hawkins', 'Berkeley'], ['Ian Wilkinson', 'Flagstaff'], ['Amina Douglas', 'Fargo'],
    ['Vincent Kumar', 'Fort Collins'], ['Sofia Sanchez', 'Santa Barbara'], ['Derek Thomson', 'Manchester'],
    ['Lydia Chapman', 'El Paso'], ['Aaron Hoffman', 'Greenville'], ['Kerry Stevens', 'Scottsdale'],
    ['Tyler Garrett', 'Dover'], ['Astrid Wagner', 'Las Cruces'], ['Levi Stephens', 'Eugene'],
    ['Helen Crawford', 'Greensboro'], ['Jonas Garrett', 'Jackson'], ['Flora Vasquez', 'Naples'],
    ['Hassan Farouk', 'Bend'], ['Naomi Russell', 'Palo Alto'], ['Benji Rosales', 'Glendale'],
    ['Greta Nielsen', 'Fort Wayne'], ['Gavin Elliott', 'Akron'], ['Leila Schmidt', 'Dayton'],
    ['Finn Fletcher', 'Burbank'],
];

const channelNames = ['Online store', 'Marketplace', 'Retail', 'Social'];
const dayMs = 86_400_000;
const isoDay = timestamp => new Date(timestamp).toISOString().slice(0, 10);

/** Reproduce the same order mix for any end date, including across daylight-saving changes. */
function createData(today = new Date()) {
    // Capture the user's calendar date before doing all day arithmetic at UTC midnight.
    const end = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    const orders = [];
    let seed = 6487;
    function random() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    }

    for (let age = 0; age < 180; age++) {
        const date = isoDay(end - age * dayMs);
        // Combine a gradual sales trend with shorter cycles in demand.
        const trend = 9.1 - age / 46 + 3.4 * Math.exp(-age / 9);
        const cycle = 1.85 * Math.cos(age * 0.81) + 0.95 * Math.sin(age * 0.46) + 0.45 * Math.cos(age * 0.29);
        const count = Math.round(trend + cycle);
        for (let i = 0; i < count; i++) {
            const index = orders.length;
            const [customer, city] = customers[index < 5 ? index : Math.floor(random() * customers.length)];
            const [product, category, price] = products[(index + age) % products.length];
            const quantity = index >= 5 && random() < (age < 30 ? 0.1 : 0.05) ? 2 : 1;
            const status = index % 11 === 1 ? 'Pending' : index % 17 === 3 ? 'Refunded' : 'Paid';
            const share = random();
            const channel = channelNames[share < 0.5 ? 0 : share < 0.75 ? 1 : share < 0.9 ? 2 : 3];
            const email = customer.toLowerCase().replace(' ', '.') + '@example.com';
            orders.push({
                id: 'ORD-' + String(10428 - index).padStart(5, '0'), date, customer, email, city,
                customerId: email.replace(/[^a-z0-9]+/g, '-'),
                product, category, quantity, total: quantity * price, status, channel,
            });
        }
    }
    return orders;
}

function totals(orders) {
    const paid = orders.filter(order => order.status === 'Paid');
    const revenue = paid.reduce((sum, order) => sum + order.total, 0);
    return {
        revenue,
        orders: orders.length,
        customers: new Set(orders.map(order => order.customerId || order.email)).size,
        average: paid.length ? Math.round(revenue / paid.length) : 0,
    };
}

/** Compare two adjacent periods ending on the newest order. Rows stay newest first, points oldest first. */
function summarize(orders, days) {
    if (!Number.isInteger(days) || days < 1) throw new RangeError('Choose a positive number of days.');
    const end = Date.parse(orders[0]?.date);
    const start = orders.length ? isoDay(end - (days - 1) * dayMs) : '';
    const priorStart = orders.length ? isoDay(end - (2 * days - 1) * dayMs) : '';
    const current = orders.filter(order => order.date >= start);
    const previous = orders.filter(order => order.date >= priorStart && order.date < start);

    function points(rows, first) {
        if (!first) return [];
        const byDay = new Map();
        for (const order of rows) {
            if (!byDay.has(order.date)) byDay.set(order.date, []);
            byDay.get(order.date).push(order);
        }
        const timestamp = Date.parse(first);
        return Array.from({ length: days }, (_, i) => {
            const date = isoDay(timestamp + i * dayMs);
            return { date, ...totals(byDay.get(date) ?? []) };
        });
    }

    const revenueByChannel = new Map(channelNames.map(name => [name, 0]));
    for (const { status, channel, total } of current) {
        if (status === 'Paid') revenueByChannel.set(channel, (revenueByChannel.get(channel) ?? 0) + total);
    }
    const channels = Array.from(revenueByChannel, ([name, revenue]) => ({ name, revenue }))
        .sort((a, b) => b.revenue - a.revenue);

    return {
        current, previous, series: points(current, start), priorSeries: points(previous, priorStart),
        channels, metrics: totals(current), priorMetrics: totals(previous),
    };
}

// Prices stay in integer cents. The original amount on a paid order never changes.
function promotionPrice(cents, discount) {
    return Math.round(cents * (100 - discount) / 100);
}

// The optional Node tests exercise the same functions as the browser.
if (typeof module !== "undefined") module.exports = { createData, summarize, promotionPrice };
