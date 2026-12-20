// Promotions stay in this tab. The demo never sends selected files to a server.
const offers = (() => {
    const palette = ['#674ceb', '#2259b3', '#087456', '#a34a08', '#b32952'];
    const storageKey = 'forma.offers';
    let saved = new Map();
    try { saved = new Map(JSON.parse(sessionStorage.getItem(storageKey))); } catch { /* Storage is optional. */ }

    function getOffer(product) {
        const offer = saved.get(slug(product.product));
        if (!offer || !palette.includes(offer.color) || !Number.isInteger(offer.discount) ||
            offer.discount < 5 || offer.discount > 60 || offer.discount % 5 || typeof offer.active !== 'boolean' ||
            (offer.image && !/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(offer.image))) return null;
        return offer;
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
                        <wje-badge color="primary"></wje-badge>
                        <h3>${escapeText(product.product)}</h3>
                        <output></output> <s>${money(product.price)}</s>
                    </div>
                </div>
                <div class="actions">
                    <b>Discount <span></span></b>
                    <wje-toggle color="primary" ${draft.active ? 'checked' : ''}>Active</wje-toggle>
                </div>
                <wje-slider min="5" max="60" step="5" value="${draft.discount}" aria-label="Discount percentage"></wje-slider>
                <div class="offer-options">
                    <div>
                        <b>Badge color</b>
                        <wje-color-picker no-controls no-color-area color="${draft.color}" swatches="${palette}" aria-label="Badge color"></wje-color-picker>
                    </div>
                    <div>
                        <b>Optional photo</b>
                        <wje-file-upload auto-process-files="false" accepted-types="image/jpeg,image/png,image/webp" max-file-size="4" max-files="1" label="Choose photo">
                            <small>JPG, PNG or WebP up to 4 MB</small>
                        </wje-file-upload>
                        <wje-button id="offer-original" fill="link" hidden>Use original photo</wje-button>
                        <small role="alert"></small>
                    </div>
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
        const error = find('[role=alert]');
        const original = find('#offer-original');

        function preview() {
            find('b span').textContent = draft.discount + '%';
            badge.style.setProperty('--wje-color-primary-2', draft.color);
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
        find('wje-color-picker').addEventListener('wje-color-picker:select', event => {
            draft.color = event.detail.value.hex;
            preview();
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
                uploader.inert = original.disabled = save.disabled = false;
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
        document.body.append(dialog);
        await dialog.updateComplete;
        window.addEventListener('popstate', cancel);
        dialog.dialog.addEventListener('close', () => {
            window.removeEventListener('popstate', cancel);
            dialog.remove();
        }, { once: true });
        dialog.onOpen();
    }

    return { openOffer, getOffer, clearOffers, hasOffers: () => saved.size > 0 };
})();
