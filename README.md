# Forma · WJ Elements Admin Dashboard

A free store dashboard template built with [WJ Elements](https://github.com/lencys/wj-elements), plain JavaScript and Vite. Explore a fictional homeware store, inspect its orders and see how a payment changes the sales report. The demo runs entirely in your browser.

[**Open the live dashboard**](https://lencys.github.io/wj-elements-admin-dashboard/) · [**Use this template**](https://github.com/lencys/wj-elements-admin-dashboard/generate) · [Edit in StackBlitz](https://stackblitz.com/github/lencys/wj-elements-admin-dashboard?file=src%2Fmain.js) · [Component docs](https://elements.webjet.sk/en/)

[![Forma store overview showing sales, orders, revenue by channel and customer activity](docs/overview.png)](https://lencys.github.io/wj-elements-admin-dashboard/)

[Dark theme](docs/dark.png) · [Order detail](docs/order.png) · [Mobile layout](docs/mobile.png)

## Try a complete flow

1. Open **Overview** and note the total revenue for the last 30 days.
2. Select **Pending** in the sidebar. Open the order for the Cove lounge chair by clicking its row. Keyboard users can focus a row and press Enter.
3. Choose **Paid** and save. The order leaves the pending list. Return to **Overview** to see revenue increase by $269.
4. Use **Reset demo** at the bottom of the page to restore all original statuses.

Explore a product or customer to see related orders. Press **⌘ K** or **Ctrl K** for search and **Esc** to close a detail panel. Focus the revenue chart and use the arrow keys to compare individual days.

## Run locally

Use Node.js 24. Click **Use this template** to make your own repository or clone this one directly.

```sh
git clone https://github.com/lencys/wj-elements-admin-dashboard.git
cd wj-elements-admin-dashboard
npm ci
npm run dev
```

Open the URL Vite prints. The project needs no API keys or database. Run `npm test` for the data, date and CSV tests. Build a static site with `npm run build` and check the production build with `npm run preview`. Deploy the contents of `dist/` to a static host. Relative asset URLs and hash routes work under a subdirectory.

## Adapt it

| To change | Start here |
| --- | --- |
| Store name, navigation and page layout | [index.html](index.html), [src/main.js](src/main.js) |
| Colors, spacing, dark mode and breakpoints | [src/style.css](src/style.css) |
| Fixture data and reporting periods | [src/data.js](src/data.js) |
| Revenue chart, sparklines and channel shares | [src/charts.js](src/charts.js) |
| Search, grouping and CSV columns | [src/records.js](src/records.js) |
| Tables and detail panels | [src/views.js](src/views.js) |
| Control translations and formatting | [src/locale.js](src/locale.js), [src/format.js](src/format.js) |
| Product art and bundled icons | [public/products](public/products), [vite.config.js](vite.config.js) |

WJ Elements provides the sidebar, menu, cards, buttons, inputs, selects, status badges, avatars, pagination, sliding panel and toast notifications. The data tables use HTML and the charts use SVG. Add any new icons to the list in `vite.config.js` so Vite copies them from the installed package.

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

The bundled data is synthetic. Status edits live in local storage for the current demo day. The theme preference persists across visits. Replace demo persistence with your own authenticated API and validate records and permissions on your server before connecting real customer data.

## License

[MIT](LICENSE). The template includes ten original SVG illustrations. [WJ Elements](public/licenses/wj-elements.txt), [Tabler Icons](public/licenses/tabler-icons.txt) and [Inter](public/licenses/inter.txt) retain their respective licenses.
