# FuelStation360 frontend

Requires Node.js 24 and npm. Run `npm ci` to install dependencies and `npm start` to serve the app at `http://127.0.0.1:4200`.

Start the Spring Boot backend separately on port 8080. The Angular development proxy forwards `/api` requests to it. The connection screen reports the API and PostgreSQL status.

Run `npm run build` to produce the frontend bundle.
