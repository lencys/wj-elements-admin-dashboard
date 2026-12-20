// Promotions stay in this tab. The demo never sends selected files to a server.
const offers = (() => {
    const palette = ['#674ceb', '#2259b3', '#087456', '#a34a08', '#b32952'];
    const isHex = value => typeof value === 'string' && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value);
    const storageKey = 'forma.offers';
    let saved = new Map();
    try { saved = new Map(JSON.parse(sessionStorage.getItem(storageKey))); } catch { /* Storage is optional. */ }

    function getOffer(product) {
        const offer = saved.get(slug(product.product));
        if (!offer || !isHex(offer.color) || typeof offer.active !== 'boolean') return null;
        const { discount, image } = offer;
        if (!Number.isInteger(discount) || discount < 5 || discount > 60 || discount % 5) return null;
        if (image != null && (typeof image !== 'string' || !/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(image))) return null;
        return offer;
    }

    // Choose the higher contrast text after blending the badge over each theme's paper.
    function badgeStyle(color) {
        if (!isHex(color)) return '';
        const [r, g, b, alpha = 255] = color.slice(1).match(/../g).map(hex => parseInt(hex, 16));
        function textOn(background) {
            const [red, green, blue] = [r, g, b].map((channel, i) => {
                const value = (channel * alpha + background[i] * (255 - alpha)) / 255 ** 2;
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            });
            return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? '#000' : '#fff';
        }
        return `--wje-color-primary-2:${color};--on-light:${textOn([255, 255, 255])};--on-dark:${textOn([27, 32, 48])}`;
    }

    function clearOffers() {
        saved.clear();
        try { sessionStorage.removeItem(storageKey); } catch { /* In-memory mode. */ }
    }

    // Keep a small thumbnail so the original photo and its metadata stay out of storage.
    async function thumbnail(file) {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        return canvas.toDataURL('image/jpeg', 0.85);
    }

    async function openOffer(product, onSave) {
        if (document.getElementById('offer-editor')) return;
        const previous = getOffer(product);
        const draft = { discount: 15, active: true, color: palette[0], ...previous };
        const dialog = document.createElement('wje-dialog');
        dialog.id = 'offer-editor';
        dialog.classList.add('scroll-body');
        dialog.setAttribute('size', 'medium');
        dialog.headline = previous ? 'Edit promotion' : 'Create promotion';
        dialog.innerHTML = `
            <form aria-label="Product promotion">
                <div class="offer-preview">
                    <div class="offer-photo"></div>
                    <div>
                        <div class="offer-color">
                            <wje-badge color="primary"></wje-badge>
                            <wje-dropdown placement="bottom-end" offset="6">
                                <wje-button slot="trigger" label="Edit badge color" title="Edit badge color">
                                    ${icon('pencil', 'icon-only')}
                                </wje-button>
                                <wje-color-picker input-editable color="${draft.color}" swatches="${palette}" aria-label="Badge color"></wje-color-picker>
                            </wje-dropdown>
                        </div>
                        <small role="alert"></small>
                        <h3>${escapeText(product.product)}</h3>
                        <output></output> <s>${money(product.price)}</s>
                    </div>
                </div>
                <div class="offer-design">
                    <div class="actions">
                        <b>Discount <span></span></b>
                        <wje-toggle color="primary" ${draft.active ? 'checked' : ''}>Active</wje-toggle>
                    </div>
                    <wje-slider min="5" max="60" step="5" value="${draft.discount}" aria-label="Discount percentage"></wje-slider>
                </div>
                <div class="offer-upload">
                    <div class="actions">
                        <b>Optional photo</b>
                        <wje-button id="offer-original" fill="link" hidden>Use original photo</wje-button>
                    </div>
                    <wje-file-upload auto-process-files="false" accepted-types="image/jpeg,image/png,image/webp" max-file-size="4" max-files="1" label="Choose photo">
                        <small>Drop a JPG, PNG or WebP here (up to 4 MB)</small>
                    </wje-file-upload>
                    <small role="alert"></small>
                </div>
                <small>Saved in this tab only. Past orders stay unchanged.</small>
            </form>
            <div slot="footer" class="actions">
                <wje-button id="offer-cancel">Cancel</wje-button>
                <wje-button color="primary" id="offer-save">Save promotion</wje-button>
            </div>`;
        const find = selector => dialog.querySelector(selector);
        const save = find('#offer-save');
        const badge = find('wje-badge');
        const error = find('.offer-upload [role=alert]');
        const picker = find('wje-color-picker');
        const dropdown = find('wje-dropdown');
        const colorError = find('.offer-preview [role=alert]');
        const original = find('#offer-original');

        function preview() {
            find('b span').textContent = draft.discount + '%';
            badge.style.cssText = badgeStyle(draft.color);
            badge.textContent = draft.active ? draft.discount + '% off' : 'Paused';
            find('output').textContent = money(promotionPrice(product.price, draft.discount));
        }

        function showPhoto() {
            const img = document.createElement('wje-img');
            img.noLazy = true;
            img.src = draft.image || './products/' + slug(product.product) + '.svg';
            img.alt = product.product;
            find('.offer-photo').replaceChildren(img);
            original.hidden = !draft.image;
        }

        find('wje-slider').addEventListener('wje-slider:move', event => {
            draft.discount = Number(event.detail.value);
            preview();
        });
        find('wje-toggle').addEventListener('wje-toggle:change', event => {
            draft.active = event.target.checked;
            preview();
        });
        picker.addEventListener('wje-color-picker:select', event => {
            const {hex, hex8} = event.detail.value;
            draft.color = hex8.endsWith('ff') ? hex : hex8;
            colorError.textContent = '';
            save.disabled = original.disabled;
            preview();
        });
        picker.addEventListener('wje-input:input', event => {
            const value = event.detail.value.trim().replace(/^#/, '');
            colorError.textContent = isHex('#' + value) ? '' : 'Enter a 6 or 8 digit hex color.';
            save.disabled = original.disabled || !!colorError.textContent;
        });
        dialog.addEventListener('wje-file-upload:files-added', async event => {
            const files = event.detail;
            // Each selection replaces the last, including files dropped on the control.
            const uploader = event.target.cloneNode(true);
            event.target.replaceWith(uploader);
            const file = files[0];
            if (!file) return;
            error.textContent = '';
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > uploader.maxFileSize) {
                error.textContent = 'Choose one JPG, PNG or WebP up to 4 MB.';
                return;
            }
            uploader.inert = original.disabled = save.disabled = true;
            try {
                draft.image = await thumbnail(file);
                showPhoto();
            } catch {
                error.textContent = 'Cannot open this photo. Try another image.';
            } finally {
                uploader.inert = original.disabled = false;
                save.disabled = !!colorError.textContent;
            }
        });
        original.addEventListener('wje-button:click', () => {
            delete draft.image;
            error.textContent = '';
            showPhoto();
        });
        const cancel = () => dialog.close();
        find('#offer-cancel').addEventListener('wje-button:click', cancel);
        save.addEventListener('wje-button:click', () => find('form').requestSubmit());
        find('form').onsubmit = event => {
            event.preventDefault();
            if (save.disabled) return;
            saved.set(slug(product.product), draft);
            try { sessionStorage.setItem(storageKey, JSON.stringify([...saved])); } catch { /* In-memory mode. */ }
            dialog.dialog.addEventListener('close', () => onSave(draft), { once: true });
            dialog.close();
        };
        showPhoto();
        preview();
        // The color area needs a visible dropdown to measure its size on first render.
        picker.remove();
        dropdown.addEventListener('wje-dropdown:open', () => dropdown.append(picker), { once: true });
        document.body.append(dialog);
        await dialog.updateComplete;
        dialog.dialog.addEventListener('cancel', event => {
            if (dropdown.classList.contains('active')) {
                event.preventDefault();
                dropdown.onClose();
                dropdown.querySelector('[slot=trigger]').focus();
            }
        });
        window.addEventListener('popstate', cancel);
        dialog.dialog.addEventListener('close', () => {
            window.removeEventListener('popstate', cancel);
            dialog.remove();
        }, { once: true });
        dialog.onOpen();
    }

    return { openOffer, getOffer, clearOffers, badgeStyle, hasOffers: () => saved.size > 0 };
})();
