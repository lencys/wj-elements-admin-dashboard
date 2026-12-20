import { Localizer } from 'wj-elements/localize.js';

// Register strings before upgrading the controls already present in index.html.
window.translations ??= new Map();
Localizer.registerTranslation({
    code: 'en-gb',
    'wj.select.empty': 'No matching options',
    'wj.pagination.itemsPerPage': 'Items per page',
    'wj.pagination.of': 'of',
    'wj.pagination.first': 'First page',
    'wj.pagination.last': 'Last page',
    'wj.pagination.prev': 'Previous page',
    'wj.pagination.next': 'Next page',
});
