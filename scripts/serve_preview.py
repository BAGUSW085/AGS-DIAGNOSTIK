"""Pratinjau web JB420 di komputer ini, tanpa membuka akses jaringan bengkel."""
import argparse
import shutil
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / "web"


class LocalServer(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True
    allow_reuse_address = False


class Preview(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webp": "image/webp",
                      ".js": "text/javascript", ".woff2": "font/woff2"}

    def copyfile(self, source, outputfile):
        shutil.copyfileobj(source, outputfile, 16384)
        outputfile.flush()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        if len(args) >= 2 and str(args[1]).startswith(("4", "5")):
            super().log_message(fmt, *args)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=8765)
    cli.add_argument("--no-browser", action="store_true")
    args = cli.parse_args()
    if not (WEB/"index.html").is_file():
        cli.error("Ekstrak seluruh ZIP. Folder web harus ada di sebelah folder scripts.")
    try:
        server = LocalServer(("127.0.0.1", args.port), partial(Preview, directory=str(WEB)))
    except OSError as err:
        cli.error(f"Port {args.port} tidak tersedia ({err}). Tutup pratinjau lama atau pilih --port 8766.")
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"AGOS JB420 v4.0.0-m1.3.1\nBuka {url}", flush=True)
        print("Untuk uji offline, tunggu status Siap Offline. Tekan Ctrl+C untuk berhenti.", flush=True)
        if not args.no_browser:
            threading.Timer(0.5, webbrowser.open, args=[url]).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Pratinjau dihentikan.")


if __name__ == "__main__":
    main()
