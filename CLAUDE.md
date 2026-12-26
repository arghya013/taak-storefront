# Taak storefront

A demo online shop: Next.js 16 (App Router), React 19, TypeScript, plain CSS. Built as a demo and learning project.
README.md has the full setup steps.

## Modes

- **Demo mode** (current): `SHOPIFY_STORE_DOMAIN` is empty. Sample products come from `lib/demo.ts` and the cart lives in a cookie.
  - With Razorpay test keys in `.env`, checkout opens Razorpay's real payment window in test mode.
  - Without them, checkout shows a simple "goes through / declined" test page.
- **Live mode**: a Shopify domain is set. Products and cart use the Storefront API, and checkout redirects to Shopify.

## Commands

- `docker compose up --build`: build and run at http://localhost:3000. Code changes need `--build`.
- `npm run dev`: run with live reload (needs Node 22+ and `npm install`)
- `npm run typecheck`, `npm test`, `npm run build`: run all three before calling a change done

## Where things are

- `lib/store.ts`: the only data layer pages should import. It picks Shopify (`lib/shopify.ts`) or demo data.
- `lib/queries.ts`: Shopify GraphQL. `tests/queries.test.ts` checks it against the published schema.
- `lib/razorpay.ts`, `app/checkout/actions.ts`, `components/razorpay-button.tsx`: Razorpay test payments
- `app/globals.css`: all styles, with colours as variables at the top
- `Dockerfile`, `compose.yaml`, `render.yaml`, `.github/workflows/ci.yml`: container, hosting and CI

## Rules

- Changes go into `development`, then by pull request into `release`, then `main`. Never push to `main`. See "From change to live shop" in the README.
- Never print, commit or ask for the contents of `.env`. The user fills it in.
- Razorpay live keys are refused on purpose. Keep that check: the shop doesn't save orders.
- The server sets the payment amount and verifies Razorpay's signature against its own order ID. Never trust the browser for either.
- The add-to-cart form uses `onSubmit` with `startTransition` because React resets forms after an action, which showed the wrong option as chosen.

## Status on 24 December 2026

Done:
- The Docker image builds and the shop runs on the user's Windows 10 PC (Docker Desktop, WSL 2).
- Razorpay code is in place. It was tested against a simulated Razorpay only.

Not done yet:
1. Add Razorpay test keys to `.env`, rebuild, and pay with `success@razorpay` and `failure@razorpay`
2. Connect a Shopify dev store (never tested against a real store)
3. Push to GitHub and deploy on Render's free plan
4. Before any real sales without Shopify: save orders in a database and handle Razorpay webhooks

## Known limits

- Shopify dev stores have a password page that also blocks checkout. Enter the store password in the same browser first.
- Render's free plan sleeps after 15 idle minutes and takes about a minute to wake.
- This folder is the inner `taak-storefront`; unzipping made a second folder of the same name around it.
