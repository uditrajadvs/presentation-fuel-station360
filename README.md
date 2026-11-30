# FuelStation360 frontend

Requires Node.js 24 and npm. Run `npm ci` to install dependencies and `npm start` to serve the app at `http://127.0.0.1:4200`.

Start the Spring Boot backend separately on port 8080. The Angular development proxy forwards `/api` requests to it. The landing page redirects to `/login`. Choose **Application Admin** to create dealer accounts or **Dealer / Manager** to sign in to `/workspace`. The workspace opens automatically when the account has one authorized pump and shows a picker when it has several. Password recovery starts at `/forgot-password` and emailed links open `/reset-password`. The backend status endpoint remains available at `/api/v1/status`.

Run `npm run build` to produce the frontend bundle.

The dealer workspace dashboard shows pump setup status and provides access to the pump profile. The dashboard also offers password changes. Application admins use their workspace to create dealer accounts. Operations, Sales & Collections, Expenses, Inventory, Reports, Employees and Settings are lazy-loaded placeholders. Navigation labels and paths live in `src/app/workspace/workspace-pages.ts`.

Sign-in and password recovery live in `src/app/auth`. The workspace shell handles session restoration and navigation. Dealer creation, pump profiles, and account settings each own their form and submit logic under `src/app/workspace`. The shared API client attaches a fresh CSRF token to write requests.

The login photo is shipped as 480, 960, and 1440 pixel WebP variants. The browser selects a size using `srcset`. For deployment, serve the built frontend and its static WebP and SVG files through the same frontend CDN origin. Forward `/api/` to Spring Boot.

## Next development

Replace the Employees placeholder with a business-scoped roster and account management screens once the employee API and role permissions are defined. Follow with OMC, bank and fuel equipment setup, then opening balance entry and approval. A saved pump profile is configured and requires opening balance approval before operational activation.
