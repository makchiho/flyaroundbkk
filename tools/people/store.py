"""The small files of js/th/humans: a line of json that says where each row of numbers lies, and the numbers"""
import json, os, struct
import numpy as np
class File:
    def __init__(s): s.head = {}; s.data = b''; s.at = {}
    def put(s, name, a): s.data += b'\0' * (-len(s.data) % 4); s.at[name] = [len(s.data), int(a.size), a.dtype.str[1:]]; s.data += a.tobytes()
    def save(s, path):
        h = json.dumps({**s.head, 'at': s.at}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        open(path, 'wb').write(b'HMAN' + struct.pack('<I', len(h)) + h + s.data); return os.path.getsize(path)
def i16(a, unit):
    q = np.round(np.asarray(a) / unit); assert np.abs(q).max(initial=0) < 32768, 'too large for two bytes'; return q.astype('<i2')
