// Renders a 3D model (a Meshy GLB) as a hand-drawn pencil sketch: PNG frames, an MP4 preview on paper and, with
// --alpha, a see-through WebM for the game's scenes. The drawing itself is render.html.
//
//   cd tools/sketch3d && npm install          (once: three.js)
//   node tools/sketch3d/render.js <model.glb> <out dir> [options]
//
// Options (all optional):
//   --dur=4 --fps=24          length in seconds and frame rate
//   --boil=8                  how many times a second the pencil lines are redrawn
//   --w=720 --h=960           frame size
//   --az=0,360                camera azimuth in degrees, from,to (0 = in front of the model)
//   --dist=3.2,2.4            camera distance from,to (a push-in when it shrinks)
//   --camh=1.2,1.3            camera height from,to; --look=1.0 the height it looks at; --fov=32
//   --clip=<name or index>    animation clip in the GLB (default the first); --clipAt=0 start time in the clip; --clipSpeed=1
//   --lookup=2.5,4            between these seconds the head turns to look into the camera (Meshy rigs only)
//   --hands=knees             the hands rest on the knees whatever the clip does (--kneeAt, --kneeUp move the spot)
//   --line=1.4 --wobble=2.2   line width and how far the lines wander (pixels); --hatch=1 (0 turns the hatching off)
//   --cel                     anime cel look: flat bands of light with hard edges, clean outlines, no pencil hatching
//   --dark                    charcoal: the figure drawn black, with chalk strokes where the light falls (Anon)
//   --eyes                    two small white dots for eyes, pinned to the head (Anon); --eyeH, --eyeGap, --eyeSize tune them
//   --room=<room.json>        a set around the figure: Meshy props and walls, floor and a window, drawn in chalk on
//                             night-dark paper (with --dark); see buildRoom() in render.html for the file's fields
//   --keys=<keys.json>        a keyframed performance (camera, pose, hands, eyes, mood...; see at() in render.html);
//                             --t0=<seconds> starts this render that far into it, so clips cut from one timeline join up;
//                             --branch=<name> takes the keys of that branch (one per answer to a choice)
//                             --cam=az,dist,h,look overrides the keyed camera (to check a pose from another side)
//   --seat=0                  with --room a rounded seat fills out the figure's hips (Meshy's skinning flattens them when
//                             it sits); --seat=0 leaves it out, --seat=1 adds it without a room; --seatSize, --seatAt tune it
//   --steps=8                 with --keys the figure moves at that many poses a second, held between (stop motion), while
//                             the camera and room stay smooth
//   --grip=<hand.glb>         with --keys a hand modelled holding a knee (a right hand, palm down, wrist at its lowest z;
//                             mirrored for the left) takes the place of each resting hand; --gripSize=0.15 its length
//   --shadows=0               with --room the room's lights cast shadows (the figure's too); 0 turns them off
//   --probe=<frame>           only print where the figure's joints are at that frame (to place the set)
//   --alpha             see-through background (WebM VP9 with alpha) instead of paper
//   --clips                   only print the GLB's animation clips
const fs = require('fs'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { playwright } = require('../lib/browser');

const argv = process.argv.slice(2);
const [model, out] = argv.filter((a) => !a.startsWith('--'));
if (!model || !out) { console.error('usage: node tools/sketch3d/render.js <model.glb> <out dir> [--options]'); process.exit(1); }
const opts = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? '1']; }));
const HERE = __dirname;
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.glb': 'model/gltf-binary', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const roomDir = opts.room && path.dirname(path.resolve(opts.room));
    const file = rel === '/model.glb' ? path.resolve(model)
      : rel === '/keys.json' && opts.keys ? path.resolve(opts.keys)
      : rel === '/grip.glb' && opts.grip ? path.resolve(opts.grip)
      : rel.startsWith('/room/') && roomDir ? path.join(roomDir, rel === '/room/room.json' ? path.basename(opts.room) : rel.slice(6))
      : path.join(HERE, rel === '/' ? 'render.html' : rel);
    if (rel !== '/model.glb' && rel !== '/keys.json' && rel !== '/grip.glb' && !file.startsWith(roomDir || HERE) && !file.startsWith(HERE)) { res.writeHead(403); return res.end(); }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

