#!/usr/bin/env python3
"""The server of the workshop: python3 serve.py [--samples] [--port 8800], in the folder that holds the checkouts (setup.sh starts it).

Like `python3 -m http.server`, and besides: what a page asks for under NAME/th/ and the samples do not have is fetched once from the test
page, which has the whole country, and kept in NAME/.work/th (git ignores it; delete it when you like). It only reads there, and nothing but th/.
--samples: only what is on the disk, as before. Tests in Node read the disk themselves and never come by here.
The two lists of what there is (land, map) come from the test page too, anew at every start: the samples' own name only the samples.
"""
import json, os, re, sys, threading, urllib.error, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FAR = 'https://flyaroundbkk-test.pk-code-pk.workers.dev/th/'
LISTS = {'land/index.json', 'map/index.json'}
NAME = re.compile(r'(?:[\w-]+/)*[\w-]+\.(?:png|webp|json)')
samples = '--samples' in sys.argv
port = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8800
guard, busy, fresh, none = threading.Lock(), {}, set(), set()
lines = threading.Semaphore(8)
count = {'fetched': 0, 'failed': 0}


def far(root, f):
    """The path of th/f of the checkout `root`, fetched if need be. None: not there either. Raises OSError when the test page does not answer"""
    kept = os.path.join(root, '.work', 'th', f)
    key = root + '|' + f
    with guard:
        if key in none:
            return None
        lock = busy.setdefault(key, threading.Lock())
    with lock:
        if os.path.exists(kept) and (f not in LISTS or key in fresh):
            return kept
        try:
            with lines, urllib.request.urlopen(urllib.request.Request(FAR + f, headers={'User-Agent': 'workshop'}), timeout=60) as r:
                body = r.read()
                size = r.headers.get('Content-Length')
                if size and int(size) != len(body):
                    raise OSError('cut off')
                if f.endswith('.json'):
                    json.loads(body)  # a page of words instead of the list is no list
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
            none.add(key)
            return None
        except (OSError, ValueError):
            if os.path.exists(kept):
                return kept  # the list of last time
            raise
        os.makedirs(os.path.dirname(kept), exist_ok=True)
        with open(kept + '.part', 'wb') as o:
            o.write(body)
        os.replace(kept + '.part', kept)
        fresh.add(key)
        count['fetched'] += 1
        return kept


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = self.path.split('?')[0].split('#')[0]
        if path == '/workshop':  # what kind of server is this?
            self.path = '/'
            body = json.dumps({'country': not samples, **count}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            from io import BytesIO

            return BytesIO(body)
        m = None if samples else re.fullmatch(r'/([\w-]+)/th/(.+)', path)
        if m and NAME.fullmatch(m[2]):
            root = os.path.realpath(os.path.join(self.directory, m[1]))
            here = os.path.join(root, 'th', m[2])
            if os.path.isdir(os.path.join(root, 'js')) and (m[2] in LISTS or not os.path.exists(here)):
                try:
                    found = far(root, m[2])
                except (OSError, ValueError) as e:
                    count['failed'] += 1
                    print('th/' + m[2], 'did not come:', e, file=sys.stderr, flush=True)
                    if not os.path.exists(here):
                        return self.send_error(502, 'the test page does not answer')
                    found = None
                if found:
                    self.found = found
        return super().send_head()

    found = None

    def translate_path(self, path):
        if self.found:
            f, self.found = self.found, None
            return f
        return super().translate_path(path)


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
