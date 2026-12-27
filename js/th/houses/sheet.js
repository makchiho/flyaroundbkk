// The sheet of goods and small printed things that near houses use, painted on a canvas at start-up: 8 x 12 squares of 256 dots.
// Rows 0 to 4 are goods standing on shelves (material `goods` of mason.js, by column and row), rows 5 to 7 posters, plates and the faces
// of small machines (material `poster`, counted from 0 at the top left), rows 8 to 10 the names of guest
// houses, beach bars and public buildings, four to a square. Everything on them is invented.
import { FONTS, fit } from '../../mod/shopart.js';
import { BARS, NAMES, BOARDS, CALLED } from './names.js';
const N = 256,
  { TH, FAT, SOFT, PEN } = FONTS,
  dice = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 4294967296);
const box = (c, f, x, y, w, h) => ((c.fillStyle = f), c.fillRect(x, y, w, h));
const disc = (c, f, x, y, r, q = r) => ((c.fillStyle = f), c.beginPath(), c.ellipse(x, y, r, q, 0, 0, 7), c.fill());
const pick = (a, r) => a[Math.floor(r() * a.length)];
const shade = (c, x, y, w, h, a = 0.35) => {
  // darker towards both sides, as round things are
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(0.35, 'rgba(255,255,255,.16)');
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  box(c, g, x, y, w, h);
};
const BRIGHT = ['#c4201c', '#e8b21e', '#1d5fae', '#1e8a4c', '#e06a1c', '#7a2a86', '#e9e4d6', '#2b2d30', '#d64a7c', '#29a3b8'];
// ink that can be read on a colour of BRIGHT
const on = (col, dark = '#8c1510') => {
  const v = parseInt(col.slice(1), 16);
  return (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 > 165 ? dark : '#fff';
};
const back = (c, f = '#15110d') => box(c, f, 0, 0, N, N);
const label = (c, t, x, y, w, h, ink = '#fff', font = TH, o = {}) => ((c.fillStyle = ink), fit(c, t, font, x, y, w, h, o));
// a row of n things, each drawn by f(x, w, i) in its own width
const row = (n, f) => {
  for (let i = 0; i < n; i++) f((i * N) / n, N / n, i);
};
const twice = (r, n, f) => {
  // the same thing three or four times side by side, as shops do
  let i = 0;
  while (i < n) {
    const many = 2 + Math.floor(r() * 3),
      col = pick(BRIGHT, r),
      two = pick(BRIGHT, r),
      h = r();
    for (let k = 0; k < many && i < n; k++) f(i++, col, two, h);
  }
};
const packets = (c, r, n, hmin, hmax, f) => {
  back(c);
  twice(r, n, (i, a, b, q) => {
    const w = N / n,
      h = N * (hmin + (hmax - hmin) * q);
    f(i * w + 1, N - h, w - 2, h, a, b, q);
  });
};
const bottles = (c, r, n, tint) => {
  back(c);
  twice(r, n, (i, a, b, q) => {
    const w = N / n,
      x = i * w,
      h = N * (0.72 + 0.24 * q),
      y = N - h,
      body = tint ? pick(tint, () => q) : a;
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(x + 2, N);
    c.lineTo(x + 2, y + h * 0.4);
    c.quadraticCurveTo(x + w * 0.34, y + h * 0.28, x + w * 0.36, y + 8);
    c.lineTo(x + w * 0.64, y + 8);
    c.quadraticCurveTo(x + w * 0.66, y + h * 0.28, x + w - 2, y + h * 0.4);
    c.lineTo(x + w - 2, N);
    c.fill();
    box(c, b, x + w * 0.33, y, w * 0.34, 14);
    box(c, tint ? '#efe6cf' : b, x + 2, y + h * 0.52, w - 4, h * 0.3);
    box(c, a, x + 5, y + h * 0.58, w - 10, h * 0.09);
    shade(c, x + 1, y + h * 0.3, w - 2, h * 0.7);
  });
};
const cans = (c, r) => {
  back(c);
  for (const [y, h] of [
    [8, 118],
    [130, 126],
  ])
    // prettier-ignore
    twice(r, 8, (i, a, b) => {
      const w = N / 8,
        x = i * w;
      box(c, a, x + 1, y, w - 2, h);
      box(c, '#c9cccd', x + 1, y, w - 2, 6);
      box(c, '#c9cccd', x + 1, y + h - 6, w - 2, 6);
      disc(c, b, x + w / 2, y + h * 0.48, w * 0.34, h * 0.2);
      box(c, '#f3eedf', x + 4, y + h * 0.75, w - 8, 9);
      shade(c, x + 1, y, w - 2, h);
    });
};
const bags = (c, r) => {
  back(c);
  for (const y of [0, 128])
    twice(r, 5, (i, a, b, q) => {
      const w = N / 5,
        x = i * w,
        g = c.createLinearGradient(x, y, x + w, y + 128);
      g.addColorStop(0, a);
      g.addColorStop(0.5, b);
      g.addColorStop(1, a);
      box(c, g, x + 1, y + 10, w - 2, 117);
      box(c, 'rgba(255,255,255,.35)', x + 1, y + 10, w - 2, 5);
      label(c, ['กรอบ', 'อร่อย', 'ข้าวเกรียบ', 'ปลาเส้น'][Math.floor(q * 4)], x + 5, y + 26, w - 10, 30, '#fff', FAT, { weight: 400, stroke: 4, line: '#00000088' }); // prettier-ignore
      disc(c, '#f2d9a0', x + w / 2, y + 86, 16, 12);
      shade(c, x + 1, y + 10, w - 2, 117, 0.25);
    });
};
const jars = (c, r, fills, n = 5, lids = '#b3261c') => {
  back(c, '#2a1c12');
  for (const y of [0, 128])
    row(n, (x, w) => {
      const f = pick(fills, r);
      box(c, 'rgba(215,225,220,.35)', x + 3, y + 22, w - 6, 104);
      box(c, f, x + 6, y + 40, w - 12, 83);
      for (let i = 0; i < 60; i++) disc(c, i % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,240,210,.18)', x + 9 + r() * (w - 18), y + 43 + r() * 78, 2 + r() * 3); // prettier-ignore
      box(c, lids, x + 2, y + 8, w - 4, 17);
      box(c, 'rgba(255,255,255,.35)', x + 9, y + 26, 5, 96);
      box(c, '#f1ead6', x + 12, y + 72, w - 24, 22);
    });
};
const heap = (c, r, cols, size) => {
  // fruit in crates: two crates
  back(c, '#1c140c');
  for (const x0 of [0, 128]) {
    const col = pick(cols, r);
    box(c, '#2f5f8a', x0 + 2, 0, 124, N);
    box(c, '#1a120b', x0 + 9, 8, 110, 240);
    for (let y = 18; y < 244; y += size * 1.45)
      for (let x = 16 + ((y / size) % 2) * size * 0.4; x < 118; x += size * 1.7) {
        const q = [x0 + x + r() * 5, y + r() * 5, size];
        disc(c, 'rgba(0,0,0,.55)', q[0] + 2, q[1] + 3, size);
        disc(c, col, ...q);
        disc(c, 'rgba(255,255,255,.22)', q[0] - size * 0.3, q[1] - size * 0.35, size * 0.42);
        disc(c, 'rgba(0,0,0,.16)', q[0] + size * 0.3, q[1] + size * 0.4, size * 0.6);
      }
  }
};
const GOODS = [
  // ---- 0: groceries
  cans,
  (c, r) => bottles(c, r, 9, ['#3b1408', '#7a2a08', '#b8860b', '#4a0f0c', '#1c3a16']),
  bags,
  (c, r) => packets(c, r, 7, 0.55, 0.7, (x, y, w, h, a, b, q) => {
      box(c, a, x, y, w, h);
      box(c, b, x, y + h * 0.6, w, h * 0.12);
      disc(c, '#f0dca0', x + w / 2, y + h * 0.78, w * 0.32, h * 0.12);
      label(c, ['ต้มยำ', 'หมูสับ', 'เส้นใหญ่'][Math.floor(q * 3)], x + 3, y + 8, w - 6, h * 0.3, on(a), FAT, { weight: 400 });
    }), // prettier-ignore
  (c, r) => packets(c, r, 6, 0.6, 0.95, (x, y, w, h, a, b, q) => {
      box(c, a, x, y, w, h);
      disc(c, b, x + w / 2, y + h * 0.4, w * 0.4, h * 0.22);
      label(c, ['ขาว', 'หอม', 'สะอาด'][Math.floor(q * 3)], x + 5, y + h * 0.3, w - 10, h * 0.2, on(b), SOFT, { weight: 600 });
      box(c, 'rgba(255,255,255,.7)', x + 5, y + h * 0.75, w - 10, h * 0.1);
    }), // prettier-ignore
  (c, r) => {
    // the door of a drinks fridge: five shelves
    back(c, '#dfeaf0');
    for (let j = 0; j < 5; j++) {
      const y = j * 51;
      twice(r, 9, (i, a, b, q) => {
        const w = N / 9,
          x = i * w,
          h = 34 + q * 10;
        box(c, j > 2 ? a : ['#3b1206', '#c64a08', '#e8d9a0', '#2e7a3a'][Math.floor(q * 4)], x + 3, y + 47 - h, w - 6, h);
        box(c, b, x + 3, y + 47 - h * 0.62, w - 6, h * 0.32);
        box(c, '#e8e8e8', x + w * 0.3, y + 42 - h, w * 0.4, 6);
        shade(c, x + 2, y + 45 - h, w - 4, h + 2, 0.3);
      });
      box(c, '#8b9aa3', 0, y + 47, N, 4);
    }
  },
  (c, r) => {
    // sacks of rice, two layers
    back(c, '#3a3024');
    for (const y of [2, 130])
      row(2, (x, w) => {
        box(c, '#e5dcc3', x + 3, y, w - 6, 124);
        const k = pick(BRIGHT.slice(0, 6), r);
        box(c, k, x + 3, y + 14, w - 6, 18);
        box(c, k, x + 3, y + 96, w - 6, 12);
        label(c, 'ข้าวหอม', x + 16, y + 40, w - 32, 32, k, FAT, { weight: 400 });
        label(c, '๔๕ กก.', x + 34, y + 76, w - 68, 16, '#444');
        shade(c, x + 3, y, w - 6, 124, 0.28);
      });
  },
  (c, r) => {
    // crates of bottles from above
    back(c, '#7f1712');
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        disc(c, '#1c0c06', 22 + i * 42.5, 32 + j * 64, 17, 25);
        disc(c, r() < 0.8 ? '#d9d4c5' : '#3b1206', 22 + i * 42.5, 32 + j * 64, 8, 12);
      }
  },
  // ---- 1: chemist, phones, gold
  (c, r) => packets(c, r, 8, 0.4, 0.95, (x, y, w, h, a) => {
      box(c, '#f2f4f3', x, y, w, h);
      box(c, a, x, y, w, h * 0.28);
      box(c, a, x + 4, y + h * 0.5, w - 8, 5);
      box(c, '#9aa3a6', x + 4, y + h * 0.62, w - 12, 4);
      box(c, 'rgba(0,0,0,.2)', x + w - 4, y, 4, h);
    }), // prettier-ignore
  (c, r) => bottles(c, r, 11, ['#6b3410', '#f0efe8', '#e9e4d6', '#2f6f4a']),
  (c, r) => packets(c, r, 10, 0.45, 0.9, (x, y, w, h, a, b) => {
      box(c, b === '#2b2d30' ? '#f3dfe4' : '#f7f2ec', x + 3, y + 18, w - 6, h - 18);
      box(c, a, x + 6, y, w - 12, 20);
      box(c, a, x + 6, y + h * 0.55, w - 12, 10);
      shade(c, x + 3, y + 18, w - 6, h - 18, 0.25);
    }), // prettier-ignore
  (c, r) => {
    // phone cases on pegs
    back(c, '#e7e7e5');
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 32 + 3,
          y = j * 64 + 6;
        box(c, '#ffffff', x, y, 26, 54);
        box(c, pick(BRIGHT, r), x + 3, y + 10, 20, 40);
        disc(c, '#222', x + 9, y + 17, 4);
        box(c, '#888', x + 12, y - 2, 2, 8);
      }
  },
  (c, r) => {
    // phones lying in a glass counter
    back(c, '#f4f5f6');
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 42 + 8,
          y = j * 84 + 8,
          g = c.createLinearGradient(x, y, x + 28, y + 60);
        g.addColorStop(0, pick(BRIGHT, r));
        g.addColorStop(1, '#111827');
        box(c, '#15171a', x, y, 28, 58);
        box(c, g, x + 2, y + 3, 24, 52);
        box(c, '#ffe45c', x + 2, y + 62, 24, 10);
      }
  },
  (c, r) => {
    // cables, chargers and small packs on hooks
    back(c, '#d9dde0');
    for (let j = 0; j < 3; j++)
      row(7, (x, w) => {
        const y = j * 85 + 8,
          k = pick(BRIGHT, r);
        box(c, k, x + 3, y, w - 6, 20);
        box(c, '#f7f7f5', x + 3, y + 20, w - 6, 54);
        c.strokeStyle = r() < 0.5 ? '#222' : '#eee';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x + w / 2, y + 46, 10, 0, 6);
        c.stroke();
      });
  },
  (c, r) => {
    // gold chains on red velvet
    back(c, '#8c0d10');
    for (let i = 0; i < 9; i++) {
      const x = 14 + i * 28.5;
      for (const [q, w] of [
        [0, 3.5],
        [5, 2.5],
      ]) {
        // prettier-ignore
        c.strokeStyle = q ? '#ffe9a0' : '#d79a1e';
        c.lineWidth = w;
        c.setLineDash([4, 2]);
        c.beginPath();
        c.moveTo(x - 10, 4);
        c.bezierCurveTo(x - 10 + q, 150 + r() * 60, x + 10 - q, 150 + r() * 60, x + 10, 4);
        c.stroke();
      }
      c.setLineDash([]);
      disc(c, '#ffd35a', x, 176 + r() * 30, 6, 8);
    }
    box(c, '#f4c542', 0, 0, N, 8);
    box(c, '#5c0508', 0, 236, N, 20);
  },
  (c, r) => {
    // trays of rings and small bars
    back(c, '#7a0a0d');
    for (let j = 0; j < 4; j++) {
      box(c, '#a5151a', 5, j * 63 + 5, N - 10, 54);
      for (let i = 0; i < 10; i++) {
        const x = 19 + i * 24,
          y = j * 63 + 32;
        if (j % 2) box(c, '#f0bc3c', x - 8, y - 10, 16, 22);
        else {
          c.strokeStyle = r() < 0.7 ? '#ffcf4a' : '#e8e2d0';
          c.lineWidth = 4;
          c.beginPath();
          c.arc(x, y, 8, 0, 7);
          c.stroke();
        }
      }
    }
  },
  // ---- 2: hardware and motorcycles
  (c, r) => {
    back(c, '#b99a6b');
    for (let i = 0; i < 400; i++) disc(c, 'rgba(60,40,20,.5)', (i % 25) * 10.5 + 4, Math.floor(i / 25) * 16 + 6, 1.4);
    for (let j = 0; j < 3; j++)
      row(6, (x, w) => {
        const y = j * 85 + 6,
          k = Math.floor(r() * 4),
          a = pick(['#c4201c', '#e8b21e', '#1d5fae', '#2b2d30', '#e06a1c'], r);
        box(c, a, x + w / 2 - 5, y + 32, 10, 42);
        if (k === 0) box(c, '#8d9296', x + 6, y + 14, w - 12, 18);
        else if (k === 1) box(c, '#b9bec2', x + w / 2 - 3, y, 6, 34);
        else if (k === 2) {
          disc(c, '#a5abaf', x + w / 2, y + 18, 13);
          disc(c, '#b99a6b', x + w / 2, y + 12, 7);
        } else {
          box(c, '#b9bec2', x + w / 2 - 9, y, 6, 36);
          box(c, '#b9bec2', x + w / 2 + 3, y, 6, 36);
        }
      });
  },
  (c, r) => {
    back(c);
    for (const y of [2, 130])
      twice(r, 5, (i, a, b) => {
        const w = N / 5,
          x = i * w;
        box(c, '#d7dadb', x + 2, y, w - 4, 124);
        box(c, a, x + 2, y + 22, w - 4, 78);
        label(c, 'สี', x + 12, y + 34, w - 24, 34, on(a, '#1d5fae'), FAT, { weight: 400 });
        box(c, b, x + 2, y + 82, w - 4, 12);
        shade(c, x + 2, y, w - 4, 124);
      });
  },
  (c, r) => {
    back(c, '#3b4248');
    for (let j = 0; j < 8; j++)
      row(8, (x, w) => {
        box(c, r() < 0.8 ? '#6f8794' : '#c8a02a', x + 2, j * 32 + 2, w - 4, 28);
        box(c, '#e9e6da', x + 7, j * 32 + 7, w - 14, 9);
        disc(c, '#1d2226', x + w / 2, j * 32 + 23, 3);
      });
  },
  (c, r) => {
    back(c, '#2a2620');
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        const k = j < 2 ? pick(['#4f8fc0', '#3f7fb4', '#6aa3cc'], r) : pick(['#c9cbc8', '#e4e2d8'], r);
        disc(c, k, i * 32 + 16, j * 64 + 32, 15, 29);
        disc(c, '#14181b', i * 32 + 16, j * 64 + 32, 10, 21);
      }
  },
  (c, r) => packets(c, r, 6, 0.5, 0.8, (x, y, w, h, a) => {
      box(c, '#f5f2e6', x, y, w, h);
      box(c, a, x, y + h * 0.7, w, h * 0.3);
      disc(c, '#fff7c9', x + w / 2, y + h * 0.35, w * 0.28);
      disc(c, '#c9b23a', x + w / 2, y + h * 0.35, w * 0.16);
    }), // prettier-ignore
  (c, r) => {
    back(c, '#574a38');
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const k = pick(['#1c1c1e', '#c4201c', '#1d5fae', '#e8e4d8', '#2f8a4a', '#e8b21e'], r);
        for (const q of [30, 25, 20]) {
          c.strokeStyle = k;
          c.lineWidth = 4;
          c.beginPath();
          c.arc(i * 64 + 32, j * 85 + 42, q, 0, 7);
          c.stroke();
        }
        disc(c, '#2a241b', i * 64 + 32, j * 85 + 42, 14);
      }
  },
  (c, r) => bottles(c, r, 8, ['#c4201c', '#1d1f22', '#1d5fae', '#d9a520']),
  (c) => {
    back(c, '#0c0c0d');
    for (let j = 0; j < 5; j++) {
      box(c, '#232325', 6, j * 51 + 4, N - 12, 44);
      for (let x = 10; x < 244; x += 13) box(c, '#0d0d0e', x, j * 51 + 8, 5, 36);
      box(c, '#3a3a3d', 6, j * 51 + 23, N - 12, 4);
    }
  },
  // ---- 3: food stalls and cloth
  (c, r) => {
    // glass case of a noodle stall: ducks, red pork, balls of noodles, greens
    back(c, '#f6e6b8');
    box(c, '#e9efe9', 0, 0, N, 128);
    for (let i = 0; i < 4; i++) {
      box(c, '#777', i * 34 + 18, 0, 2, 20);
      disc(c, '#8a3510', i * 34 + 19, 62, 14, 40);
      disc(c, '#b7541c', i * 34 + 15, 54, 6, 24);
    }
    for (let i = 0; i < 4; i++) box(c, i % 2 ? '#9c2a16' : '#b5432a', 150 + i * 25, 12, 14, 86);
    box(c, '#c9cfcf', 0, 124, N, 8);
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i < 45 ? '#efd884' : '#f7f3e2';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(i < 45 ? 12 + ((i * 29) % 66) : 96 + ((i * 31) % 60), 158 + ((i * 17) % 80), 8 + r() * 8, r() * 6, r() * 6 + 3);
      c.stroke();
    }
    for (let i = 0; i < 60; i++) disc(c, ['#3f8a33', '#6aa84a', '#dfe8c8'][i % 3], 176 + r() * 72, 150 + r() * 96, 7, 4);
  },
  (c, r) => {
    back(c, '#2a2018');
    row(9, (x, w) => {
      const a = pick(BRIGHT, r),
        b = pick(BRIGHT, r);
      box(c, a, x + 1, 6, w - 2, 250);
      for (let y = 14; y < 250; y += 14) r() < 0.5 && disc(c, b, x + w / 2, y, 5, 4);
      shade(c, x + 1, 6, w - 2, 250);
    });
  },
  (c, r) => {
    back(c, '#4a4038');
    for (let j = 0; j < 9; j++)
      row(3, (x, w) => {
        box(c, pick([...BRIGHT, '#e8e4da', '#2f3f5f', '#8a8f94'], r), x + 4, j * 28 + 3, w - 8, 24);
        box(c, 'rgba(0,0,0,.3)', x + 4, j * 28 + 23, w - 8, 4);
      });
  },
  (c, r) => {
    back(c, '#3a332b');
    for (let j = 0; j < 5; j++)
      row(4, (x, w) => {
        box(c, pick(['#c9c4b8', '#d9762a', '#1d5fae', '#b3261c', '#e8e4da', '#2b2d30'], r), x + 3, j * 51 + 3, w - 6, 45);
        box(c, 'rgba(0,0,0,.25)', x + 3, j * 51 + 14, w - 6, 3);
        box(c, '#f4f0e4', x + 14, j * 51 + 22, w - 30, 16);
      });
  },
  (c, r) => jars(c, r, ['#8a5a2a', '#6b3a1c', '#c99a4a', '#3f4a22', '#a8622a', '#d9c08a'], 5, '#b3261c'),
  (c, r) => jars(c, r, ['#e84a5a', '#f2c93a', '#4ab86a', '#e8762a', '#f4f0e8', '#8a4ac0'], 4, '#2f6fb5'),
  (c, r) => heap(c, r, ['#e88a1c', '#e8b83a', '#c4301c', '#8ab83a', '#e8d24a'], 15),
  (c, r) => heap(c, r, ['#3f8a33', '#5a9a3a', '#b3261c', '#7a3f8a', '#d9d2b8'], 10),
  // ---- 4: household
  (c, r) => packets(c, r, 5, 0.8, 0.95, (x, y, w, h, a, b, q) => {
      box(c, a, x, y, w, h);
      disc(c, b, x + w / 2, y + h * 0.6, w * 0.4, h * 0.24);
      label(c, ['ดวงดี', 'บ้านสวน', 'รถซิ่ง', 'สุขภาพ'][Math.floor(q * 4)], x + 4, y + 6, w - 8, 26, '#fff', FAT, { weight: 400, stroke: 4, line: '#000' });
    }), // prettier-ignore
  (c, r) => {
    back(c, '#30271e');
    for (let j = 0; j < 4; j++)
      row(5, (x, w) => {
        const k = pick(['#e8e4da', '#dfe9ec', '#f0dfc0'], r);
        for (let i = 0; i < 4; i++) {
          disc(c, '#8f9698', x + w / 2, j * 64 + 52 - i * 9, w * 0.44, 8);
          disc(c, k, x + w / 2, j * 64 + 50 - i * 9, w * 0.44, 7);
        }
        disc(c, '#2f6fb5', x + w / 2, j * 64 + 23, w * 0.3, 4);
        disc(c, k, x + w / 2, j * 64 + 23, w * 0.25, 3);
      });
  },
  (c, r) => {
    back(c, '#2b2622');
    for (const y of [0, 128])
      row(4, (x, w) => {
        const k = pick(BRIGHT, r);
        for (let i = 0; i < 4; i++) {
          box(c, k, x + 5 + i * 2, y + 122 - i * 26 - 24, w - 10 - i * 4, 24);
          box(c, 'rgba(255,255,255,.35)', x + 3 + i * 2, y + 122 - i * 26 - 24, w - 6 - i * 4, 5);
        }
      });
  },
  (c, r) => packets(c, r, 5, 0.55, 0.92, (x, y, w, h, a, b) => {
      box(c, a, x, y, w, h);
      box(c, '#cfe6f0', x + 5, y + 12, w - 10, h * 0.6);
      disc(c, b, x + w / 2, y + h * 0.4, w * 0.26);
      disc(c, '#1b1c1e', x + w * 0.35, y + h * 0.55, 6);
      disc(c, '#1b1c1e', x + w * 0.65, y + h * 0.55, 6);
    }), // prettier-ignore
  (c, r) => bottles(c, r, 8, ['#2a1408', '#7a4a10', '#dfe6e2', '#1c3a22']),
  (c, r) => {
    // bread and cakes in a lit case
    back(c, '#fff3d6');
    for (let j = 0; j < 3; j++) {
      row(6, (x, w) => {
        disc(c, '#8a4a18', x + w / 2, j * 85 + 58, w * 0.42, 17);
        disc(c, pick(['#d9964a', '#e8b46a', '#f4e2c0', '#7a3a1c', '#f0a8b8'], r), x + w / 2, j * 85 + 54, w * 0.4, 15);
      });
      box(c, '#c9c2b0', 0, j * 85 + 74, N, 8);
    }
  },
  (c, r) => {
    // fish and meat on ice
    back(c, '#dfe9ee');
    for (let i = 0; i < 260; i++) disc(c, i % 2 ? '#f7fbfd' : '#c3d3db', r() * N, r() * N, 5);
    for (let i = 0; i < 9; i++) {
      const x = 40 + (i % 3) * 84,
        y = 40 + Math.floor(i / 3) * 82;
      disc(c, ['#8d9aa3', '#b86a5a', '#a8b4b8'][i % 3], x, y, 34, 13);
      c.fillStyle = '#6f7c85'; // a forked tail, a fin, the pale belly
      c.beginPath();
      for (const [u, v] of [[26, 0], [44, -13], [38, 0], [44, 13], [26, 0], [4, -12], [-10, -19], [-14, -11]]) c.lineTo(x + u, y + v); // prettier-ignore
      c.fill();
      disc(c, 'rgba(255,255,255,.3)', x - 2, y + 6, 24, 5);
      disc(c, '#1a1c1e', x - 24, y - 3, 3);
    }
  },
  (c, r) => {
    // glasses and cups by a coffee machine
    back(c, '#d9c7a8');
    box(c, '#b9bec2', 20, 70, 130, 130);
    box(c, '#8d9296', 20, 70, 130, 26);
    box(c, '#1b1c1e', 34, 118, 100, 50);
    disc(c, '#c4201c', 40, 84, 5);
    row(4, (x, w, i) => i > 2 || box(c, '#f4f0e4', 168 + i * 27, 150, 20, 50));
    for (let i = 0; i < 6; i++) box(c, pick(BRIGHT, r), 164 + i * 14, 92, 12, 40);
    box(c, '#6e5236', 0, 200, N, 56);
  },
];
const frame = (c, bg, line = '#333', w = 8) => {
  back(c, line);
  box(c, bg, w, w, N - 2 * w, N - 2 * w);
};
const list = (c, L, x, y, w, h, ink, font = TH) => L.forEach((t, i) => label(c, t, x, y + i * h, w, h * 0.72, ink, font, { align: 0, max: 30, weight: 600 })); // prettier-ignore
const PRINTS = [
  // ---- 5 (40...): shops
  (c) => {
    const g = c.createLinearGradient(0, 0, 0, N);
    g.addColorStop(0, '#0f6fc0');
    g.addColorStop(1, '#0a3f80');
    back(c, g);
    label(c, 'เย็นซ่า', 20, 60, 216, 130, '#fff', FAT, { weight: 400 });
  },
  (c) => {
    back(c, '#eaf4fa');
    label(c, 'ไอศกรีม', 24, 50, 208, 84, '#c4206c', FAT, { weight: 400 });
    label(c, 'หวานเย็น ชื่นใจ', 40, 150, 176, 36, '#1d5fae', PEN, { weight: 400 });
    disc(c, '#f2a0b8', 40, 216, 18);
    disc(c, '#f6e3a0', 216, 216, 18);
  },
  (c) => {
    const g = c.createLinearGradient(0, 0, 0, N);
    g.addColorStop(0, '#8fc4ea');
    g.addColorStop(0.6, '#dcebd2');
    g.addColorStop(1, '#3f7a3a');
    back(c, g);
    disc(c, '#2f5a3a', 60, 170, 80, 50);
    disc(c, '#3f6f4a', 190, 176, 90, 46);
    box(c, '#c4201c', 0, 216, N, 40);
    label(c, 'ข่าววันนี้', 12, 220, 120, 30, '#fff');
  },
  (c) => {
    frame(c, '#fffbe8', '#8a1c14', 7);
    label(c, 'รายการอาหาร', 30, 14, 196, 38, '#b3161b', FAT, { weight: 400 });
    list(c, ['เส้นเล็กน้ำ', 'เส้นหมี่แห้ง', 'บะหมี่ต้มยำ', 'เกาเหลา', 'ข้าวเปล่า', 'น้ำแข็งเปล่า'], 18, 62, 140, 31, '#222');
    list(c, ['50.-', '50.-', '60.-', '70.-', '10.-', '3.-'], 184, 62, 56, 31, '#b3161b');
  },
  (c) => {
    // tear-off calendar
    back(c, '#f7f3ea');
    box(c, '#b3161b', 0, 0, N, 66);
    label(c, 'ตุลาคม', 50, 12, 156, 42, '#fff', SOFT, { weight: 600 });
    for (let i = 0; i < 31; i++) label(c, String(i + 1), 14 + (i % 7) * 34, 78 + Math.floor(i / 7) * 34, 22, 20, i % 7 ? '#333' : '#c4161c', TH, { max: 22 }); // prettier-ignore
  },
  (c) => {
    frame(c, '#ffffff', '#0b7a3c', 10);
    label(c, 'เวลาทำการ', 34, 28, 188, 44, '#0b7a3c', TH);
    list(c, ['จันทร์ - ศุกร์', '17.00 - 20.00 น.', 'เสาร์ - อาทิตย์', '9.00 - 12.00 น.'], 34, 88, 188, 36, '#333');
  },
  (c) => {
    const g = c.createLinearGradient(0, 0, N, N);
    g.addColorStop(0, '#e0218a');
    g.addColorStop(1, '#5a2ac0');
    back(c, g);
    label(c, 'ผ่อน 0%', 20, 26, 216, 76, '#ffe95a', FAT, { weight: 400 });
    label(c, 'รับซื้อเครื่องเก่า', 26, 116, 204, 44, '#fff', SOFT, { weight: 600 });
    box(c, '#111', 98, 172, 60, 78);
    box(c, '#6fd0f0', 103, 178, 50, 62);
  },
  (c) => {
    frame(c, '#2a1a10', '#c99a4a', 7);
    label(c, 'นวดไทย  นวดเท้า', 24, 20, 208, 42, '#f0d9ae', PEN, { weight: 400 });
    list(c, ['นวดเท้า 1 ชม.', 'นวดไทย 1 ชม.', 'นวดน้ำมัน', 'ประคบ'], 22, 78, 150, 40, '#e8d8b8');
    list(c, ['250', '250', '400', '350'], 188, 78, 50, 40, '#ffd87a');
  },
  // ---- 6 (48...): plates and papers
  ...['1กก', '4ขต'].map((t, i) => (c) => {
    frame(c, '#f4f4f0', '#222', 5);
    label(c, t, 60, 16, 136, 84, '#111');
    label(c, i ? 'เชียงใหม่' : 'กรุงเทพมหานคร', 40, 104, 176, 34, '#111');
    label(c, i ? '5550' : '2558', 24, 146, 208, 94, '#111');
  }),
  (c) => {
    frame(c, '#f4f4f0', '#222', 5);
    label(c, '3กข 5521', 12, 60, 232, 110, '#111');
    label(c, 'ขอนแก่น', 60, 186, 136, 44, '#111');
  },
  (c) => {
    frame(c, '#0e3f8f', '#e8e8e4', 8);
    label(c, '99/12', 30, 70, 196, 116, '#fff');
  },
  (c) => {
    // two boards: motorbikes for hire, rooms
    box(c, '#ffe14a', 0, 0, N, 128);
    label(c, 'มอเตอร์ไซค์ให้เช่า', 12, 10, 232, 54, '#b3161b', FAT, { weight: 400 });
    label(c, 'MOTORBIKE FOR RENT', 12, 76, 232, 34, '#111');
    box(c, '#f4f4ee', 0, 128, N, 128);
    label(c, 'มีห้องว่าง', 12, 138, 232, 60, '#0e3f8f', FAT, { weight: 400 });
    label(c, 'ROOMS', 40, 206, 176, 38, '#111');
  },
  (c) => {
    back(c, '#fff36a');
    label(c, 'ให้เช่า', 24, 24, 208, 100, '#c4161c', FAT, { weight: 400 });
    label(c, 'โทร. 01 555 1937', 18, 150, 220, 56, '#111');
  },
  (c, r) => {
    // a board of lottery tickets
    back(c, '#7a5230');
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        box(c, ['#f2c9d4', '#cfe3c4', '#f4e6b0', '#c9dcee'][(i + j) % 4], i * 64 + 3, j * 32 + 3, 58, 26);
        label(c, String(100000 + Math.floor(r() * 899999)), i * 64 + 10, j * 32 + 9, 44, 13, '#333');
      }
  },
  (c) => {
    // mirror of a hairdresser
    const g = c.createLinearGradient(0, 0, N, N);
    g.addColorStop(0, '#dfe8ec');
    g.addColorStop(0.5, '#9fb0b8');
    g.addColorStop(1, '#d5dfe3');
    frame(c, '#fff', '#b98a4a', 10);
    box(c, g, 12, 12, N - 24, N - 24);
    box(c, 'rgba(255,255,255,.5)', 40, 12, 22, N - 24);
  },
  // ---- 7 (56...): machines and pictures
  (c, r) => {
    back(c, '#a88a5c');
    for (let i = 0; i < 9; i++) {
      box(c, pick(['#f7f3ea', '#ffe45c', '#bfe4f5', '#f4c0cc'], r), 12 + (i % 3) * 82, 10 + Math.floor(i / 3) * 82, 68, 74);
      for (let k = 0; k < 6; k++)
        box(c, 'rgba(0,0,0,.45)', 18 + (i % 3) * 82, 20 + Math.floor(i / 3) * 82 + k * 9, 30 + r() * 26, 3);
    }
  },
  (c) => {
    // face of an outdoor unit: ring grille over the fan, louvres at the side
    back(c, '#dcdad0');
    disc(c, '#8f8f88', 160, 128, 91, 118);
    disc(c, '#17181a', 160, 128, 86, 112);
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(160, 128);
      c.scale(0.77, 1);
      c.rotate(i * 1.2566);
      c.fillStyle = '#4a4c4e';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(60, -50, 96, -10);
      c.quadraticCurveTo(60, 30, 0, 0);
      c.fill();
      c.restore();
    }
    c.strokeStyle = '#c9c8c0';
    c.lineWidth = 2.5;
    for (let q = 14; q < 112; q += 14) {
      c.beginPath();
      c.ellipse(160, 128, q * 0.77, q, 0, 0, 7);
      c.stroke();
    }
    disc(c, '#d9d7cd', 160, 128, 14, 18);
    for (let y = 20; y < 236; y += 13) box(c, 'rgba(0,0,0,.35)', 12, y, 44, 5);
  },
  (c) => {
    back(c, '#8d9093');
    box(c, '#2a2c2e', 16, 16, 224, 224);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(128, 128);
      c.rotate(i * 1.5708 + 0.4);
      disc(c, '#6a6d70', 54, 0, 50, 26);
      c.restore();
    }
    disc(c, '#9a9da0', 128, 128, 20);
  },
  (c) => {
    frame(c, '#a9adab', '#6f7371', 6);
    box(c, '#8d918f', 126, 10, 4, 236);
    label(c, 'อันตราย', 60, 40, 136, 34, '#b3161b');
    c.fillStyle = '#e8b21e';
    c.beginPath();
    c.moveTo(128, 86);
    c.lineTo(168, 156);
    c.lineTo(88, 156);
    c.fill();
    disc(c, '#333', 214, 128, 8);
  },
  (c) => {
    frame(c, '#e4e2da', '#b5b2a8', 8);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 7; i++) box(c, i % 3 ? '#2b2d30' : '#c4201c', 26 + i * 30, 60 + j * 80, 20, 46);
  },
  (c) => {
    back(c, '#d8d5cc');
    disc(c, '#7a1c14', 128, 128, 122);
    disc(c, '#fbfaf4', 128, 128, 108);
    for (let i = 0; i < 12; i++) disc(c, '#222', 128 + Math.sin(i * 0.5236) * 92, 128 - Math.cos(i * 0.5236) * 92, i % 3 ? 4 : 8);
    c.strokeStyle = '#111';
    for (const [a, l, w] of [
      [5.2, 54, 9],
      [1.1, 80, 6],
    ]) {
      // prettier-ignore
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(128, 128);
      c.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l);
      c.stroke();
    }
  },
  (c) => {
    // framed landscape
    const g = c.createLinearGradient(0, 0, 0, N);
    g.addColorStop(0, '#e8b88a');
    g.addColorStop(0.5, '#f4dcb0');
    g.addColorStop(1, '#5a7a4a');
    frame(c, '#fff', '#a87a2a', 14);
    box(c, g, 16, 16, 224, 224);
    for (const [x, h] of [[60, 60], [110, 90], [176, 70]]) disc(c, '#6a7f8a', x, 150, 34, h); // prettier-ignore
    box(c, '#4a8a9a', 16, 150, 224, 50);
    box(c, '#4a6a3a', 16, 200, 224, 40);
  },
  (c) => {
    frame(c, '#1f6a4a', '#8a6a3a', 10);
    label(c, 'ประกาศ', 60, 22, 136, 34, '#fff');
    for (let i = 0; i < 6; i++) box(c, '#f7f3ea', 24 + (i % 3) * 72, 70 + Math.floor(i / 3) * 86, 60, 74);
  },
];
// four names, one above the other: guests() in halls.js, nameboard() in beach.js
const plates = (L) =>
  Array.from({ length: L.length / 4 }, (_, q) => (c) => {
    for (let i = 0; i < 4; i++) {
      const [th, en] = L[q * 4 + i],
        [f, ink] = BOARDS[(q * 4 + i) % BOARDS.length];
      box(c, f, 0, i * 64, N, 64);
      label(c, th, 14, i * 64 + 4, 228, 34, ink, FAT, { weight: 400 });
      label(c, en, 14, i * 64 + 40, 228, 18, ink);
    }
  });
