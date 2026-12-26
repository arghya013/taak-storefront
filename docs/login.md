# Customer sign-in

Customers sign in on a login server, such as Keycloak. The shop never sees or stores a password. Without the settings below, sign-in is off and the shop works as before.

| Setting | What it is |
| --- | --- |
| `LOGIN_ISSUER` | The address of the login server's realm, as the browser sees it |
| `LOGIN_CLIENT_ID` | The name of the shop on the login server |
| `LOGIN_INTERNAL_URL` | Only when the shop runs in a container and the login server on the same computer: the realm's address as the container sees it |
| `SESSION_SECRET` | Any random text of 32 characters or more. Without it everyone is signed out when the shop restarts |

With the shop in Docker and SYNQRA's Keycloak on the same computer:

```
LOGIN_ISSUER=http://localhost:8180/realms/taak
LOGIN_CLIENT_ID=taak-shop
LOGIN_INTERNAL_URL=http://host.docker.internal:8180/realms/taak
```

The login server has to allow `/account/done` as return address and `/` as address after signing out.

Email addresses are not confirmed unless the login server does that. Tie anything private to the customer's `id`, never to the email address.
