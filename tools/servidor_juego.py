"""Servidor estático del juego (carpeta game/) en 127.0.0.1:8765 sin caché: al recargar siempre se ven los últimos cambios."""
import http.server, functools, os
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "game")
class SinCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(SinCache, directory=RAIZ)).serve_forever()
