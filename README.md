[# AI Twin · Bengaluru Smart City

Explore 1,000 time-stamped observations from five Bengaluru zones, inspect traffic on a map, and classify traffic density from seven inputs. The included CSV spans 1–11 January 2026. This is a local analytics project using a fixed sample. Its provenance has not been verified as official sensor data.

## Start on Windows

1. Extract the entire ZIP. Open the **SmartCity** folder containing `run.py` in VS Code.
2. Have Python 3.11–3.14 and Node.js 22.13+ with npm installed. Python 3.12 or 3.13 and Node.js 24 LTS are good choices. Check with `python --version`, `node --version` and `npm --version`. The first setup needs internet access to PyPI and npm.
3. For a quick demo, double-click **Start.cmd** or run this in the VS Code terminal, including Git Bash.

```bash
python run.py --demo
```

If Windows uses the Python launcher, replace `python` with `py -3`. The launcher creates a project-local .venv, installs dependencies, builds React, creates the database table if needed, and imports the sample only into an empty table. It starts one local FastAPI process and opens the dashboard. Subsequent starts reuse the environment and build until the source files change.

- [Dashboard](http://127.0.0.1:8000/app/) — use the trailing slash
- [Swagger API explorer](http://127.0.0.1:8000/docs)
- [Database health](http://127.0.0.1:8000/health)

Keep the terminal open while using the app. Press **Ctrl+C** to stop. The demo stores data in `database/demo.sqlite3`. It does not require a separate database server.

## Run with PostgreSQL

Use this mode to demonstrate the PostgreSQL implementation. Start your local PostgreSQL service. Double-click **Start-PostgreSQL.cmd** or run the following from the project root.

```bash
python run.py --postgres
```

By default this connects to localhost on port 5432 as postgres. Enter that database user's password when prompted. The characters stay hidden. The launcher checks the local postgres maintenance database and creates **ai_twin_demo** if missing. It needs permission to create this database on first use. Open pgAdmin and refresh Databases to see it.

For a different port or a non-admin user, create an empty dedicated database owned by that user in pgAdmin. Copy `backend/.env.example` to `backend/.env`, edit DB_NAME, DB_USER, DB_HOST and DB_PORT, and leave DB_PASSWORD blank for the prompt. A custom database name must already exist. Never commit the .env file. Use a dedicated local database with the supplied schema. The loader skips any nonempty smart_city_data table and never resets it. Switching modes leaves each database intact.

Check **Settings → Data source** to confirm the selected engine and row count. Use the SQL in `database/queries.sql` in pgAdmin. The matching PostgreSQL DDL in `database/schema.sql` is included for reference. The launcher uses SQLAlchemy to create the table automatically.

## Try the dashboard

- **Overview** shows six metrics, hourly average speeds or vehicle counts, and a density breakdown. The map plots each observation using latitude and longitude. Select Very High to isolate 77 pink points. Click a point for its road, time, speed and weather. Map tiles require access to OpenStreetMap. If unavailable, the same points remain on a grid. Settings lets you turn tile loading off.
- **Traffic** accepts road ID fragments, weather and density. Try R-854, Clear and Medium together to find record 1. The summary follows the filters. The unfiltered sample contains 592 road IDs and an average speed of 52.56 km/h. Summed vehicle counts are observations and can include repeat vehicles.
- **Weather** combines condition, temperature and humidity filters. **Air quality** includes particulate readings and category filters. Water and energy show records flagged for leaks or outages. Flags count observations and may describe recurring events. Some source fields have no documented units and are shown as raw values.
- **Public safety** reports 2,303 crime incidents. The supplied data has no road accident field. Severity and risk flags are sample attributes, even for some rows with zero incidents.
- **AI prediction** accepts vehicle count, speed, hour, temperature, rainfall, weather and vehicle type. Try Rush hour bus and select Predict density. The first request trains the model locally. View the four class scores and expand evaluation details. Inputs outside the training ranges trigger a warning.
- **Settings** saves table size and tile preferences in the current browser.

## Implementation and model limits

React uses a hash router so refreshing a page works under /app/. The client fetches JSON from FastAPI. SQLAlchemy maps the 59 CSV columns to public.smart_city_data. PM2.5 maps to the Python attribute PM25. Pandas validates the CSV and prepares the training data. The API is read-only with respect to city observations. It is designed for local use without sign-in.

The scikit-learn pipeline passes through five numeric inputs, one-hot encodes two categorical inputs and fits a 150-tree Random Forest. It evaluates against the last 20% of rows in time order, then refits on all valid rows for inference. The process caches that model until restart. No external API key or model download is required.

The target is the density label for the provided conditions. This **does not forecast future congestion**. In this sample, vehicle counts alone reproduce every label at cutoffs of 199, 449 and 700. The displayed count-rule comparison was derived from the sample. It illustrates label dependence and is not an independent validation. High scores should not be advertised as real-world accuracy. A future forecasting task would need independent later outcomes and inputs available before the forecast time.

## Development and tests

After the first setup, run from the project root in Windows Git Bash.

```bash
.venv/Scripts/python.exe -m unittest discover -s tests -v
npm --prefix frontend run lint
npm --prefix frontend run build
```

The integration tests use a temporary SQLite database. For PowerShell, use `.\.venv\Scripts\python.exe` for the same test command. On Linux or macOS use `.venv/bin/python`. The Node dependencies and lockfile live entirely under frontend.

For live editing, run these commands in two terminals from the project root after setup. The Vite development server uses the API on port 8000.

```bash
# Terminal 1
python run.py --demo --no-browser
# Terminal 2
npm --prefix frontend run dev
```

Open http://localhost:5173/ for hot reload. Restart the Python process after editing backend code or changing the database. The start script also supports --setup-only, --no-browser, --port and --rebuild.

| Location | Purpose |
| --- | --- |
| run.py and the two .cmd files | Local setup and launch |
| backend/database.py, models.py, schemas.py | Database and API contracts |
| backend/seed.py and datasets/ | Validated CSV import and original data |
| backend/main.py and crud.py | Routes, filtering and aggregation |
| backend/prediction.py | Model training, assessment and inference |
| frontend/src/ | Pages, reusable charts, tables, Leaflet map and request handling |
| database/ | PostgreSQL schema and reporting examples |
| tests/ | API, import, data integrity and model tests |

## Troubleshooting

- **Port in use** — try `python run.py --demo --port 8001`, then open http://127.0.0.1:8001/app/. Use the same flag with --postgres if needed.
- **Dependencies or Vite binding missing** — use a supported Node version, ensure npm installs optional dependencies, and run `python run.py --demo --rebuild`. Do not reuse node_modules or a Python environment copied from another machine.
- **PostgreSQL authentication or permission error** — confirm the service is running, verify the host, port and role in pgAdmin, and use a dedicated database owned by that role. Use --demo to work independently of PostgreSQL.
- **Password prompt in Git Bash** — if hidden input is unavailable, use the VS Code PowerShell terminal or the PostgreSQL .cmd launcher.
- **A blank map background** — check Settings and internet access. Traffic points and the records table work without online tiles.
- **The data did not change after replacing the CSV** — the importer deliberately preserves existing rows. For a fresh import, point the project at a new dedicated database with the same schema. Keep the original sample for the included tests.
