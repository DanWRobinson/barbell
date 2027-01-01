// A short video of a barcode, so the scanner can be tried without a phone.
import { writeFileSync } from 'node:fs';
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], SIDE = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const R = (d) => [...L[d]].map((b) => 1 - b).join(''), G = (d) => [...R(d)].reverse().join('');
export function barcodeVideo(file, code) {
  const d = [...code].map(Number), bits = '101' + [...SIDE[d[0]]].map((s, i) => (s === 'L' ? L[d[i + 1]] : G(d[i + 1]))).join('') + '01010' + d.slice(7).map(R).join('') + '101';
  const W = 640, H = 480, Y = Buffer.alloc(W * H, 200), C = Buffer.alloc((W * H) / 2, 128), x0 = (W - bits.length * 4) / 2;
  for (let y = 140; y < 340; y++) for (let x = 0; x < bits.length * 4; x++) if (bits[x >> 2] === '1') Y[y * W + x0 + x] = 25;
  const frame = Buffer.concat([Buffer.from('FRAME\n'), Y, C]);
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), ...Array(5).fill(frame)]));
}
