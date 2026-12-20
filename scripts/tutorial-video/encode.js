// frames.json -> ffmpeg concat list with each frame's real duration, then
// VP9 WebM (Commons) and H.264 MP4. Optional speed-up of the Verify All wait.
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const { frames, marks } = JSON.parse(fs.readFileSync(path.join(__dirname, 'frames.json')));
const m = Object.fromEntries(marks.map(x => [x.label, x.t]));
const out = process.argv[2] || 'source-verifier-whats-new';  // written next to this file
const SPEED = Number(process.env.RUN_SPEED || 1);   // >1 compresses the Verify All wait
let list = '';
for (let i = 0; i < frames.length; i++) {
  const t = frames[i].t, next = i + 1 < frames.length ? frames[i + 1].t : m.end;
  let d = Math.max(0, next - t);
  if (SPEED > 1 && t >= m['run-start'] + 2 && t < m['run-end']) d /= SPEED;
  list += `file 'frames/${frames[i].name}'\nduration ${d.toFixed(4)}\n`;
}
list += `file 'frames/${frames[frames.length - 1].name}'\n`;
fs.writeFileSync(path.join(__dirname, 'list.txt'), list);
const common = ['-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-vf', 'fps=30,scale=1920:1080:flags=lanczos,format=yuv420p'];
execFileSync('ffmpeg', [...common, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-an', out + '.webm'], { cwd: __dirname, stdio: 'inherit' });
execFileSync('ffmpeg', [...common, '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-an', out + '.mp4'], { cwd: __dirname, stdio: 'inherit' });
