# The Keycloak theme

Keycloak serves the sign-in, sign-up, password, two-step and passkey pages, the
account console and the account emails. The `echno` theme in
[`keycloak-theme/`](../keycloak-theme) gives them the app's look. It changes how
they look and read, never how signing in works.

It is only used where Keycloak handles sign-in.

## See it locally

This starts a separate Keycloak with a mail catcher. It shares nothing with the
backend's development stack.

```sh
export THEME_ADMIN_PASSWORD=<anything>
docker compose -f keycloak-theme/docker-compose.yml up -d
```

| What            | Where                                               |
| --------------- | --------------------------------------------------- |
| Sign-in page    | <http://localhost:8480/realms/echno-theme/account/> |
| Admin console   | <http://localhost:8480/admin/> (user `admin`)       |
| Emails it sends | <http://localhost:8426>                             |

Create an account from the sign-in page, then confirm it from the mail catcher.
To reach the other pages, give that user a required action in the admin console
(Users, then the user, then **Required user actions**).

Edits show on reload. To remove it all:

```sh
docker compose -f keycloak-theme/docker-compose.yml down -v
```

`THEME_KEYCLOAK_PORT` and `THEME_MAIL_PORT` change the ports.

## How it is built

It is a plain Keycloak theme on top of the stock ones, not Keycloakify. Keycloak
lets a theme rename the CSS class of every part of a page, so
`login/theme.properties` swaps its classes for ours and one stylesheet draws
them. No login template is copied. That matters on upgrades: copied templates
(and Keycloakify's rewritten ones) miss Keycloak's own fixes until someone
updates them by hand.

| Part                                | What it does                                                   |
| ----------------------------------- | -------------------------------------------------------------- |
| `login/theme.properties`            | Keycloak's class names mapped to ours                          |
| `login/resources/css/echno.css`     | The look of every login page                                   |
| `login/resources/js/appearance.js`  | Palette and light or dark mode                                 |
| `login/resources/js/enhance.js`     | Screen reader, keyboard and phone fixes; pages work without it |
| `*/messages/messages_en.properties` | Our wording. Other languages keep Keycloak's                   |
| `account/resources/css/echno.css`   | PatternFly variables for the account console                   |
| `email/html/template.ftl`           | The frame around every email, the only copied template         |

## Edit it

- **Colours, depth or logo:** change the app, then run `bun run keycloak:sync`.
  It copies the tokens from `app/globals.css` and the logos from `public/`.
- **Layout or wording:** edit the files above.
- **After any change to CSS or JS:** run `bun run keycloak:sync`. Browsers keep
  theme files for 30 days, and the sync gives changed files a new address.

Do not edit `tokens.css`. A test fails when the sync is out of date.

## Palette and mode

Keycloak is on another host and cannot read the app's palette cookie. The app
adds `echno_palette` and `echno_mode` to the sign-in request instead
([`sign-in-appearance.ts`](../lib/auth/sign-in-appearance.ts)). Keycloak ignores
them. The theme accepts only known names and remembers them in that browser.

Someone who did not come from the app gets Blueprint, and light or dark from
their device. A new palette has to be added to the list in `appearance.js`.

## Deploy it

1. Mount `keycloak-theme/echno` read-only at `/opt/keycloak/themes/echno` in the
   stock Keycloak image, and restart Keycloak. It caches themes until it
   restarts. Our deployment repo keeps a copy of the folder for this, so copy it
   across again after a change here.
2. In the realm, set the login, account and email themes to `echno` (**Realm
   settings**, then **Themes**), or `loginTheme`, `accountTheme` and `emailTheme`
   in the realm's JSON. The backend can set these at startup.

The order does not matter: a realm that names a theme the server does not have
gets the stock look. To undo, set the three themes back to empty.

Sign-up, terms and conditions, and two-step sign in stay as the realm has them.
The terms page shows Keycloak's placeholder until `termsText` is set in
`login/messages/messages_en.properties`.

## Upgrade Keycloak

1. Change the version in `keycloak-theme/docker-compose.yml`.
2. Compare `theme.properties` in the new `keycloak.v2` login theme with ours, and
   add any new class names.
3. Compare the new `base/email/html/template.ftl` with ours.
4. Start it locally and look at sign in, sign up, reset password and two-step
   setup.
5. Check the account console. It is the part most tied to a version, because it
   relies on PatternFly 5 class names.
