import json
import re
import shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

import ai_auditor
import ml_triage
import scanner

BASE_DIR = Path(__file__).resolve().parent
WORKSPACES_DIR = BASE_DIR / ".mizan_workspaces"


class MizanRequestHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json({"status": "online", "engine": "Mizan ANCS 3.1 Local Pipeline"})
            return

        if parsed.path.startswith("/api/pdf/"):
            project = re.sub(r"[^a-zA-Z0-9_-]", "_", parsed.path.split("/api/pdf/")[-1])
            pdf_path = BASE_DIR / f"Mizan_PreAudit_{project}.pdf"
            if pdf_path.exists():
                data = pdf_path.read_bytes()
                self.send_response(200)
                self._send_cors_headers()
                self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Disposition", f'attachment; filename="{pdf_path.name}"')
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return

        self._send_json({"error": "Endpoint introuvable"}, status=404)

    def do_POST(self):
        if self.path != "/api/audit":
            self._send_json({"error": "Endpoint introuvable"}, status=404)
            return

        try:
            content_length = int(self.headers.get("Content-Length", 0))
            raw_body = self.rfile.read(content_length).decode("utf-8")
            payload = json.loads(raw_body)

            raw_name = payload.get("project_name", "Projet_Audite")
            project_name = re.sub(r"[^a-zA-Z0-9_-]", "_", raw_name) or "Projet_Audite"
            files = payload.get("files", [])

            if not files:
                self._send_json({"error": "Aucun fichier .py, .js, .ts ou .env trouvé dans ce dossier."}, status=400)
                return

            project_dir = WORKSPACES_DIR / project_name
            if project_dir.exists():
                shutil.rmtree(project_dir)
            project_dir.mkdir(parents=True, exist_ok=True)

            for item in files:
                rel_path = Path(item["path"]).as_posix().lstrip("/")
                if ".." in Path(rel_path).parts:
                    continue
                dest = project_dir / rel_path
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_text(item.get("content", ""), encoding="utf-8")

            # Exécution complète du pipeline hybride Mizan en local
            scanner.run_scan(str(project_dir))
            ml_triage.run_ml_triage(BASE_DIR / "audit_result.json")
            ai_auditor.main()

            enriched_path = BASE_DIR / "enriched_audit_result.json"
            result = json.loads(enriched_path.read_text(encoding="utf-8"))
            print(f"[MIZAN SERVER] Audit terminé pour '{project_name}' ({len(files)} fichiers analysés)")
            self._send_json(result, status=200)

        except Exception as exc:
            print(f"[MIZAN SERVER] Erreur : {exc}")
            self._send_json({"error": str(exc)}, status=500)

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    WORKSPACES_DIR.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 8000), MizanRequestHandler)
    print("[MIZAN SERVER] API Locale Zero-Code-Egress active sur http://127.0.0.1:8000")
    server.serve_forever()