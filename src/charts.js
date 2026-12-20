import { date, escapeText, icon, money } from './format.js';

const metrics = [
    ['revenue', 'Total revenue', 'currency-dollar', 'violet'],
    ['orders', 'Orders', 'shopping-bag', 'blue'],
    ['customers', 'Customers', 'users', 'teal'],
    ['average', 'Avg. order value', 'wallet', 'orange'],
];

const channelColors = ['violet', 'teal', 'blue', 'orange'];

/** Draw a smooth path through the samples without overshooting peaks or troughs. */
function curve(points) {
    let path = 'M' + points[0];
    for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1];
        const [x, y] = points[i];
        const t = (x - x0) * 0.42;
        path += ` C${x0 + t},${y0} ${x - t},${y} ${x},${y}`;
    }
    return path;
}

function gradient(id) {
    return `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="currentColor" stop-opacity=".22"/>
        <stop offset="1" stop-color="currentColor" stop-opacity=".015"/>
    </linearGradient></defs>`;
}

/** Compress the period into at most twelve bins for a legible miniature trend. */
function sparkline(series, key) {
    const bins = Math.min(12, series.length);
    const values = Array.from({ length: bins }, (_, i) => {
        const days = series.slice(Math.floor(i * series.length / bins), Math.floor((i + 1) * series.length / bins));
        return days.reduce((sum, day) => sum + day[key], 0) / days.length;
    });
    const low = Math.min(...values);
    const span = Math.max(...values) - low || 1;
    const d = curve(values.map((v, i) => [i * 100 / (bins - 1), 31 - (v - low) * 26 / span]));
    return `<svg class="spark" viewBox="0 0 100 40" aria-hidden="true">
        ${gradient(key)}
        <path d="${d} V40 H0 Z" fill="url(#${key})"/>
        <path d="${d}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    </svg>`;
}

function metricCard({metrics, priorMetrics, series}, [key, name, symbol, tone]) {
    const amount = metrics[key];
    const prior = priorMetrics[key];
    const diff = prior ? (amount / prior - 1) * 100 : null;
    const trend = !prior ? '—' : `${icon(diff < 0 ? 'arrow-down-right' : 'arrow-up-right')}${Math.abs(diff).toFixed(1)}%`;
    const value = key === 'revenue' ? money(amount, 0) : key === 'average' ? money(amount) : amount;
    return `<wje-card><div class="metric ${tone}">
        <div class="metric-name"><span>${icon(symbol)}</span>${name}</div>
        <strong>${value}</strong>
        <div class="comparison"><span class="${diff < 0 ? 'decrease' : 'increase'}" aria-label="${diff === null ? 'No comparison' : diff.toFixed(1) + '% change'}">${trend}</span>
            <span>vs prior</span></div>
        ${sparkline(series, key)}
    </div></wje-card>`;
}

/** The central value and arc lengths are calculated from the same paid orders. */
function channelChart({ channels, metrics }) {
    let offset = 0;
    const parts = channels.map(({name, revenue}, i) => {
        const percent = metrics.revenue ? revenue * 100 / metrics.revenue : 0;
        const segment = { name, revenue, percent, offset, color: channelColors[i] };
        offset += percent;
        return segment;
    });
    return `<wje-card><div class="channels panel">
        <h2>Sales by channel</h2>
        <div class="distribution">
            <div class="ring">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                    ${parts.map(p => `<circle cx="60" cy="60" r="51" fill="none" pathLength="100"
                        class="${p.color}" stroke="var(--tone)" stroke-width="15"
                        stroke-dasharray="${Math.max(0, p.percent - .7)} 100" stroke-dashoffset="${-p.offset}"
                        transform="rotate(-90 60 60)"/>`).join('')}
                </svg>
                <div><small>Revenue</small><strong>${money(metrics.revenue, 0)}</strong></div>
            </div>
            <ul>${parts.map(p => `<li class="${p.color}"><i></i>${escapeText(p.name)}
                <span>${money(p.revenue, 0)}</span><b>${p.percent.toFixed(1)}%</b></li>`).join('')}</ul>
        </div>
    </div></wje-card>`;
}