const HOTELS = plates(NAMES),
  DRINKS = plates(BARS),
  // letters on a plain ground: white on blue, green, brown, and dark on cream
  OVER = Array.from({ length: 3 }, (_, q) => (c) => {
    for (let i = 0; i < 4; i++) {
      const [th, en] = CALLED[q * 4 + i],
        [f, ink] = [['#1d3f7a', '#fff'], ['#f3f5f0', '#14533a'], ['#6b2016', '#f6dfa4'], ['#efe6cf', '#3a2a1c']][Math.floor((q * 4 + i) / 3)]; // prettier-ignore
      box(c, f, 0, i * 64, N, 64);
      label(c, th, 14, i * 64 + 3, 228, 38, ink, FAT, { weight: 400 });
      label(c, en, 34, i * 64 + 44, 188, 14, ink);
    }
  });
// the small blue plates with the number of the house, four times eight: number() in things.js
const NUMBERS = [
  (c) => {
    for (let i = 0; i < 32; i++) {
      const [x, y] = [(i % 4) * 64, (i >> 2) * 32];
      box(c, '#e9eef2', x, y, 64, 32);
      box(c, '#16418c', x + 2, y + 2, 60, 28);
      label(c, i % 5 === 3 ? `${41 + i * 2}/${1 + (i % 7)}` : `${41 + i * 2}`, x + 6, y + 5, 52, 22, '#fff');
    }
  },
];
/** the first square with the names of public buildings */
export const CALLS = GOODS.length + PRINTS.length + HOTELS.length + DRINKS.length;
export const SIZE = [8 * N, 12 * N];
export function sheetJobs(c) {
  return [...GOODS, ...PRINTS, ...HOTELS, ...DRINKS, ...OVER, ...NUMBERS].map((f, i) => () => {
    c.save();
    c.translate((i % 8) * N, (i >> 3) * N);
    c.beginPath();
    c.rect(0, 0, N, N);
    c.clip();
    f(c, dice(i * 7919 + 17));
    c.restore();
  });
}
export const COUNT = [GOODS.length, PRINTS.length];
