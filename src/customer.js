async function renderCustomer(host, row, report, profile, edit) {
    const related = report.current.filter(order => order.customerId === row.customerId);
    const ordersTab = history.state?.customerTab === 'orders';
    const preferences = [
        profile.newsletter ? 'Subscribed to the newsletter' : 'No newsletter',
        profile.wrap ? 'Gift wrap by default' : 'Standard packaging',
    ];
    host.innerHTML = `
        <h2 id="detail-title">Customer details</h2>
        <div class="subject">
            ${person(row.customer)}
            <div class="customer-name"><h3>${escapeText(row.customer)}</h3>
                <small>${escapeText(profile.kind)} customer · ${escapeText(row.city)}</small>
            </div>
            <wje-button id="edit-customer" label="Edit customer">${icon('pencil')}Edit</wje-button>
        </div>
        <wje-tab-group variant="top" aria-label="Customer details">
            <wje-tab slot="nav" panel="profile">Profile</wje-tab>
            <wje-tab slot="nav" panel="orders" ${ordersTab ? 'class="active"' : ''}>Orders (${related.length})</wje-tab>
            <wje-tab-panel name="profile">
                <h4>Contact information</h4>
                ${facts({ Email: profile.email, Phone: profile.phone || '—', City: profile.city, 'Preferred contact': profile.contact })}
                <h4>Preferences</h4>
                <div class="customer-options">
                    <div>${icon('mail')}${preferences[0]}</div>
                    <div>${icon('package')}${preferences[1]}</div>
                </div>
                <h4>Delivery notes</h4>
                <wje-card><p class="delivery-note">${escapeText(profile.notes || 'No special instructions.')}</p></wje-card>
            </wje-tab-panel>
            <wje-tab-panel name="orders">
                <h4>Last ${report.series.length} days</h4>
                ${facts({ 'Paid revenue': money(row.revenue), 'Latest order': date(row.date, true) })}
                <h4>Order history</h4>
                ${related.map(order => `<a class="purchase" href="#/orders/${order.id}">
                    ${picture(order.product)}
                    <span>${escapeText(order.product)}<small>${order.id} · ${date(order.date)}</small></span>
                    ${badge(order.status)}<b>${money(order.total)}</b>
                </a>`).join('')}
            </wje-tab-panel>
        </wje-tab-group>`;
    host.scrollTop = 0;
    host.querySelector('#edit-customer').addEventListener('wje-button:click', edit);

    // Keep the tab in the current history entry. Hash navigation belongs to the dashboard.
    const group = host.querySelector('wje-tab-group');
    const tabs = [...group.querySelectorAll('wje-tab')];
    group.addEventListener('click', event => {
        const tab = event.target.closest('wje-tab');
        if (!tab) return;
        event.preventDefault();
        tab.focus();
        history.replaceState({ ...history.state, customerTab: tab.panel }, '');
    });
    group.addEventListener('keydown', event => {
        const i = tabs.indexOf(event.target);
        if (i < 0) return;
        const next = { ArrowLeft: tabs.at(i - 1), ArrowRight: tabs[(i + 1) % tabs.length],
            Home: tabs[0], End: tabs.at(-1), ' ': tabs[i] }[event.key];
        if (next) {
            event.preventDefault();
            next.click();
        }
    });
    await Promise.all([group, ...tabs].map(el => el.updateComplete));
    if (group.isConnected) group.syncAria();
}

