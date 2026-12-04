import json
import os
import struct
import sys
import urllib.request
import zlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PWA_DIR = ROOT if (ROOT / 'index.html').exists() else (ROOT / 'pwa')
VENDOR_DIR = PWA_DIR / 'vendor'
DATA_DIR = PWA_DIR / 'data'

STOCKFISH_CANDIDATES = [
    (
        'single',
        'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js',
        'stockfish.js',
    ),
    (
        'single',
        'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js',
        'stockfish.js',
    ),
    (
        'single',
        'https://unpkg.com/stockfish.js@10.0.2/stockfish.js',
        'stockfish.js',
    ),
]


def _png_chunk(tag: bytes, data: bytes) -> bytes:
    return (
        struct.pack('!I', len(data))
        + tag
        + data
        + struct.pack('!I', zlib.crc32(tag + data) & 0xFFFFFFFF)
    )


def _write_png_icon(path: Path, size: int) -> None:
    # Рисуем аккуратную зелёную иконку Бегемота со стилизованным щитом/силуэтом коня без сторонних библиотек
    rows = []
    bg_r, bg_g, bg_b = 46, 111, 64
    bg2_r, bg2_g, bg2_b = 34, 84, 48
    fg_r, fg_g, fg_b = 246, 243, 234
    acc_r, acc_g, acc_b = 229, 200, 146

    pad = size * 0.08
    rad = size * 0.20

    for y in range(size):
        row = bytearray([0])
        ny = y / size
        for x in range(size):
            nx = x / size
            # Скруглённый квадрат (внутри иконки — полная заливка для iOS, лёгкий градиент)
            dx = max(pad - x, 0.0, x - (size - 1 - pad))
            dy = max(pad - y, 0.0, y - (size - 1 - pad))
            in_card = (dx * dx + dy * dy) <= (rad * rad)

            t = 0.6 * ny + 0.4 * nx
            r = int(bg_r * (1 - t) + bg2_r * t)
            g = int(bg_g * (1 - t) + bg2_g * t)
            b = int(bg_b * (1 - t) + bg2_b * t)
            a = 255

            if not in_card:
                r, g, b = 30, 74, 42

            # Клетчатая рамка внизу + силуэт панциря Бегемота (дуга + корона из 3 башенок)
            cx, cy = nx - 0.5, ny - 0.56
            in_dome = (cx * cx) / (0.28 * 0.28) + (cy * cy) / (0.19 * 0.19) <= 1.0 and ny <= 0.64
            in_base = (0.22 <= nx <= 0.78) and (0.64 <= ny <= 0.75)
            in_trim = (0.24 <= nx <= 0.76) and (0.76 <= ny <= 0.80)

            # Ушки / башенки сверху панциря
            ear_l = ((nx - 0.34) ** 2 + (ny - 0.40) ** 2) <= (0.055 ** 2)
            ear_r = ((nx - 0.66) ** 2 + (ny - 0.40) ** 2) <= (0.055 ** 2)
            crown_m = ((nx - 0.50) ** 2 + (ny - 0.32) ** 2) <= (0.065 ** 2)

            # Глазки / акцентные точки
            eye_l = ((nx - 0.40) ** 2 + (ny - 0.52) ** 2) <= (0.024 ** 2)
            eye_r = ((nx - 0.60) ** 2 + (ny - 0.52) ** 2) <= (0.024 ** 2)

            if in_dome or in_base or ear_l or ear_r or crown_m:
                r, g, b = fg_r, fg_g, fg_b
            if in_trim:
                r, g, b = acc_r, acc_g, acc_b
            if eye_l or eye_r:
                r, g, b = bg2_r, bg2_g, bg2_b

            row.extend((r, g, b, a))
        rows.append(bytes(row))

    raw = b''.join(rows)
    ihdr = struct.pack('!IIBBBBB', size, size, 8, 6, 0, 0, 0)
    png = (
        b'\x89PNG\r\n\x1a\n'
        + _png_chunk(b'IHDR', ihdr)
        + _png_chunk(b'IDAT', zlib.compress(raw, 9))
        + _png_chunk(b'IEND', b'')
    )
    path.write_bytes(png)


