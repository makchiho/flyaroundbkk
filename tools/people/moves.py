"""Recorded movements out of Microsoft Rocketbox (MIT): python3 tools/people/moves.py -> js/th/humans/files/moves-m.bin, moves-f.bin"""
import glob, os, sys
import numpy as np
from humans import RB, OUT, WHO, File, small  # needs the Rocketbox files; movements for every figure: movements.py
from fbx import Scene, quat
# clip -> [recorded as, pictures a second, does it go round and round, longest seconds]
CLIPS = {'walk': ['walk_neutral', 20, 1], 'stroll': ['walk_slow_01', 20, 1], 'fastwalk': ['walk_fast_01', 20, 1], 'jog': ['run_slow_01', 30, 1], 'run': ['run_neutral', 30, 1], 'sprint': ['run_fast_01', 30, 1],
         'start': ['walk_start', 20, 0], 'stop': ['walk_stop', 20, 0], 'idle': ['idle_neutral_01', 10, 1, 10], 'idle2': ['idle_neutral_02', 10, 1, 10], 'breathe': ['idle_breathe_01', 10, 1, 8], 'wait': ['idle_waiting_01', 10, 1, 10], 'around': ['idle_look_around_01', 12, 0, 8],
         'sit': ['sit_chair_idle_neutral_01', 10, 1, 10], 'sitdown': ['sit_down_chair_01', 15, 0], 'standup': ['sit_stand_up_chair_01', 15, 0], 'talk': ['gestic_talk_neutral_01', 12, 1, 10], 'talk2': ['gestic_talk_relaxed_01', 12, 1, 10],
         'listen': ['gestic_listen_neutral_01', 10, 1, 10], 'nod': ['gestic_listen_accept_01', 12, 0, 6], 'wave': ['wave_01', 15, 0, 6], 'phone': ['cell_phone_talk_01', 10, 1, 10], 'text': ['cell_phone_textmessage', 10, 1, 10], 'umbrella': ['umbrella_idle_01', 8, 1, 8],
         'left': ['turn_left_90', 20, 0], 'right': ['turn_right_90', 20, 0], 'drink': ['drink_drinking', 12, 0, 8], 'photo': ['take_picture', 12, 0, 8], 'laugh': ['gestic_laugh_low', 12, 0, 6], 'cheer': ['cheer_01', 15, 0, 6], 'dance': ['dancing_neutral', 15, 1, 10]}
def rows(m): return np.array([quat(r) for r in m])
def pack(sex):
    who = 'man' if sex == 'm' else 'woman'; base = WHO[who]['from']; A = Scene(f"{RB}Avatars/{base}/Export/{base.split('/')[-1]}_facial.fbx")
    order = []; walk = lambda i: (order.append(i), [walk(k) for k in A.kids(i, 'Model') if A.obj[k][1][2] != 'Mesh']); [walk(i) for i in A.models if A.parent(i) is None and A.obj[i][1][2] != 'Mesh']
    names = [A.name[i] for i in order]; rest = np.array([A.local(i)[:3, 3] for i in order]); F = File(); C = {}
    for c, (f, fps, loop, *most) in CLIPS.items():
        g = glob.glob(f'{RB}Animations/*/{sex}_{f}.max.fbx')
        if not g: print('no', sex, f); continue
        M = Scene(g[0]).moves(30); n = len(M['Bip01'][0]); step = 30 / fps; secs = (n - 1) / 30; cut = most and secs > most[0] + .7
        k = np.arange(int(round((most[0] if cut else secs) * fps)) + 1); at = np.minimum(k * step, n - 1).astype(int) if step == int(step) else np.minimum(np.round(k * step), n - 1).astype(int)
        T = np.array([M[b][0][at] for b in names]); Q = np.array([rows(M[b][1][at]) for b in names])
        if cut and loop:  # what follows the cut runs into the beginning again
            m = int(.6 * fps); a2 = np.minimum((k[-1] + np.arange(m)) * step, n - 1).astype(int); w = np.linspace(1, 0, m); w = w * w * (3 - 2 * w)
            for b, q in enumerate(names):
                e = rows(M[q][1][a2]); s = np.sign((e * Q[b, :m]).sum(1, keepdims=True)); x = Q[b, :m] * (1 - w[:, None]) + e * s * w[:, None]; Q[b, :m] = x / np.linalg.norm(x, axis=1, keepdims=True); T[b, :m] = T[b, :m] * (1 - w[:, None]) + M[q][0][a2] * w[:, None]
        for b in range(len(names)):  # the short way round from picture to picture
            for i in range(1, len(k)):
                if (Q[b, i] * Q[b, i - 1]).sum() < 0: Q[b, i] *= -1
        go = T[0, -1] - T[0, 0]; D = T - rest[:, None]; turns = [b for b in range(len(names)) if np.abs(Q[b] - Q[b, :1]).max() > 2e-3]; shifts = [b for b in range(len(names)) if b and np.abs(D[b]).max() > .06]; still = [b for b in range(len(names)) if b not in turns]
        q16 = lambda a: np.round(a * 32767).astype('<i2')
        F.put(c + '.q', q16(Q[turns].transpose(1, 0, 2))); F.put(c + '.s', q16(Q[still, 0])); F.put(c + '.t', np.round(D[shifts].transpose(1, 0, 2) * 100).astype('<i2')); F.put(c + '.r', np.round(T[0] * 100).astype('<i2'))
        C[c] = dict(n=len(k), fps=fps, loop=loop, turns=turns, still=still, shifts=shifts, secs=round((len(k) - 1) / fps, 3), go=[round(float(x) / 100, 3) for x in go])
    F.head.update(sex=sex, bones=[small(x) for x in names], hip=round(float(rest[0, 1]) / 100, 4), clips=C); print(sex, F.save(OUT + f'moves-{sex}.bin'), {c: (v['secs'], v['go'], len(v['turns'])) for c, v in C.items()})
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(2) as p: p.map(pack, ['m', 'f'])
