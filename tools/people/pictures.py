"""The pictures of the heads: python3 tools/people/pictures.py. skin-?.webp (colour as a multiple of the tone), brows.webp (brows and lashes, alpha only)"""
import glob, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import griddata
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = HERE + '/../../js/th/heads/files/'
PACK = os.path.expanduser(os.environ.get('MH', '~/thai/mh')) + '/pack/'
def cards():
    """brows and lashes on one sheet; cards.json says where each lies: box in its own picture, box in ours"""
    want = ['eyebrows/eyebrow001', 'eyebrows/eyebrow004', 'eyebrows/eyebrow005', 'eyebrows/eyebrow008', 'eyebrows/eyebrow010', 'eyebrows/eyebrow012', 'eyelashes/eyelashes01', 'eyelashes/eyelashes02']
    S = Image.new('L', (1024, 512)); box = {}
    for i, n in enumerate(want):
        a = np.array(Image.open(glob.glob(PACK + n + '/*0*.png')[0]).convert('RGBA')).astype(float); A = a[..., 3]
        im = Image.fromarray(A.astype('u1')); x, y = i % 4 * 256, i // 4 * 256
        S.paste(im.resize((252, 252), Image.LANCZOS), (x + 2, y + 2)); box[n] = [0, 0, 1, 1, (x + 2) / 1024, 1 - (y + 254) / 512, (x + 254) / 1024, 1 - (y + 2) / 512]
    S.save(OUT + 'brows.webp', quality=80); json.dump(box, open(HERE + '/cards.json', 'w'))
def skin(src, out, lips=.55, flat=.6, size=1024):
    from heads import UV, QC, T, TI, VI, MEAN
    im = np.array(Image.open(glob.glob(PACK + 'skins/' + src + '/*.png')[0]).convert('RGB')).astype(float) / 255; im = np.where(im > .04045, ((im + .055) / 1.055) ** 2.4, im / 12.92)
    n = size; H, W = im.shape[:2]; mapx = np.full((n, n), -1.); mapy = mapx.copy(); P3 = np.zeros((n, n, 3))
    yy, xx = np.mgrid[0:n, 0:n]
    for q in QC:  # every quad of the net, drawn from their picture into ours
        for t in (q[[0, 1, 2]], q[[0, 2, 3]]):
            a = UV[t] * n - .5; s = T[TI[t]]; x0, y0 = np.floor(a.min(0)).astype(int) - 1; x1, y1 = np.ceil(a.max(0)).astype(int) + 2; x0 = max(x0, 0); y0 = max(y0, 0)
            X, Y = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]; d = (a[1, 0] - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (a[1, 1] - a[0, 1])
            if abs(d) < 1e-9: continue
            v = ((X - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (Y - a[0, 1])) / d; w = ((a[1, 0] - a[0, 0]) * (Y - a[0, 1]) - (X - a[0, 0]) * (a[1, 1] - a[0, 1])) / d; u = 1 - v - w
            e = .001 + 0 * d; ok = (u > -e) & (v > -e) & (w > -e); k = lambda c: u[ok] * c[0] + v[ok] * c[1] + w[ok] * c[2]
            mapx[y0:y1, x0:x1][ok] = k(s[:, 0]) * W - .5; mapy[y0:y1, x0:x1][ok] = (1 - k(s[:, 1])) * H - .5
            p = MEAN[VI[t]]; P3[y0:y1, x0:x1][ok] = np.stack([k(p[:, i]) for i in range(3)], -1)
    hit = mapx >= 0; near = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True)
    C = np.stack([nd.map_coordinates(im[..., c], [mapy, mapx], order=1, mode='nearest') for c in range(3)], -1); C[~hit] = 0; P3f = P3[near[0], near[1]]; C = C[near[0], near[1]]
    x, y, z = P3f[..., 0], P3f[..., 1] - 1.612, P3f[..., 2]
    face = (z > .03) & (y < .055) & (y > -.09) & (np.abs(x) < .06) & hit
    mean = np.median(C[face], 0); L = np.log(np.maximum(C, 1e-3) / mean)
    # the scalp of the picture is shaved and brown: skin goes there, taken from the forehead; hair brings its own dark
    lum = L.mean(-1); high = L - nd.gaussian_filter(L, (9, 9, 0))
    front = np.interp(z, [-.09, -.02, .02, .05, .07, .1], [-.09, -.05, .028, .052, .058, .062]); scalp = np.clip((y - front) / .02 + .5, 0, 1) * hit
    back = np.clip((-.02 - z) / .02, 0, 1) * np.clip((y + .085) / .02, 0, 1); scalp = np.maximum(scalp, back)
    ear = np.clip((np.abs(x) - .066) / .006, 0, 1) * np.clip((.035 - y) / .01, 0, 1) * np.clip((y + .05) / .01, 0, 1) * np.clip((z + .045) / .01, 0, 1); scalp = np.clip(scalp - ear, 0, 1)
    low = nd.gaussian_filter(L, (40, 40, 0)); wide = nd.gaussian_filter(L, (14, 14, 0)); gray = low.mean(-1, keepdims=True)
    lip = np.clip((L[..., 0] - L[..., 1] - .22) / .2, 0, 1) * (np.abs(x) < .032) * (np.abs(y + .072) < .022) * (z > .05); lip = nd.gaussian_filter(lip, 1.5)
    D = L - low * flat - (wide - low) * .25 * (1 - lip[..., None])
    away = np.clip((np.abs(x) - .06) / .02, 0, 1)[..., None]; D = D - (nd.gaussian_filter(D, (25, 25, 0))) * away * .6
    D = D * (1 - lip[..., None] * (1 - lips))
    s = nd.gaussian_filter(scalp, 6)[..., None]; D = D * (1 - s) + (high * .35) * s
    chest = P3f[..., 1] < 1.44; D = np.where((chest & (yy > .795 * n))[..., None], D - nd.gaussian_filter(D, (30, 30, 0)), D)
    R = np.clip(np.exp(D) * .5, 0, 1); R = np.where(R > .0031308, 1.055 * R ** (1 / 2.4) - .055, R * 12.92)
    Image.fromarray(np.round(R * 255).astype('u1')).save(OUT + out + '.webp', quality=82, method=6); print(out, mean.round(3), os.path.getsize(OUT + out + '.webp'))
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); cards()
    from multiprocessing import Pool
    with Pool(2) as p: p.starmap(skin, [('young_asian_male', 'skin-m', .5), ('young_asian_female', 'skin-f', .6)])