def ensure_caches_and_export() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    open_cache_path = ROOT / 'hippo_clusters_cache.json'
    mid_cache_path = ROOT / 'hippo_mid_clusters_cache.json'

    if (DATA_DIR / 'clusters_data.js').exists() and (not open_cache_path.exists() or not mid_cache_path.exists()):
        print('[+] Готовый data/clusters_data.js уже на месте — старые генераторы не требуются.')
        return

    if not open_cache_path.exists():
        print('[*] Кэш дебюта не найден — генерируем через hippo_trainer.py...')
        import hippo_trainer

        sf = hippo_trainer.ensure_stockfish()
        sess = hippo_trainer.TrainerSession(sf)
        sess.close()

    if not mid_cache_path.exists():
        print('[*] Кэш миттельшпиля не найден — генерируем через hippo_middlegame_trainer.py...')
        import hippo_middlegame_trainer

        sf = hippo_middlegame_trainer.ensure_stockfish()
        sess = hippo_middlegame_trainer.MiddlegameTrainerSession(sf)
        sess.close()

    open_data = json.loads(open_cache_path.read_text(encoding='utf-8'))
    mid_data = json.loads(mid_cache_path.read_text(encoding='utf-8'))

    payload = {
        'version': 1,
        'openingClusters': open_data.get('clusters', []),
        'openingVarStats': open_data.get('var_stats', {}),
        'midPositions': mid_data.get('positions', []),
        'midClusters': mid_data.get('clusters', []),
    }
    out_js = DATA_DIR / 'clusters_data.js'
    out_js.write_text(
        'window.HIPPO_PREBAKED_DATA = '
        + json.dumps(payload, ensure_ascii=False)
        + ';\n',
        encoding='utf-8',
    )
    print(
        f'[+] Экспортировано в {out_js.relative_to(ROOT)}: '
        f'{len(payload["openingClusters"])} кластеров дебюта, '
        f'{len(payload["midPositions"])} позиций и {len(payload["midClusters"])} кластеров миттельшпиля.'
    )


def download_stockfish() -> None:
    VENDOR_DIR.mkdir(parents=True, exist_ok=True)
    target = VENDOR_DIR / 'stockfish.js'
    assets_json = VENDOR_DIR / 'assets.json'

    if target.exists() and target.stat().st_size > 200_000:
        print(f'[+] Локальный Stockfish уже есть: {target.relative_to(ROOT)}')
        assets_json.write_text(
            json.dumps({'entry': './vendor/stockfish.js', 'files': ['./vendor/stockfish.js']}, indent=2),
            encoding='utf-8',
        )
        return

    for _, url, fname in STOCKFISH_CANDIDATES:
        try:
            print(f'[*] Скачиваем браузерный Stockfish: {url}')
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=30) as resp:
                blob = resp.read()
            if len(blob) > 200_000:
                out_file = VENDOR_DIR / fname
                out_file.write_bytes(blob)
                assets_json.write_text(
                    json.dumps({'entry': f'./vendor/{fname}', 'files': [f'./vendor/{fname}']}, indent=2),
                    encoding='utf-8',
                )
                print(f'[+] Скачан локальный Stockfish ({len(blob) // 1024} КБ) -> {out_file.relative_to(ROOT)}')
                return
        except Exception as exc:
            print(f'[!] Не удалось скачать с {url}: {exc}')

    print('[!] Не удалось скачать Stockfish локально — PWA будет использовать резервный CDN-фоллбэк.')
    assets_json.write_text(json.dumps({'entry': '', 'files': []}, indent=2), encoding='utf-8')


def generate_icons() -> None:
    for fname, sz in [('icon-192.png', 192), ('icon-512.png', 512), ('apple-touch-icon.png', 180)]:
        _write_png_icon(PWA_DIR / fname, sz)
    print('[+] Сгенерированы PNG-иконки для iOS и PWA (180, 192, 512 px).')


class _LocalPWAServer(ThreadingHTTPServer):
    request_queue_size = 64
    daemon_threads = True


def serve_local(port: int = 8080) -> None:
    os.chdir(PWA_DIR)
    server = _LocalPWAServer(('0.0.0.0', port), SimpleHTTPRequestHandler)
    print(f'[+] Локальный предпросмотр PWA запущен: http://127.0.0.1:{port}/')
    print('[+] Для остановки нажмите Ctrl+C.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\n[+] Сервер остановлен.')
    finally:
        server.server_close()


def main() -> None:
    ensure_caches_and_export()
    if '--no-download' not in sys.argv:
        download_stockfish()
    generate_icons()
    print('\n[+] Папка pwa/ полностью готова!')
    print('[+] Следующий шаг: залейте содержимое папки pwa/ на GitHub Pages (подробно в pwa/README_IPHONE.md).')
    if '--serve' in sys.argv:
        serve_local()


if __name__ == '__main__':
    main()