/** Scale the plot to its card. The overlay supports pointer, touch and arrow keys. */
function plot(host, {series, priorSeries}) {
    const last = series.length - 1;
    const height = 205;
    const peak = Math.max(...series.concat(priorSeries).map(d => d.revenue));
    const step = Math.max(12500, Math.ceil(peak / 4 / 12500) * 12500);
    const y = cents => height * (1 - cents / (4 * step));
    const x = index => index / last * 100;
    const points = rows => curve(rows.map((day, i) => [x(i) * 8, y(day.revenue)]));
    const d = points(series);
    const ticks = Array.from({length: 5}, (_, i) => i * step);
    host.innerHTML = `<div class="plot">
        ${ticks.map(n => `<span class="gridline" style="top:${y(n)}px"><span>${money(n, 0)}</span></span>`).join('')}
        <svg viewBox="0 0 800 ${height}" preserveAspectRatio="none" aria-hidden="true">
            ${gradient('area')}
            <path d="${d} V${height} H0 Z" fill="url(#area)"/>
            <path d="${points(priorSeries)}" stroke="var(--previous)" stroke-width="2" fill="none"
                stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/>
            <path d="${d}" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" fill="none"/>
        </svg>
        ${Array.from({ length: 7 }, (_, j) => {
            const i = Math.round(j * last / 6);
            return `<span class="tick" style="left:${x(i)}%">${date(series[i].date)}</span>`;
        }).join('')}
        <div class="cursor" hidden><i></i></div>
        <div class="hint" hidden></div>
    </div>`;
    const area = host.querySelector('.plot');
    const cursor = area.querySelector('.cursor');
    const hint = area.querySelector('.hint');
    let active = last;
    function show(i) {
        active = Math.max(0, Math.min(last, i));
        const day = series[active];
        const prior = priorSeries[active];
        cursor.hidden = hint.hidden = false;
        cursor.style.left = x(active) + '%';
        cursor.firstElementChild.style.top = y(day.revenue) + 'px';
        hint.innerHTML = `<div>${date(day.date)} <b>${money(day.revenue, 0)}</b></div>
            <div>${date(prior.date)} <b>${money(prior.revenue, 0)}</b></div>`;
        const position = area.clientWidth * active / last;
        const left = active > last / 2 ? position - hint.offsetWidth - 10 : position + 10;
        hint.style.left = Math.max(0, Math.min(area.clientWidth - hint.offsetWidth, left)) + 'px';
        hint.style.top = y(day.revenue) < 70 ? '112px' : '4px';
        host.setAttribute('aria-valuenow', active + 1);
        host.setAttribute('aria-valuetext', hint.innerText);
    }
    host.setAttribute('aria-valuemax', series.length);
    host.setAttribute('aria-valuenow', series.length);
    area.onpointermove = area.onpointerdown = event => {
        const box = area.getBoundingClientRect();
        show(Math.round((event.clientX - box.left) * last / box.width));
    };
    host.onpointerleave = host.onblur = () => { cursor.hidden = hint.hidden = true; };
    host.onfocus = () => show(active);
    host.onkeydown = event => {
        const keys = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: last };
        if (Object.hasOwn(keys, event.key)) {
            event.preventDefault();
            show(keys[event.key]);
        }
    };
}

export function renderInsights(host, report) {
    host.innerHTML = `<div class="metrics">${metrics.map(m => metricCard(report, m)).join('')}</div>
        <div class="charts">
            <wje-card><div class="panel revenue">
                <div class="chart-head"><h2>Revenue over time</h2>
                    <div class="legend"><span>Current period</span><span>Previous period</span></div>
                </div>
                <div class="graph" tabindex="0" role="slider" aria-label="Daily revenue, use left and right arrows" aria-valuemin="1"></div>
            </div></wje-card>
            ${channelChart(report)}
        </div>`;
    plot(host.querySelector('.graph'), report);
}
