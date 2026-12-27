"""Reads binary FBX files: read(path) -> Scene with nodes, links, bones, meshes and movements. Only what the people of Microsoft Rocketbox need."""
import struct, zlib
import numpy as np
RAD = np.pi / 180; TICKS = 46186158000  # FBX counts time in this many parts of a second
def parse(path):
    b = open(path, 'rb').read(); v = struct.unpack_from('<I', b, 23)[0]; big = v >= 7500; fm, sz = ('<QQQB', 25) if big else ('<IIIB', 13)
    one = {'Y': '<h', 'C': '<?', 'I': '<i', 'F': '<f', 'D': '<d', 'L': '<q'}; many = {'f': '<f4', 'd': '<f8', 'l': '<i8', 'i': '<i4', 'b': '?'}
    def node(p):
        end, n, _, nl = struct.unpack_from(fm, b, p)
        if end == 0: return None, p + sz
        q = p + sz; name = b[q:q + nl].decode(); q += nl; pr = []; ch = []
        for _ in range(n):
            t = chr(b[q]); q += 1
            if t in one: pr.append(struct.unpack_from(one[t], b, q)[0]); q += struct.calcsize(one[t])
            elif t in many:
                _, packed, k = struct.unpack_from('<III', b, q); q += 12; d = b[q:q + k]; q += k; pr.append(np.frombuffer(zlib.decompress(d) if packed else d, many[t]))
            else:
                k = struct.unpack_from('<I', b, q)[0]; q += 4; d = b[q:q + k]; q += k; pr.append(d.decode('latin1') if t == 'S' else d)
        while q < end:
            c, q = node(q)
            if c is None: break
            ch.append(c)
        return (name, pr, ch), end
    p = 27; R = []
    while p < len(b) - 100:
        c, p = node(p)
        if c is None: break
        R.append(c)
    return R
def child(n, name): return next((c for c in n[2] if c[0] == name), None)
def props(n):
    p = child(n, 'Properties70'); return {c[1][0]: c[1][4:] for c in p[2]} if p else {}
def euler(e):
    x, y, z = np.asarray(e, float) * RAD; cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def quat(M):
    """rotation matrix -> x, y, z, w"""
    K = np.array([[M[0, 0] - M[1, 1] - M[2, 2], 0, 0, 0], [M[0, 1] + M[1, 0], M[1, 1] - M[0, 0] - M[2, 2], 0, 0], [M[0, 2] + M[2, 0], M[1, 2] + M[2, 1], M[2, 2] - M[0, 0] - M[1, 1], 0],
                  [M[2, 1] - M[1, 2], M[0, 2] - M[2, 0], M[1, 0] - M[0, 1], M[0, 0] + M[1, 1] + M[2, 2]]]) / 3
    w, v = np.linalg.eigh(K); q = v[:, -1]; return q if q[3] >= 0 else -q
class Scene:
    def __init__(s, path):
        R = {n[0]: n for n in parse(path)}; s.obj = {}; s.up = {}; s.down = {}
        for n in R['Objects'][2]: s.obj[n[1][0]] = n
        for c in R['Connections'][2]: k, a, b = c[1][:3]; s.up.setdefault(a, []).append((b, c[1][3] if len(c[1]) > 3 else None)); s.down.setdefault(b, []).append((a, c[1][3] if len(c[1]) > 3 else None))
        s.name = {i: n[1][1].split('\0')[0] for i, n in s.obj.items()}
        s.models = {i: n for i, n in s.obj.items() if n[0] == 'Model'}; s.unit = props(R['GlobalSettings']).get('UnitScaleFactor', [1])[0]; s.axes = props(R['GlobalSettings'])
    def kids(s, i, kind=None, sub=None): return [a for a, _ in s.down.get(i, []) if a in s.obj and (kind is None or s.obj[a][0] == kind) and (sub is None or s.obj[a][1][2] == sub)]
    def parent(s, i): return next((b for b, _ in s.up.get(i, []) if b in s.models), None)
    def local(s, i, t=None, r=None):
        p = props(s.obj[i]); M = np.eye(4); M[:3, 3] = p.get('Lcl Translation', [0, 0, 0]) if t is None else t
        M[:3, :3] = euler(p.get('PreRotation', [0, 0, 0])) @ euler(p.get('Lcl Rotation', [0, 0, 0]) if r is None else r); return M
    def world(s, i): q = s.parent(i); return s.local(i) if q is None else s.world(q) @ s.local(i)
    def moves(s, fps):
        """{bone: (translations, rotations as matrices)} at fps pictures a second, all of the first stack"""
        C = {}
        for i, n in s.obj.items():
            if n[0] != 'AnimationCurveNode': continue
            to = next(((b, p) for b, p in s.up.get(i, []) if b in s.models and p in ('Lcl Translation', 'Lcl Rotation')), None)
            if to:
                d = {p: float(v[0]) for p, v in props(n).items() if p[:2] == 'd|'}
                for a, p in s.down.get(i, []):
                    if a in s.obj and s.obj[a][0] == 'AnimationCurve': d[p] = (child(s.obj[a], 'KeyTime')[1][0] / TICKS, child(s.obj[a], 'KeyValueFloat')[1][0].astype(float))
                C[to] = d
        T = [k[0] for d in C.values() for k in d.values() if isinstance(k, tuple)]; a = min(k.min() for k in T); b = max(k.max() for k in T); n = int(round((b - a) * fps)) + 1; t = a + np.arange(n) / fps; out = {}
        for i in s.models:
            p = props(s.obj[i])
            def curve(what):
                base = [float(x) for x in p.get(what, [0, 0, 0])]; d = C.get((i, what), {}); o = np.zeros((n, 3))
                for e, k in enumerate('XYZ'):
                    q = d.get('d|' + k, base[e]); 
                    o[:, e] = (np.interp(t, q[0], np.unwrap(q[1] * RAD) / RAD if what == 'Lcl Rotation' else q[1])) if isinstance(q, tuple) else q
                return o
            P = euler(p.get('PreRotation', [0, 0, 0])); out[s.name[i]] = (curve('Lcl Translation'), np.array([P @ euler(r) for r in curve('Lcl Rotation')]))
        return out
