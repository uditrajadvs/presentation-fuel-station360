# FuelStation360 frontend

Requires Node.js 24 and npm. Run `npm ci` to install dependencies and `npm start` to serve the app at `http://127.0.0.1:4200`.

Start the Spring Boot backend separately on port 8080. The Angular development proxy forwards `/api` requests to it. The landing page redirects to `/login`. Choose **Application Admin** to create dealer accounts or **Dealer / Manager** to sign in to `/workspace`. The workspace opens automatically when the account has one authorized pump and shows a picker when it has several. Password recovery starts at `/forgot-password` and emailed links open `/reset-password`. The backend status endpoint remains available at `/api/v1/status`.

Run `npm run build` to produce the frontend bundle.

The dealer workspace dashboard shows pump setup status and provides access to the pump profile. The dashboard also offers password changes. Application admins use their workspace to create dealer accounts. The Employees page shows the selected pump's read-only roster to its owner. Operations, Sales & Collections, Expenses, Inventory, Reports and Settings are lazy-loaded placeholders. Navigation labels and paths live in `src/app/workspace/workspace-pages.ts`.

Sign-in and password recovery live in `src/app/auth`. The workspace shell handles session restoration and navigation. Dealer creation, pump profiles, and account settings each own their form and submit logic under `src/app/workspace`. The shared API client attaches a fresh CSRF token to write requests.

The login photo is shipped as 480, 960, and 1440 pixel WebP variants. The browser selects a size using `srcset`. For deployment, serve the built frontend and its static WebP and SVG files through the same frontend CDN origin. Forward `/api/` to Spring Boot.

## Employee management

Under Employees, pump owners can choose **Add Employee** to set the employee's name, contact number, role, sign-in details and active status. Saving returns to the updated roster.

The roster's **Actions** column lets owners edit staff details, role and active status. Usernames and passwords are managed separately from staff profile edits.

Open **Business Setup → Roles & Permissions** to configure Manager, Cashier, Attendant and Other for the selected pump. Select individual permissions or a whole group. **Reset** restores the last saved selection for the current role. **Save Permissions** stores that role's choices for the upcoming Operations and Finance modules.

## Tank and nozzle configuration

Open **Business Setup → Tanks** (`/workspace/tanks`) for the combined dashboard. Tank cards show capacity, connected nozzle counts and nozzle IDs. **Dispensers & Nozzles** (`/workspace/dispensers-nozzles`) opens the focused equipment view with dispenser counts, the nozzle table and the tank-to-nozzle mapping.

Add or edit equipment in the same page. A nozzle can be saved with its dispenser unassigned. The source dropdown filters active tanks by fuel type and clears the selection when fuel changes. The nozzle status reflects whether its source tank is active. The compact layout keeps the nozzle table near the top on narrow screens.

## Opening balance setup

Open **Opening Balances** from the workspace sidebar. Choose an effective date and complete Cash & Bank Balances, Opening Fuel Stock, Supplier Advances, and Liabilities & Receivables. Review the totals and submit the snapshot for approval. A business owner can approve the completed snapshot and activate the pump. Central administrators can prepare and submit snapshots for their assigned pumps.

The wizard loads configured tanks and bank accounts, groups fuel totals by type, and keeps financial categories separate. **Save Draft** preserves partially entered figures. The submitted figures are read-only.

## Bank accounts

**Business Setup → Bank Accounts** lets pump owners add, edit, deactivate, and reactivate accounts. Enter and confirm the account number when adding an account. Edit can keep an existing number by leaving both number fields blank, and lists and details show only the masked ending. Active accounts appear in **Opening Balances → Cash & Bank Balances**. Changes to the active account list require a review of that step in a draft.

## OMC / Supplier

Open **Business Setup → OMC / Supplier** to manage the primary OMC and optional suppliers. The side panel supports contact details, GSTIN, address, and active status. Other suppliers also have a category and can be deactivated or reactivated. Supplier Advances uses the active primary OMC. Submitted and approved balances keep the supplier name recorded when submitted.

## Next development

The roadmap puts Expense Entry next. A configured pump requires opening balance approval before operational activation.