(async () => {
  if (!fs.existsSync(path.join(HERE, 'node_modules', 'three'))) throw new Error('three.js missing: run `npm install` in tools/sketch3d');
  const server = await serve();
  const q = new URLSearchParams(Object.fromEntries(Object.entries(opts).filter(([k]) => !['clips', 'probe'].includes(k))));
  if (opts.room) q.set('room', '1');
  if (opts.keys) q.set('keys', '1');
  if (opts.grip) q.set('grip', '1');
  const url = `http://127.0.0.1:${server.address().port}/render.html?${q}`;
  const { chromium } = playwright();
  // a real GPU when there is one: SwiftShader is slow but works the same
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=d3d11', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +(opts.w || 720), height: +(opts.h || 960) } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await page.goto(url);
    const info = await page.waitForFunction(() => window.ready, null, { timeout: 60000 }).then(() => page.evaluate(() => window.ready));
    console.log('clips:', info.all.length ? info.all.join(', ') : '(none)', info.name ? `-> using "${info.name}"` : '');
    if (opts.clips) return;
    if (opts.probe) { console.log(JSON.stringify(await page.evaluate((k) => window.probe(k), +opts.probe))); return; }
    fs.mkdirSync(path.join(out, 'frames'), { recursive: true });
    for (const f of fs.readdirSync(path.join(out, 'frames'))) fs.unlinkSync(path.join(out, 'frames', f));
    const n = Math.round(+(opts.dur || 4) * +(opts.fps || 24));
    for (let i = 0; i < n; i++) {
      const data = await page.evaluate((k) => window.frame(k), i);
      fs.writeFileSync(path.join(out, 'frames', `f${String(i).padStart(4, '0')}.png`), Buffer.from(data.split(',')[1], 'base64'));
      if (i % 24 === 0) process.stdout.write(`\rframe ${i + 1}/${n}`);
    }
    console.log(`\rframes: ${n}            `);
    if (errors.length) console.log('page errors:\n  ' + errors.join('\n  '));
  } finally { await browser.close(); server.close(); }
  if (opts.clips || opts.probe) return;
  const fps = String(opts.fps || 24), frames = path.join(out, 'frames', 'f%04d.png');
  const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  if (opts.alpha) {
    ff(['-framerate', fps, '-i', frames, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '30', path.join(out, 'sketch.webm')]);
    // for the game: colour on top, transparency (as grey) below, in one H.264 MP4 that every browser plays, iOS
    // included; game/js/clipfx.js puts the two halves back together on a canvas
    ff(['-framerate', fps, '-i', frames, '-filter_complex', '[0]split[a][b];[a]format=rgb24[c];[b]alphaextract,format=rgb24[m];[c][m]vstack,format=yuv420p',
      '-c:v', 'libx264', '-profile:v', 'main', '-crf', '24', '-movflags', '+faststart', '-an', path.join(out, 'stacked.mp4')]);
    // a look on a background too, since a see-through video shows black in most players (dark for --dark, paper otherwise)
    ff(['-f', 'lavfi', '-i', `color=c=${opts.dark ? '0x1c1828' : '0xf2ecdc'}:s=${opts.w || 720}x${opts.h || 960}:r=${fps}`, '-framerate', fps, '-i', frames,
      '-filter_complex', '[0][1]overlay=shortest=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(out, 'preview.mp4')]);
  } else ff(['-framerate', fps, '-i', frames, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(out, 'preview.mp4')]);
  // a contact strip of 6 frames to look at quickly
  const total = fs.readdirSync(path.join(out, 'frames')).length;
  ff(['-framerate', fps, '-i', frames, '-vf', `select='not(mod(n\\,${Math.max(1, Math.floor(total / 6))}))',scale=240:-1,tile=6x1`, '-frames:v', '1', path.join(out, 'strip.png')]);
  console.log('wrote', path.resolve(out));
})().catch((e) => { console.error(e); process.exit(1); });
