# Flenta Bank

Desktop frontend in React/TypeScript. New UI is TSX with CSS Modules, using the existing Auth, banking and localization infrastructure.

## Pages
- /: accounts, spending, quick actions and recent operations.
- /cards: virtual cards, protected requisites, freeze/close, payment channels and monthly limits.
- /transfers: own accounts, IBAN or card number, quote/confirmation, memo and saved recipients.
- /exchange: existing NBU-rate quotes and currency exchange.
- /savings: goals, deposits/withdrawals, round-ups, percentages and archive.
- /payments: sandbox mobile top-ups and loan repayment.
- /support: FAQ/search, persisted conversations and callback requests.
- /settings: editable display name, private photo, contact phone, preferences, MFA, sessions and read-only document identity.
- /notifications: owner-scoped in-app inbox.
- /admin, /admin/clients, /admin/clients/:id, /admin/transactions, /admin/kyc, /admin/notifications, /admin/support: staff workspace.

The backend freshly verifies app_metadata.role=admin; the cached frontend flag only controls navigation. Privileged actions show the exact client/account/action, ask for an audit reason and password, and retain the same idempotency key on an ambiguous retry. Legal identity comes from document snapshots; changing a display name does not alter it. MFA verification accepts the replacement server session and rejects late responses from an old session.

Customer banking remains KYC gated. Staff access is checked independently of their own customer KYC. No bypass/demo data is included in the production frontend. The optional local synthetic QA host is outside this repository.

## Run the Electron app

Start [Flenta_Backend](https://github.com/marrttao/Flenta_Backend) locally, then run these commands from the desktop checkout with Node.js 22.12+:

    npm ci
    npm run desktop:install
    npm run desktop

The desktop build precompiles the React renderer into `dist-electron`. Electron serves this bundle inside its own session at the logical origin `http://127.0.0.1:5191`. There is no listening HTTP server or Vite runtime. Requests under `/api/` go to `http://127.0.0.1:5080` by default. The default comes from `flenta.api` in `package.json`. Set the process environment variable `FLENTA_DESKTOP_API` before launch to use a different backend. Supply only an HTTPS origin or a local HTTP origin on 127.0.0.1 without credentials, paths, query strings or fragments. The browser setting VITE_API_BASE_URL does not control Electron.

Use the toolbar arrows, Alt+Left/Right on Windows or Command+[ and Command+] on macOS. The sandboxed preload exposes only back, forward and a subscription to history availability. Main checks the originating window, frame, URL and requested direction.

## Desktop releases

Run `npm ci` with Node 22.12+ on the target OS. Run `npm run desktop:install` for local source launches. Run `npm run typecheck`, `npm run lint` and `npm test` before packaging.

- Windows x64 — `npm run dist:win` produces the NSIS installer in `release/`. Without a Windows code signing certificate this build is unsigned.
- To build an installer for a deployed API, pass its address: `npm run dist:win -- -c.extraMetadata.flenta.api=https://api.example.com` (the same option works with `dist:mac`). Without it the installed app expects the API on this computer at `http://127.0.0.1:5080`.
- macOS — `npm run dist:mac` builds separate arm64 and x64 DMGs in `release/`. Use a Mac with Xcode command-line tools and an Apple Developer Program membership for distribution. Install a Developer ID Application certificate and private key in the signing keychain. Hardened runtime and JIT entitlements are configured in this project.
- For notarization, supply APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD and APPLE_TEAM_ID from the release environment. Never store signing secrets in the renderer or in Git. Electron Builder uses notarytool after signing when credentials are supplied. Check both builds with `codesign --verify --deep --strict --verbose=2 "Flenta.app"`, `xcrun stapler validate "Flenta.app"` and `spctl --assess --type execute --verbose "Flenta.app"` on macOS. Packaging does not publish artifacts.

The packaged application needs a running Flenta API with the current database migrations. The installer contains no server or test credentials.

The app uses a separate Electron profile. Finish Didit verification in your system browser or on your phone, then refresh the verification status in Flenta. Email links use the frontend URL configured by the backend. The commands above run the app from source.

## Run the renderer in a browser and verify

    npm ci
    npm run dev
    npm run typecheck
    npm run lint
    npm test
    npm run build

Set VITE_API_BASE_URL in the local environment to the backend origin. Secrets, server keys and passwords never belong in Vite variables. Backend setup, endpoint contracts and pending migrations are documented in the backend repository at docs/DESKTOP.md.

Banking operations use virtual sandbox funds. External card issuing, telco/loan delivery, browser push, email and SMS are not claimed. Support conversations refresh in the background without clearing a typed message. A statement exports the selected UTC date range (up to 10,000 rows), rather than the currently displayed page.

Design reference: [FLENTA · app Dekstop](https://www.figma.com/design/etI5H9Od4uSZFMfsw8538r/FLENTA?node-id=57-776). Existing assets/fonts/icon system are reused. Loading, unavailable, forbidden and empty states reflect backend responses; missing configuration does not silently produce sample clients or balances.