async function editCustomer(row, directory, saved) {
    if (document.getElementById('customer-editor')) return;
    const profile = directory.get(row.customerId);
    const dialog = document.createElement('wje-dialog');
    dialog.id = 'customer-editor';
    dialog.classList.add('scroll-body');
    dialog.setAttribute('size', 'large');
    dialog.headline = 'Edit customer';
    const input = (key, label, attrs = 'required') =>
        `<wje-input name="${key}" label="${label}" variant="standard" maxlength="80"
            value="${escapeText(profile[key])}" ${attrs}></wje-input>`;
    dialog.innerHTML = `
        <form aria-label="Edit customer" autocomplete="off">
            <div class="customer-fields">
                ${input('first', 'First name')}
                ${input('last', 'Last name')}
                ${input('email', 'Email address', 'type="email" required')}
                ${input('phone', 'Phone', 'type="tel"')}
                ${input('city', 'City')}
                <wje-select name="kind" label="Customer type" variant="standard" value="${escapeText(profile.kind)}" required>
                    <template><wje-icon slot="check" name="check"></wje-icon></template>
                    <wje-option value="Retail">Retail</wje-option>
                    <wje-option value="Trade">Trade</wje-option>
                    <wje-option value="Wholesale">Wholesale</wje-option>
                </wje-select>
            </div>
            <div class="customer-preferences">
                <wje-radio-group name="contact" label="Preferred contact" required>
                    <wje-radio value="Email">Email</wje-radio>
                    <wje-radio value="Phone">Phone</wje-radio>
                    <wje-radio value="Text">Text</wje-radio>
                </wje-radio-group>
                <div class="customer-options" role="group" aria-labelledby="preferences-label">
                    <wje-label id="preferences-label">Preferences</wje-label>
                    <wje-toggle name="newsletter" color="primary" ${profile.newsletter ? 'checked' : ''}>Email newsletter</wje-toggle>
                    <wje-checkbox name="wrap" color="primary" ${profile.wrap ? 'checked' : ''}>Gift wrap orders</wje-checkbox>
                </div>
            </div>
            <wje-textarea label="Delivery notes" name="notes" variant="standard" rows="3" maxlength="300"
                value="${escapeText(profile.notes)}"></wje-textarea>
            <small>Demo only. Changes stay in this tab.</small>
            <p role="alert" hidden></p>
        </form>
        <div slot="footer" class="actions">
            <wje-button id="customer-cancel">Cancel</wje-button>
            <wje-button id="customer-save" color="primary">Save changes</wje-button>
        </div>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const fields = form.elements;
    const error = form.querySelector('[role=alert]');
    await Promise.all([dialog, ...fields].map(el => el.updateComplete));
    fields.contact.checkRadio(form.querySelector(`wje-radio[value="${profile.contact}"]`));

    const cancel = () => dialog.close();
    const submit = () => {
        for (const field of fields) field.validate?.();
        form.requestSubmit();
    };
    dialog.querySelector('#customer-cancel').addEventListener('wje-button:click', cancel);
    dialog.querySelector('#customer-save').addEventListener('wje-button:click', submit);
    form.addEventListener('focusin', event => {
        if (event.target.matches('[name], wje-radio')) event.target.scrollIntoView({ block: 'nearest' });
    });
    fields.kind.addEventListener('keydown', event => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const options = [...fields.kind.querySelectorAll('wje-option')];
        const index = options.findIndex(option => option.value === fields.kind.value[0]);
        options[index + (event.key === 'ArrowUp' ? -1 : 1)]?.click();
    });
    form.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing && event.target.matches('wje-input')) {
            event.preventDefault();
            submit();
        }
    });
    form.onsubmit = event => {
        event.preventDefault();
        const value = key => fields[key].value.trim();
        const message = directory.save(row.customerId, {
            first: value('first'), last: value('last'), email: value('email'), phone: value('phone'),
            city: value('city'), kind: fields.kind.value[0], contact: fields.contact.value,
            newsletter: fields.newsletter.checked, wrap: fields.wrap.checked, notes: value('notes'),
        });
        if (message) {
            error.textContent = message;
            error.hidden = false;
            error.scrollIntoView({ block: 'nearest' });
            return;
        }
        dialog.dialog.addEventListener('close', saved, { once: true });
        dialog.close();
    };
    window.addEventListener('popstate', cancel);
    // Let Escape dismiss the open select before closing the whole edit form.
    dialog.dialog.addEventListener('cancel', event => {
        const kind = fields.kind;
        if (kind.popup?.hasAttribute('active')) {
            event.preventDefault();
            kind.popup.hide();
            kind.focus();
        }
    });
    dialog.dialog.addEventListener('close', () => {
        window.removeEventListener('popstate', cancel);
        dialog.remove();
        document.getElementById('edit-customer')?.focus({ preventScroll: true });
    }, { once: true });
    dialog.onOpen();
}
