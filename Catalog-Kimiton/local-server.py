#!/usr/bin/env python3
"""Local preview server for the Kimiton catalog.

Serves the site on http://localhost:8000 and lets the dashboard (admin/)
save catalog data and product images back into this folder.
It listens on 127.0.0.1 only, so other computers on the network cannot reach it.
"""
import base64
import json
import os
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8000
MAX_BODY = 25 * 1024 * 1024
IMAGE_NAME = re.compile(r'^[a-z0-9][a-z0-9._-]{0,80}\.(png|jpe?g|webp|gif|svg)$')


def write_items(relative_path, items):
    """Write {"items": [...]} atomically so a crash never leaves a half-written file."""
    path = os.path.join(ROOT, relative_path)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump({'items': items}, f, ensure_ascii=False, indent=2)
        f.write('\n')
    os.replace(tmp, path)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, fmt, *args):
        pass  # keep the terminal quiet; errors still show below

    def reply(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get('Content-Length', 0))
        if length <= 0 or length > MAX_BODY:
            raise ValueError('request body is missing or too large')
        return json.loads(self.rfile.read(length).decode('utf-8'))

    def do_POST(self):
        if self.path == '/api/save':
            return self.handle_save()
        if self.path == '/api/image':
            return self.handle_image()
        self.send_error(404)

    def handle_save(self):
        try:
            data = self.read_json()
            categories = data['categories']
            products = data['products']
            if not isinstance(categories, list) or not isinstance(products, list):
                raise ValueError('categories and products must be lists')
            for c in categories:
                if not c.get('id') or not c.get('en') or not c.get('ar'):
                    raise ValueError('every category needs id, en and ar')
            for p in products:
                if not p.get('code') or not p.get('categoryId'):
                    raise ValueError('every product needs code and categoryId')
                for img in p.get('images', []):
                    img.pop('dataUrl', None)  # images are saved separately, never in the JSON
        except Exception as error:
            return self.reply(400, {'ok': False, 'error': str(error)})

        write_items('data/categories.json', categories)
        write_items('data/products.json', products)
        self.reply(200, {'ok': True})

    def handle_image(self):
        try:
            data = self.read_json()
            name = data['name']
            if not IMAGE_NAME.match(name):
                raise ValueError('image file name must be simple, e.g. kettle-steel.png')
            header, encoded = data['dataUrl'].split(',', 1)
            if not header.startswith('data:image/'):
                raise ValueError('not an image')
            raw = base64.b64decode(encoded)
        except Exception as error:
            return self.reply(400, {'ok': False, 'error': str(error)})

        with open(os.path.join(ROOT, 'assets', name), 'wb') as f:
            f.write(raw)
        self.reply(200, {'ok': True, 'path': f'assets/{name}'})


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print(f'Kimiton catalog running at http://localhost:{PORT}')
    print('Close this window to stop.')
    server.serve_forever()
