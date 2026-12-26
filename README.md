# Smart Agri Hub

Final-year student project: a website for farmers with crop and fertilizer suggestions, weather, a farm journal and more.

**Open the demo: https://thanush.app/smart-AgriHub/** (no account needed)

| | Public demo | Full version |
| --- | --- | --- |
| Runs | completely in the browser, without a server | with Docker Compose: website, API, database, model service |
| What you enter | stays in your browser, only the name of your town goes to the weather service; one button deletes it | is stored in MongoDB, behind a login |
| Crop and fertilizer | two trained models, calculated on your device | the same two models, calculated by the Python service |
| Weather | live from [Open-Meteo](https://open-meteo.com/) | live with a key for a weather service, otherwise sample values that are marked as such |
| Chat | a small fixed set of rules | the Gemini API with a key, otherwise the rules of the Python service |
| Shop | an example, nothing is ordered or paid | keeps orders in the database, takes no payment |
| Photo check | no | the Gemini API with a key, otherwise a rough guess from the colours |
| Live alerts, admin pages | no | yes |

The models learned from generated data, not from real farms. Please do not base real farming decisions on them.

## Full version

With Docker:

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

The website is then at `http://localhost:5173`, the description of the API at `http://localhost:5000/api-docs`.

Without Docker you need Node.js 22 or newer, Python 3.11 and a MongoDB. Start each part in a terminal of its own:

```bash
cd backend && cp .env.example .env && npm install && npm run dev
```

```bash
cd ml-service && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

```bash
cd frontend && npm install
VITE_API_URL=http://localhost:5000/api/v1 VITE_SOCKET_URL=http://localhost:5000 npm run dev
```

The port in the two addresses is the `PORT` in `backend/.env`.

## Browser version

A website that is built without `VITE_API_URL` needs no server. `frontend/src/demo/` then answers the requests of the pages.

```bash
cd frontend && npm install
npm run dev
SITE_FOLDER=smart-AgriHub npm run build
```

| Variable | Meaning |
| --- | --- |
| `VITE_API_URL` | Address of the API, such as `http://localhost:5000/api/v1`. Empty: browser version. |
| `VITE_SOCKET_URL` | Address for the live alerts of the full version, such as `http://localhost:5000`. |
| `SITE_FOLDER` | Folder of the website below its domain. Empty: the website is at the root. |

## Models and tests

`ml-service/scripts/train_models.py` trains the models, tests them on rows they have not seen and writes the accuracy that the
System Evaluation page shows. `ml-service/scripts/export_for_browser.py` then writes them as files for the browser version. Run both
in `ml-service`.

`npm test` in `frontend` checks the browser version and compares its two models with the answers of scikit-learn. `npm test` in
`backend` checks which websites may use the API, and its weather.

## Structure

```
frontend/      React, Vite, Tailwind CSS
backend/       Node.js, Express, MongoDB, Socket.IO
ml-service/    FastAPI, scikit-learn
docs/          architecture, API examples, security, roadmap
```

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0), places from [GeoNames](https://www.geonames.org/) (CC BY 4.0),
product pictures from [Unsplash](https://unsplash.com/).
