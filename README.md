# Taak storefront

A custom online shop built with Next.js. Shopify holds the products, stock, cart, checkout, payments and orders.
With no store connected, it runs in demo mode with sample products and a test checkout.

## Run it

With Docker Desktop open:

```
docker compose up --build
```

Then open http://localhost:3000. Without Docker, use Node 22 or later: `npm install`, then `npm run dev`.

## Connect your Shopify store

1. In the [Dev Dashboard](https://dev.shopify.com/dashboard/), go to Stores, then Create store, and pick Dev. Turn on test data.
2. In the store's admin, install the **Headless** channel from the Shopify App Store and click **Create storefront**.
3. Copy the **private** Storefront API token. Check that your products are published to the Headless channel.
4. Copy `.env.example` to `.env` and fill in the store domain and token.
5. Run `docker compose up --build` again. The yellow demo bar disappears.

Never commit `.env`. Git already ignores it.

## Payments

The Check out button sends buyers to Shopify's own checkout, so card and UPI details never touch this app.

- **Testing:** in Shopify admin, open Settings, then Payments, and turn on Shopify's test payment gateway or your provider's test mode.
- **Going live:** activate a payment provider available in your country in the same place. This needs a paid Shopify plan.

Dev stores always have a password page, and it also blocks checkout. Before testing checkout, open
`https://your-store.myshopify.com` in the same browser and enter the store password
(Shopify admin: Online Store, Preferences). Anyone you demo to must do the same.

## Test Razorpay without Shopify

In demo mode, the checkout can open Razorpay's real payment window with fake money:

1. Sign up at [Razorpay](https://dashboard.razorpay.com), switch the dashboard to **Test mode** and generate API keys.
2. Put them in `.env` as `RAZORPAY_KEY_ID` (starts with `rzp_test_`) and `RAZORPAY_KEY_SECRET`. Leave the Shopify domain empty.
3. Run `docker compose up --build` and check out. For UPI, `success@razorpay` succeeds and `failure@razorpay` fails.

How it works: `lib/razorpay.ts` creates the order on the server, the browser opens Razorpay's window, and
`app/checkout/actions.ts` verifies the signature before the order counts. A real shop also needs saved orders and
webhooks, because a buyer can close the tab right after paying.

## From change to live shop

| Branch | What it is for | Where it runs |
| --- | --- | --- |
| `development` | Every change starts here, through a pull request | Your computer |
| `release` | The next version, being tried out | `taak-storefront-test` on Render |
| `main` | What customers see | `taak-storefront` on Render |

GitHub Actions tests every push to any branch and every pull request. Our own Jenkins on the owner's computer (`Jenkinsfile`, `pipeline/`) tests every branch too, and it alone tags versions and updates the shops.

1. Bring a change into `development`. SYNQRA sends a change there itself once a person has approved it.
2. Raise the version there: `npm version minor --no-git-tag-version` for something new, `patch` for a repair.
3. Open a pull request from `development` into `release`. After the merge, Jenkins updates the test shop. It stops if the version number was used before.
4. Open a pull request from `release` into `main`. After the merge, Jenkins makes a tag such as `v1.1.0` and updates the live shop. It stops if the change did not come through `release`.

Use merge commits, not squash, between these three branches. Jenkins only works while that computer is on; it catches up when it starts again.
To undo a release, open the live shop in Render, choose an earlier deploy and press Rollback.

## Deploy free on Render

1. Push this folder to a GitHub repository. The CI workflow tests the code, builds the Docker image and checks that it starts.
2. In [Render](https://dashboard.render.com), choose New, then Blueprint, and pick the repository. It reads `render.yaml` and makes two shops: the live one and a test one.
3. Enter the store domain and token when asked, or leave them blank for demo mode.
4. For each shop, copy the **Deploy Hook** from its Settings page into Jenkins as a credential of the kind "Secret text", with the ID `render-live` or `render-test`. Anyone with this address can start an update, so keep it out of Git and chats.

Later merges deploy after Jenkins has tested them. Both shops share Render's 750 free hours a month. Free services sleep after 15 minutes without visits, and the next visit takes about a minute to load.

## Settings

| Variable | Meaning |
| --- | --- |
| `SHOPIFY_STORE_DOMAIN` | `your-store.myshopify.com`. Empty means demo mode. |
| `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` | Private Storefront API token |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay test keys, used only in demo mode |
| `STORE_NAME` | Name shown in the header |
| `SHOPIFY_COUNTRY` | Two-letter country used for prices, default `IN` |
| `SHOPIFY_API_VERSION` | Default `2026-10` |

## Where things are

- `app/` pages and cart actions
- `components/` product grid, product form, cart lines, product photos
- `lib/store.ts` chooses between Shopify (`lib/shopify.ts`) and demo data (`lib/demo.ts`)
- `app/globals.css` colours, type and layout
- `tests/` checks queries against Shopify's published schema, plus cart and pricing logic

## Demo photos

Free to use under the [Unsplash License](https://unsplash.com/license), and loaded from Unsplash:
[Brass oil lamp](https://unsplash.com/photos/7tzPYzbCQtM), [Steel canister](https://unsplash.com/photos/T9qSu6HHg5U), [Enamel mug](https://unsplash.com/photos/53n9_7mMn9M), [Terracotta planter](https://unsplash.com/photos/nvo7jmzDDew), Cotton cushion cover ([1](https://unsplash.com/photos/zTY9OwAfOrg), [2](https://unsplash.com/photos/rf3u4jac6go), [3](https://unsplash.com/photos/UC2M_SdOUUA)), [Seagrass basket](https://unsplash.com/photos/23AaleTpDz0), [Silent wall clock](https://unsplash.com/photos/L0xOtAnv94Y), [Copper kettle](https://unsplash.com/photos/4Rp6DxlDaCQ).
The close-ups are cut from the same photos. They are stand-ins. Replace them with photos of your own products before selling anything.

Orders, refunds, stock, discounts and customer emails are managed in Shopify admin.
