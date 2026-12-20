import { copyFileSync, mkdirSync } from 'node:fs';
import { defineConfig } from 'vite';

// Ship just the outline icons used by this app and the WJ controls.
const icons = [
    'layout-dashboard', 'shopping-bag', 'users', 'package', 'clock-hour-4', 'receipt-refund',
    'book', 'brand-github', 'external-link', 'search', 'moon', 'sun', 'calendar',
    'download', 'check', 'x', 'chevron-right', 'chevron-down', 'chevron-left', 'chevron-left-pipe',
    'chevron-right-pipe', 'arrow-up-right', 'arrow-down-right', 'arrow-right',
    'currency-dollar', 'wallet', 'arrows-sort',
    'arrow-up', 'arrow-down', 'layout-sidebar',
];
const path = 'assets/img/icons/outline';
mkdirSync('public/' + path, { recursive: true });
for (const name of icons) {
    copyFileSync(`node_modules/wj-elements/dist/${path}/${name}.svg`, `public/${path}/${name}.svg`);
}

export default defineConfig({ base: './' });
