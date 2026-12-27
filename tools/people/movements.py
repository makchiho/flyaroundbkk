"""One file of movements for every figure in the common pose: python3 tools/people/movements.py -> js/th/humans/files/moves-all-m.bin, moves-all-f.bin
walkB and runB came with the stylised figures (Grab3D, CC0 1.0; palms to the front); all others are recorded people: Microsoft Rocketbox (MIT, files/LICENSE.txt has to stay beside them)"""
import glob, os, sys
import numpy as np
import rigged as r
from stylized import NAMES, OUT
HOME = os.environ.get('THAI', os.path.expanduser('~/thai')); RB = HOME + '/rb/repo/Assets/'; G = HOME + '/styl/'
BODY = ['hips'] + [n for n in r.CHAIN if n != 'jaw' and n[:-1] not in ('eye', 'lid')]
# ours: recorded as, pictures a second, round and round, longest seconds
CLIPS = {'stand': ['idle_neutral_01', 10, 1, 8], 'stand2': ['idle_neutral_02', 10, 1, 8], 'stand3': ['idle_breathe_01', 10, 1, 6], 'wait': ['idle_waiting_01', 10, 1, 8], 'sit': ['sit_chair_idle_neutral_01', 10, 1, 8], 'sitdown': ['sit_down_chair_01', 15, 0], 'standup': ['sit_stand_up_chair_01', 15, 0],
         'talk': ['gestic_talk_neutral_01', 12, 1, 8], 'talk2': ['gestic_talk_relaxed_01', 12, 1, 8], 'listen': ['gestic_listen_neutral_01', 10, 1, 8], 'wave': ['wave_01', 15, 0, 6], 'phone': ['cell_phone_talk_01', 10, 1, 8], 'text': ['cell_phone_textmessage', 10, 1, 8], 'photo': ['take_picture', 12, 0, 8],
         'left': ['turn_left_90', 20, 0], 'right': ['turn_right_90', 20, 0], 'stroll': ['walk_slow_01', 20, 1], 'walk': ['walk_neutral', 20, 1], 'run': ['run_neutral', 30, 1], 'sprint': ['run_fast_01', 30, 1]}
def lean(names, P, R, much=22):
    """a recorded seat, bent forward; the hands are laid on the legs by js/th/humans/index.js, since everybody's legs are different"""
    a = np.radians(much); A = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    for i, n in enumerate(names):
        if n.rstrip('LR') in ('hips', 'thigh', 'shin', 'foot', 'toe'): continue
        P[i] = P[0] + (P[i] - P[0]) @ A.T
        if n not in ('head', 'neck'): R[i] = A @ R[i]
    return P, R
def source(path, given): o = r.ours(r.read(path)); n = r.common(o, r.prune(o, r.name_bones(o.names, given))); print(os.path.basename(path), 'hands rolled by', o.roll); return o, n
def pack(sex):
    body = source(RB + ('Avatars/Professions/Business_Male_02/Export/Business_Male_02_facial.fbx' if sex == 'm' else 'Avatars/Adults/Female_Adult_11/Export/Female_Adult_11_facial.fbx'), {}); own = source(G + ('man.glb' if sex == 'm' else 'woman.glb'), NAMES); want = {k + 'B': dict(of=own, take=k, fps=24, loop=1) for k in ('walk', 'run')}
    for c, (f, fps, loop, *most) in CLIPS.items():
        g = glob.glob(f'{RB}Animations/*/{sex}_{f}.max.fbx')
        if g: want[c] = dict(of=body, file=g[0], fps=fps, loop=loop, **({'most': most[0]} if most else {}))
        else: print('no', sex, f)
    want['sit2'] = dict(want['sit'], pose=lean)
    o, n = own; o2 = r.Person(); o2.clips = {}; keep = [n.index(b) for b in BODY]; order = []; up = {b: r.CHAIN.get(b) for b in BODY}; walk = lambda b: (order.append(b), [walk(k) for k in BODY if up[k] == b]); walk('hips'); o2.parents = [order.index(up[b]) if up[b] else -1 for b in order]; o2.L2 = r.local(o.B2[[n.index(b) for b in order]], o2.parents)
    q = r.moves(o2, order, OUT + f'moves-all-{sex}.bin', want, sex, shared=True); return sex, q
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(2) as p: [print(*x) for x in p.map(pack, ['m', 'f'])]
