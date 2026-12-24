# Plandalf for Refine

Setup guide with screenshots: https://plandalf.com/docs/frameworks/refine

Edit Buy buttons, inline Checkouts and Deadline timers in Refine. Sellers need a Plandalf account. Free for your first $2k in sales.

## Install in a Refine 5 app with Ant Design 5 and @refinedev/antd 6

    npm install https://github.com/plandalf/refine-plandalf/releases/download/v1.0.0/refine-plandalf-1.0.0.tgz

In your page editor, place these inside an Ant Design Form. Initialise it with the saved record, omitting null properties. Each name maps to one nullable JSON property.

```jsx
import { BuyItem, CheckoutItem, TimerItem, BuyShow, CheckoutShow, TimerShow, PlandalfSettings } from "refine-plandalf";

<BuyItem name="buy" />
<CheckoutItem name="inline" />
<TimerItem name="timer" />
```

Use <BuyShow value={record.buy} />, <CheckoutShow value={record.inline} /> and <TimerShow value={record.timer} /> in the record view. In onFinish and again at the API boundary call validate(kind, value ?? {}) from refine-plandalf/public for each property. Reject nonempty errors and store data, including null when cleared. Paste a Checkout URL or enter its slug. Deadline timers need your shop’s own host.

Add a menu link to a route rendering <PlandalfSettings /> inside Refine. Provide accessControlProvider.can for edit on plandalf and dataProvider.getOne and update for record 1 with host, mode and everywhere. Enforce permissions and CSRF checks on the server. Validate writes with settings from refine-plandalf/public. Defaults are admin.plandalf.dev, live and false. For Test, add your site’s address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.

## Public template

Create one renderer per response. Insert its HTML in the document body and call scripts last on every template including mobile.
```js
import { page } from "refine-plandalf/public";
const p = page(() => savedSettings);
const html = p.element("buy", record.buy) + p.element("inline", record.inline)
  + p.element("timer", record.timer) + p.scripts();
```

Visitors load /js/plandalf-sdk.js asynchronously over HTTPS from the selected Plandalf host once on pages with elements, or on every page if enabled. No server requests to Plandalf or API keys. See [content security policy](https://plandalf.com/docs/help/troubleshooting#csp). Pass a nonce to scripts if needed.

Rebuild after installation. To remove, remove the imports, components, route, menu link and template calls, uninstall refine-plandalf, rebuild, restart and clear cached pages. Stored JSON can stay.

## Example

In the source checkout run npm test with Node 24, then ./sandbox.sh start. Open http://127.0.0.1:19100/admin/ as admin using .sandbox/admin.private. See demo/app.jsx and demo/server.mjs. Run ./sandbox.sh stop afterwards.

MIT. Tested Refine 5.0.12, @refinedev/antd 6.0.3, Ant Design 5.29.3, React 19.3.1 and Vite 7.3.8 on Node 24.15.0.
