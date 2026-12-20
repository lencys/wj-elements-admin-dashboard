# Forma · WJ Elements Admin Dashboard

[**Live demo**](https://lencys.github.io/wj-elements-admin-dashboard/) · [**Download ZIP**](https://github.com/lencys/wj-elements-admin-dashboard/archive/refs/heads/main.zip) · [**Use this template**](https://github.com/lencys/wj-elements-admin-dashboard/generate) · [Walkthrough](https://elements.webjet.sk/en/intro/admin-dashboard/)

A free store dashboard built with [WJ Elements](https://github.com/lencys/wj-elements), HTML, CSS and plain JavaScript. **Unzip the project and double-click `index.html`.** The browser loads WJ Elements 0.12.0 from jsDelivr, so you need an internet connection. No package install, build step or local server required.

[![Forma dashboard with a revenue chart, sales channels and recent orders](docs/overview.png)](https://lencys.github.io/wj-elements-admin-dashboard/)

[Dark theme](docs/dark.png) · [Order detail](docs/order.png) · [Mobile layout](docs/mobile.png) · [Promotion editor](docs/promotion.png)

## Try a promotion and a payment

1. Open **Products** and select the [Cove lounge chair](https://lencys.github.io/wj-elements-admin-dashboard/#/products/cove-lounge-chair). Click **Create promotion** and move the slider from 15% to 20%. The preview drops from $269 to $215.20.
2. Choose a badge color, optionally add a photo, and click **Save promotion**. The success message confirms your change. Use **Edit promotion** to pause it.
3. Open **ORD-10427** under **Recent orders**. This buyer ordered before the promotion, so the amount is still $269. Set the payment to **Paid** and save. Revenue increases by the original $269.
4. Click **Reset demo** at the bottom of the page to clear your edits.

[![Product detail showing item price, sales, orders and frequently asked questions](docs/product.png)](https://lencys.github.io/wj-elements-admin-dashboard/#/products/cove-lounge-chair)

Press **⌘ K** or **Ctrl K** to search and **Esc** to close a detail panel. Focus the revenue chart and use the arrow keys to compare individual days. **Actions** on a product lets you view or export just its orders.

## Make it yours

Start small with the [single-file discount example](examples/discount.html) or change the store name beside the logo in [index.html](index.html). Save and refresh your browser. The full app uses local classic scripts so the browser can open the files directly from disk. Only the WJ module and its assets come from the versioned CDN.

| To change | Start here |
| --- | --- |
| Store name, navigation and product route | [index.html](index.html), [src/main.js](src/main.js) |
| Theme, layout and breakpoints | [src/style.css](src/style.css), [src/product.css](src/product.css) |
| Orders and reporting periods | [src/data.js](src/data.js) |
| Revenue chart, sparklines and channel shares | [src/charts.js](src/charts.js) |
| Search, grouping and CSV columns | [src/records.js](src/records.js) |
| Tables and sliding panels | [src/views.js](src/views.js) |
| Product page, photo, sales and FAQ | [src/product.js](src/product.js), [products](products) |
| Promotion dialog and local photo preview | [src/offer.js](src/offer.js), [src/offer.css](src/offer.css) |
| Currency, dates and escaping | [src/format.js](src/format.js) |

To deploy, copy `index.html`, `forma.svg`, `LICENSE` and the `src`, `products`, `fonts` and `licenses` directories to any static host. Product URLs use a hash, so refreshing a link works under a subdirectory without server redirects. If you have Node.js installed, you can optionally run `node --test` to check the data, promotions and CSV calculations.

### Connect your own data

Replace `createData()` in [src/main.js](src/main.js) with your data source. Return orders sorted newest first, with one product per order, unique stable IDs, ISO calendar dates and amounts in integer USD cents. Include the previous period for comparisons. The 90-day report uses 180 days of history ending on the latest order.

```json
{
  "id": "ORD-10428",
  "date": "2026-12-20",
  "customer": "Olivia Martin",
  "email": "olivia.martin@example.com",
  "city": "Portland",
  "product": "Arc floor lamp",
  "category": "Lighting",
  "quantity": 1,
  "total": 18900,
  "status": "Paid",
  "channel": "Online store"
}
```

Revenue, units sold and average order value count paid orders. Order counts and unique customers include all statuses. **Export CSV** includes all matching rows in the current sort order, across pages. From Overview it exports orders for the full selected period.

The bundled data is synthetic. Status edits live in local storage for the current demo day. Promotions and photo thumbnails stay in session storage for this tab. The theme preference persists across visits. If the browser restricts storage, edits last until you reload. Replace demo persistence with your own authenticated API and validate records and permissions on your server before connecting real customer data.

## License

[MIT](LICENSE). The template includes ten original SVG illustrations. [WJ Elements](licenses/wj-elements.txt), [Tabler Icons](licenses/tabler-icons.txt) and [Inter](licenses/inter.txt) retain their respective licenses.
