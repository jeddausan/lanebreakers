/* Speaks the announcer lines in tools/sound-design.js into audio/voice/, then run make-sounds.js.
   TTS_DIR=/path node tools/make-voice.js
   The speech model (Kokoro-82M, Apache 2.0, 92 MB) is not in the repository. TTS_DIR needs:
     kokoro-q8.onnx    the files of npm package kokoro-q8-shards@1.0.0 joined in order (part0..part5),
                       sha256 fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478
     voices/           the voices folder of npm package kokoro-js@1.2.1
     config.json       kokoro_onnx/config.json from PyPI package kokoro-onnx==0.7.0 (the sound alphabet)
     node_modules/     npm install --ignore-scripts onnxruntime-node@1 phonemizer@1.2.1
   Also needs ffmpeg. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const D = require('./sound-design.js');
const DIR = process.env.TTS_DIR, VOICE = process.env.TTS_VOICE || 'am_fenrir', SPEED = 0.95;
if (!DIR) { console.error('set TTS_DIR (see the top of this file)'); process.exit(1); }
const ort = require(path.join(DIR, 'node_modules/onnxruntime-node')), { phonemize } = require(path.join(DIR, 'node_modules/phonemizer/dist/phonemizer.cjs'));
const vocab = JSON.parse(fs.readFileSync(path.join(DIR, 'config.json'))).vocab;
const styles = new Float32Array(new Uint8Array(fs.readFileSync(path.join(DIR, 'voices', VOICE + '.bin'))).buffer);
const out = path.join(__dirname, '..', 'audio', 'voice');
const slug = s => s.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* Words to sounds, keeping the punctuation that shapes how the line is delivered. */
async function sounds(text) {
  let s = '';
  for (const part of text.split(/([.,!?]+)/)) if (part) s += /^[.,!?]+$/.test(part) ? part : (s ? ' ' : '') + (await phonemize(part, 'en-us')).join(' ');
  return s.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').trim();
}

(async () => {
  const session = await ort.InferenceSession.create(path.join(DIR, 'kokoro-q8.onnx'));
  fs.mkdirSync(out, { recursive: true });
  for (const [key, [text]] of Object.entries(D.VOICE)) {
    const ph = await sounds(text), ids = [...ph].map(c => vocab[c]).filter(n => n !== undefined);
    const style = styles.slice(ids.length * 256, (ids.length + 1) * 256);
    const res = await session.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0].map(BigInt)), [1, ids.length + 2]), style: new ort.Tensor('float32', style, [1, 256]), speed: new ort.Tensor('float32', new Float32Array([SPEED]), [1]) });
    const wave = res.waveform.data, raw = Buffer.from(wave.buffer, wave.byteOffset, wave.byteLength), file = path.join(out, slug(key) + '.mp3');
    /* Announcer treatment: trim the silences, add weight and a hall, and level every line the same. */
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', 'pipe:0', '-af',
      'silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse,highpass=f=70,bass=g=4:f=160,treble=g=2:f=4000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80,apad=pad_dur=0.25,aecho=0.85:0.8:42|71:0.2|0.12,loudnorm=I=-14:TP=-1.5:LRA=7',
      '-ar', '32000', '-codec:a', 'libmp3lame', '-b:a', '56k', '-map_metadata', '-1', '-bitexact', file], { input: raw });
    console.log(key.padEnd(18), (wave.length / 24000).toFixed(2) + 's', ph);
  }
})();
