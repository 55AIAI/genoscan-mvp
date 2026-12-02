"""Local preview, including JavaScript module MIME type on Windows."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", 5084), partial(Handler, directory=str(args.directory.resolve()))) as server:
        print("GenoScan: http://127.0.0.1:5084", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
