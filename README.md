# FarmWise
Crop recommendation system. Front end in `public/`, Node.js back end in `server.js`.

## Run
1. Install Node.js 20.12 or newer.
2. `npm install`
3. Copy `.env.example` to `.env` and fill it in (for Gmail: host `smtp.gmail.com`, port 587, an App Password).
4. `npm start`, then open http://localhost:3000

## Deploy
GitHub Pages cannot run the back end. Deploy the repository to a Node host such as Render (build `npm install`, start `npm start`) and set the same variables there.

## Limits
Data is kept in `data.json`, which some hosts erase on restart. Use a database for real use. Sessions end when the server restarts.
