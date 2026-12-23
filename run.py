"""Install into the project, load the sample, build React, and run one local server."""
import argparse
from pathlib import Path
import hashlib
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import webbrowser

ROOT = Path(__file__).resolve().parent
FRONT = ROOT / "frontend"
ENV = ROOT / ".venv"
PYTHON = ENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def run(*args, cwd=ROOT):
    subprocess.run([str(arg) for arg in args], cwd=cwd, check=True)


def changed(stamp, files, action, force=False):
    digest = hashlib.sha256()
    for file in sorted(files):
        digest.update(file.relative_to(ROOT).as_posix().encode())
        digest.update(file.read_bytes())
    marker = ENV / stamp
    if force or not marker.exists() or marker.read_text() != digest.hexdigest():
        action()
        marker.write_text(digest.hexdigest())


def setup_frontend(rebuild):
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm or not shutil.which("node"):
        raise RuntimeError("Install Node.js 22.13+ or 24 LTS with npm, then reopen VS Code.")
    node = subprocess.check_output(["node", "-p", "process.versions.node"], text=True).strip()
    version = tuple(map(int, node.split(".")[:2]))
    if version < (22, 13):
        raise RuntimeError("Use Node.js 22.13+ or 24 LTS. Found " + node)
    manifests = [FRONT / "package.json", FRONT / "package-lock.json"]
    changed("node.lock", manifests, lambda: run(npm, "ci", "--no-audit", "--no-fund", cwd=FRONT),
            rebuild or not (FRONT / "node_modules" / "vite").exists())
    sources = [f for folder in ("src", "public") for f in (FRONT / folder).rglob("*") if f.is_file()]
    changed("web.lock", manifests + sources + [FRONT / "index.html", FRONT / "vite.config.js"],
            lambda: run(npm, "run", "build", cwd=FRONT),
            rebuild or not (FRONT / "dist" / "index.html").exists())


def configure_postgres():
    from getpass import getpass
    import psycopg2
    from psycopg2 import sql
    if not os.getenv("DB_PASSWORD"):
        os.environ["DB_PASSWORD"] = getpass("Local PostgreSQL password: ")
    target = os.getenv("DB_NAME", "ai_twin_demo")
    # Only create the default project database. Custom databases must already exist.
    if target != "ai_twin_demo":
        return
    conn = psycopg2.connect(dbname="postgres", user=os.getenv("DB_USER", "postgres"),
                            password=os.getenv("DB_PASSWORD"), host=os.getenv("DB_HOST", "localhost"),
                            port=int(os.getenv("DB_PORT", "5432")), connect_timeout=6)
    try:
        conn.autocommit = True
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (target,))
            if cur.fetchone() is None:
                cur.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(target)))
                print("Created ai_twin_demo.")
    finally:
        conn.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    db = parser.add_mutually_exclusive_group()
    db.add_argument("--postgres", action="store_true", help="Use PostgreSQL; create ai_twin_demo if missing")
    db.add_argument("--demo", action="store_true", help="Use local SQLite, even with a PostgreSQL .env")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--rebuild", action="store_true", help="Reinstall dependencies and rebuild")
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--setup-only", action="store_true", help="Prepare without starting the server")
    args = parser.parse_args()
    os.chdir(ROOT)
    if sys.version_info < (3, 11):
        raise RuntimeError("Use Python 3.11 to 3.14.")
    if not PYTHON.is_file():
        print("Creating a project virtual environment...", flush=True)
        run(sys.executable, "-m", "venv", ENV)
    if Path(sys.prefix).resolve() != ENV.resolve():
        raise SystemExit(subprocess.call([str(PYTHON), str(ROOT / "run.py"), *sys.argv[1:]]))

    def install(name):
        requirements = ROOT / "backend" / name
        changed(name + ".lock", [requirements],
                lambda: run(PYTHON, "-m", "pip", "install", "-r", requirements), args.rebuild)

    install("requirements.txt")
    from dotenv import load_dotenv
    load_dotenv(ROOT / "backend" / ".env")
    if args.postgres or args.demo:
        os.environ["SMARTCITY_DB"] = "postgres" if args.postgres else "sqlite"
    postgres = os.getenv("SMARTCITY_DB", "sqlite").lower() == "postgres"
    if postgres:
        install("requirements-postgres.txt")
    setup_frontend(args.rebuild)
    if postgres:
        configure_postgres()
    from backend.seed import initialize
    initialize()
    if args.setup_only:
        return
    import uvicorn
    from backend.main import app
    with socket.socket() as sock:
        try:
            sock.bind(("127.0.0.1", args.port))
        except OSError as exc:
            raise RuntimeError(f"Port {args.port} is busy. Try --port {args.port+1}") from exc
        port = sock.getsockname()[1]
        url = f"http://127.0.0.1:{port}/app/"
        print(f"Dashboard  {url}\nAPI docs   http://127.0.0.1:{port}/docs\nPress Ctrl+C to stop.", flush=True)
        server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port))

        def open_when_ready():
            for _ in range(100):
                if server.started:
                    webbrowser.open(url)
                    break
                time.sleep(0.1)

        if not args.no_browser:
            threading.Thread(target=open_when_ready, daemon=True).start()
        server.run(sockets=[sock])


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except Exception as exc:
        print(f"\nSetup stopped: {exc}\nSee README.md for troubleshooting.", file=sys.stderr)
        sys.exit(1)
