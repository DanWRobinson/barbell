// The camera, for barcodes and photos. stop() ends whatever is running.
let stream = null, turn = 0, reader = null;
export const live = () => !!stream;
export function stop() { turn++; stream?.getTracks().forEach((t) => t.stop()); stream = null; }
export async function show(video, facing) {
  stop(); const mine = turn;
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  if (mine !== turn) { s.getTracks().forEach((t) => t.stop()); return false; }
  stream = s; video.srcObject = s; await video.play().catch(() => {});
  return mine === turn;
}
const load = () => (reader ||= import('../vendor/zxing-3.1.9/reader/index.js').then(async (z) => {
  const at = new URL('../vendor/zxing-3.1.9/zxing_reader.wasm', import.meta.url).href;
  await z.prepareZXingModule({ overrides: { locateFile: () => at }, fireImmediately: true });
  return z;
}).catch((e) => { reader = null; throw e; }));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export async function scan(video, ok) {
  const mine = turn, z = await load(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  while (mine === turn) {
    if (video.videoWidth) {
      const f = Math.min(1, 1280 / video.videoWidth); c.width = Math.round(video.videoWidth * f); c.height = Math.round(video.videoHeight * f); x.drawImage(video, 0, 0, c.width, c.height);
      const [r] = await z.readBarcodes(x.getImageData(0, 0, c.width, c.height), { formats: ['EAN13', 'EAN8', 'UPCA'], maxNumberOfSymbols: 1 });
      if (mine !== turn) return null;
      if (r && ok(r.text)) return r.text;
    }
    await pause(100);
  }
  return null;
}
