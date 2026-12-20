# Forma · WJ Elements Admin Dashboard

[**Live demo**](https://lencys.github.io/wj-elements-admin-dashboard/) · [**Download ZIP**](https://github.com/lencys/wj-elements-admin-dashboard/archive/refs/heads/main.zip) · [**Use this template**](https://github.com/lencys/wj-elements-admin-dashboard/generate) · [Walkthrough](https://elements.webjet.sk/en/intro/admin-dashboard/)

A free store dashboard built with [WJ Elements](https://github.com/lencys/wj-elements), HTML, CSS and plain JavaScript. **Unzip the project and double-click `index.html`.** The browser loads WJ Elements 0.12.0 from jsDelivr, so you need an internet connection. No package install, build step or local server required.

[![Forma dashboard with a revenue chart, sales channels and recent orders](docs/overview.png)](https://lencys.github.io/wj-elements-admin-dashboard/)

[Dark theme](docs/dark.png) · [Order detail](docs/order.png) · [Mobile layout](docs/mobile.png) · [Promotion editor](docs/promotion.png) · [Badge color picker](docs/badge-color.png)

## Try a promotion and a payment

1. Open **Products** and select the [Cove lounge chair](https://lencys.github.io/wj-elements-admin-dashboard/#/products/cove-lounge-chair). Click **Create promotion** and move the slider from 15% to 20%. The preview drops from $269 to $215.20.
2. Click the pencil next to the discount badge. Pick a color on the spectrum or enter a hex code such as `#087456`. Try the opacity slider. Press **Esc** to close the picker and optionally add a photo. Click **Save promotion** and look for the confirmation toast. Use **Edit promotion** to pause it.
3. Open **ORD-10427** under **Recent orders**. This buyer ordered before the promotion, so the amount is still $269. Set the payment to **Paid** and save. Revenue increases by the original $269.
4. Click **Reset demo** at the bottom of the page to clear your edits.

[![Product detail showing item price, sales, orders and frequently asked questions](docs/product.png)](https://lencys.github.io/wj-elements-admin-dashboard/#/products/cove-lounge-chair)

Press **⌘ K** or **Ctrl K** to search and **Esc** to close a detail panel. Focus the revenue chart and use the arrow keys to compare individual days. **Actions** on a product lets you view or export just its orders.

## Edit a customer

1. Select [Alice Shannon](https://lencys.github.io/wj-elements-admin-dashboard/#/customers/alice-shannon-example-com) in **Customers**. **Profile** shows her contact details, preferences and delivery instructions.
2. Click **Edit**, change her city and choose how to reach her. Try **Phone** with an empty number to see validation. Supply a number, then click **Save changes**. Her orders now show the new city.
3. Switch to **Orders** and select a purchase. Press **Esc** to return to the same tab. The order amounts stay unchanged.

[Profile](docs/customer.png) · [Order history](docs/customer-orders.png) · [Edit form](docs/edit-customer.png)

## Add a custom tag to a CMS

[Open the two-product demo](https://lencys.github.io/wj-elements-admin-dashboard/examples/product-discount.html) or double-click [examples/product-discount.html](examples/product-discount.html). Both sliders run independently. Change the chair's discount to 20% and its price becomes $215.20. The lamp stays at $151.20.

The site developer adds the stylesheet and module from that file to the page template once. The module extends `WJElement`, renders a `wje-slider` inside each instance and registers `product-discount`. In the HTML view of a compatible WYSIWYG editor, the author can then insert just this markup.

```html
<product-discount price="269" discount="15">Cove lounge chair</product-discount>
```

Set `price` in US dollars. Use a `discount` of 5 to 60 in steps of 5, or omit it for 15%. Save and reopen the page to check that the editor and CMS preserve the tag and both attributes. Keep scripts in the site template. A separate editor preview frame also needs the module if you want to see the interactive control there.

## Make it yours

Start small with the [single-file discount example](examples/discount.html) or change the store name beside the logo in [index.html](index.html). Save and refresh your browser. The full app uses local classic scripts so the browser can open the files directly from disk. Only the WJ module and its assets come from the versioned CDN.

The slider example uses ordinary HTML. In the full app, two HTML `<template>` elements delay startup. The dashboard waits for the WJ translations to load and the router waits for its URL prefix. Inside `wje-select`, a smaller template supplies the check mark for the selected option.

| To change | Start here |
| --- | --- |
| Store name, navigation and product route | [index.html](index.html), [src/main.js](src/main.js) |
| Theme, layout and breakpoints | [src/style.css](src/style.css), [src/product.css](src/product.css) |
| Orders and reporting periods | [src/data.js](src/data.js) |
| Revenue chart, sparklines and channel shares | [src/charts.js](src/charts.js) |
| Search, grouping and CSV columns | [src/records.js](src/records.js) |
| Tables and sliding panels | [src/views.js](src/views.js) |
| Customer tabs, edit dialog and profile data | [src/customer.js](src/customer.js), [src/customer.css](src/customer.css), [src/customers.js](src/customers.js) |
| Product page, photo, sales and FAQ | [src/product.js](src/product.js), [products](products) |
| Promotion dialog and local photo preview | [src/offer.js](src/offer.js), [src/offer.css](src/offer.css) |
| Currency, dates and escaping | [src/format.js](src/format.js) |

To deploy, copy `index.html`, `forma.svg`, `LICENSE` and the `src`, `products`, `fonts` and `licenses` directories to any static host. Product URLs use a hash, so refreshing a link works under a subdirectory without server redirects. If you have Node.js installed, you can optionally run `node --test` to check the data, promotions and CSV calculations.

### Connect your own data

Replace `createData()` in [src/main.js](src/main.js) with your data source. Return orders sorted newest first, with one product per order, unique stable IDs, ISO calendar dates and amounts in integer USD cents. Use the same URL-safe `customerId` for all orders from a buyer, even after their email changes. Replace the sample preferences and delivery notes in [src/customers.js](src/customers.js) with your profile data. Include the previous period for comparisons. The 90-day report uses 180 days of history ending on the latest order.

```json
{
  "id": "ORD-10428",
  "date": "2026-12-20",
  "customerId": "olivia-martin-example-com",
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

The bundled data is synthetic. Status edits live in local storage for the current demo day. Customer edits, promotions and photo thumbnails stay in session storage for this tab. The theme preference persists across visits. If the browser restricts storage, edits last until you reload. Replace demo persistence with your own authenticated API and validate records and permissions on your server before connecting real customer data.

## License

[MIT](LICENSE). The template includes ten original SVG illustrations. [WJ Elements](licenses/wj-elements.txt), [Tabler Icons](licenses/tabler-icons.txt) and [Inter](licenses/inter.txt) retain their respective licenses.
