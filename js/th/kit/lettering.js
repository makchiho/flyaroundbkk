// Paints the boards of a place in plain lettering, Thai and English: see signs.js
import * as THREE from 'three';
export class Lettering {
  /** adds boards to the sheet, once the letters are there, and calls done(texture) */
  paint(boards, done) {
    if (!boards?.length) return;
    const go = () => this.gone || done(this.draw(boards));
    document.fonts?.load ? document.fonts.load('600 40px Kanit', 'กA').then(go, go) : go();
  }
  end() {
    this.gone = true;
    if (this.canvas) this.canvas.width = this.canvas.height = 0;
  }
  // The boards count in a sheet of 1024 x 2048, but most places have a handful: the canvas is only as tall as they need, and grows when more come
  // (the shader asks the picture for its height). All of it would be 19 MB for each place that stands
  room(boards) {
    const need = Math.max(...boards.map((s) => s.y + s.H + 2)),
      was = this.canvas;
    let h = was?.height ?? 128;
    while (h < need && h < 2048) h *= 2;
    if (was?.height === h) return;
    this.canvas = Object.assign(document.createElement('canvas'), { width: 1024, height: h });
    if (!was) return;
    this.canvas.getContext('2d').drawImage(was, 0, 0);
    was.width = was.height = 0;
    if (!this.map) return;
    this.map.dispose(); // three.js cannot change the size of a picture that is on the card
    this.map.image = this.canvas;
  }
  draw(boards) {
    this.room(boards);
    const x = this.canvas.getContext('2d'),
      css = (n) => '#' + n.toString(16).padStart(6, '0');
    for (const s of boards) {
      x.save();
      x.beginPath();
      x.rect(s.x - 2, s.y - 2, s.W + 4, s.H + 4);
      x.clip();
      x.fillStyle = css(s.back);
      x.fill();
      const m = Math.min(s.W, s.H) * 0.07;
      if (s.frame) {
        x.strokeStyle = css(s.ink);
        x.lineWidth = Math.max(1, m * 0.3);
        x.strokeRect(s.x + m * 0.7, s.y + m * 0.7, s.W - m * 1.4, s.H - m * 1.4);
      }
      x.fillStyle = css(s.ink);
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const L = s.upright ? s.lines.flatMap((l) => [...new Intl.Segmenter('th').segment(l)].map((q) => q.segment)) : s.lines,
        part = L.map((_, i) => (i && !s.upright ? 0.62 : 1)),
        sum = part.reduce((a, b) => a + b, 0),
        room = s.H - m * 3;
      let y = s.y + m * 1.5;
      L.forEach((l, i) => {
        const h = (room * part[i]) / sum;
        let z = h * 0.68;
        x.font = `${s.weight} ${z}px Kanit, sans-serif`;
        const w = x.measureText(l).width;
        if (w > s.W - m * 3.4) x.font = `${s.weight} ${(z *= (s.W - m * 3.4) / w)}px Kanit, sans-serif`;
        x.fillText(l, s.x + s.W / 2, y + h * 0.53);
        y += h;
      });
      x.restore();
    }
    if (this.map) this.map.needsUpdate = true;
    else {
      this.map = new THREE.CanvasTexture(this.canvas);
      this.map.generateMipmaps = true;
      this.map.minFilter = THREE.LinearMipmapLinearFilter;
      this.map.anisotropy = 8;
    }
    return this.map;
  }
}
