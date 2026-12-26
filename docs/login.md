# Customer sign-in

Customers sign in on a login server, such as Keycloak. The shop never sees or stores a password. Without the settings below, sign-in is off and the shop works as before.

| Setting | What it is |
| --- | --- |
| `LOGIN_ISSUER` | The address of the login server's realm, as the browser sees it |
| `LOGIN_CLIENT_ID` | The name of the shop on the login server |
| `LOGIN_INTERNAL_URL` | Only when the shop runs in a container and the login server on the same computer: the realm's address as the container sees it |
| `SESSION_SECRET` | Any random text of 32 characters or more. Without it everyone is signed out when the shop restarts |

## On your own computer

`docker compose up -d --build` starts the shop and its own Keycloak, already connected through `compose.yaml`. There is nothing to fill in. To switch sign-in off, put `LOGIN_ISSUER=` in `.env`.

`login/realm.json` holds the rules, such as the password length, and `login/theme` holds the look. Keycloak reads the rules only when it has no realm called `taak` yet.

To see the accounts, make yourself an administrator once. It asks for a name and a password:

```
docker compose stop login
docker compose run --rm login bootstrap-admin user
docker compose up -d
```

Then open http://localhost:8181/admin/ and choose the realm `taak`.

This Keycloak runs in its development mode, which is fine on one computer and not for the live shop.

## Any login server

The login server has to allow `/account/done` as return address and `/` as address after signing out.

Email addresses are not confirmed unless the login server does that. Tie anything private to the customer's `id`, never to the email address.
