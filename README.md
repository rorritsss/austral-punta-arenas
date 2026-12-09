# Austral — Punta Arenas

Juego de mundo abierto (vista desde arriba, tercera y primera persona) sobre el mapa real de Punta Arenas, Chile:
calles, edificios, relieve, Costanera, Casino Dreams, supermercados, Carabineros, peleas, tuning, carreras, celular
con viajes y trabajos, y gente con IA.

## Cómo jugar
1. Instala [Python 3](https://www.python.org/downloads/) (marca "Add to PATH").
2. Descarga este repositorio (botón verde **Code → Download ZIP**) y descomprímelo.
3. Doble clic en `abrir.bat` (Windows). Se abre el juego en el navegador (`http://127.0.0.1:8765`).
   En Mac/Linux: `python tools/servidor_juego.py` y abre esa dirección.

Controles: WASD caminar/manejar · F subir/bajar del auto · C cambiar cámara · M mapa con GPS · T celular ·
clic izquierdo pegar · Q bloquear · Tab objetos · clic derecho / E interactuar · H ayuda.

**Opcional — conversar con la gente usando IA:** en una terminal `ant auth login` (cuenta de Claude Console) o define
`ANTHROPIC_API_KEY`, instala `pip install anthropic` y abre el juego con `abrir.bat`. Sin eso responden frases simples.

Datos del mapa © OpenStreetMap contributors (ODbL) y Overture Maps. Personajes y animaciones: Quaternius (CC0).
Autos de prueba: Kenney (CC0). Juego original, sin relación con otras marcas o juegos.
