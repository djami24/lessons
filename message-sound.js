/* ============================================================
   Xabar kelganda chalinadigan tovush — "daylight"
   Tovush tayyor audio fayl emas: quyidagi SPEC bo'yicha brauzerning
   o'zida (Web Audio API) bir marta sintez qilinadi va keshlanadi.

   Ishlatish:
     <script src="message-sound.js"></script>
     ...
     playMessageSound();          // yangi xabar kelganda
     MessageSound.setVolume(0.6); // ixtiyoriy, 0..1
   ============================================================ */
(function(){

  const SPEC = {
    duration: 0.38,
    seed: 34,
    loudness: -19,
    lowpass: 9000,
    reverb: { mix: 0.16, decay: 0.5, predelay: 0.01, damp: 7000 },
    layers: [
      {
        type: 'tone',
        freq: 880,
        at: 0,
        gain: 0,
        partials: [
          [1, 1, 1],
          [2, 0.08, 0.55],
          [3, 0.02, 0.35]
        ],
        env: { attack: 0.004, decay: 0.14, curve: 6 }
      },
      {
        type: 'tone',
        freq: 1174.66,
        at: 0.06,
        gain: -2,
        partials: [
          [1, 1, 1],
          [2, 0.08, 0.55],
          [3, 0.02, 0.35]
        ],
        env: { attack: 0.004, decay: 0.24, curve: 6 }
      },
      {
        type: 'noise',
        color: 'pink',
        gain: -26,
        filter: [
          { type: 'highpass', freq: 3000, q: 0.5 },
          { type: 'lowpass', freq: 8000, q: 0.5 }
        ],
        env: { attack: 0.06, decay: 0.15, curve: 4 }
      }
    ]
  };

  let volume = 1;
  let ctx = null;
  let buffer = null;
  let rendering = null;

  const dbToGain = db => Math.pow(10, db / 20);

  // Seed bo'yicha bir xil chiqadigan tasodifiy son generatori (mulberry32)
  function makeRng(seed){
    let a = seed >>> 0;
    return function(){
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Envelope: tez ko'tarilish (attack) + eksponensial so'nish (decay), oxirida aniq 0.
  function envelopeCurve(env, scale){
    const attack = env.attack;
    const decay = env.decay * (scale || 1);
    const total = attack + decay;
    const N = 1024;
    const tail = Math.exp(-env.curve);
    const arr = new Float32Array(N);
    for(let i = 0; i < N; i++){
      const t = (i / (N - 1)) * total;
      if(t < attack){
        arr[i] = t / attack;
      } else {
        const x = (t - attack) / decay;
        arr[i] = (Math.exp(-env.curve * x) - tail) / (1 - tail);
      }
    }
    return { arr, total };
  }

  function applyEnv(gainNode, env, startAt, scale){
    const { arr, total } = envelopeCurve(env, scale);
    gainNode.gain.setValueAtTime(0, startAt);
    gainNode.gain.setValueCurveAtTime(arr, startAt, total);
    return startAt + total;
  }

  function makePinkNoise(octx, seconds, rng){
    const len = Math.max(1, Math.ceil(seconds * octx.sampleRate));
    const buf = octx.createBuffer(1, len, octx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for(let i = 0; i < len; i++){
      const w = rng() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return buf;
  }

  function makeReverbIR(octx, decay, rng){
    const len = Math.max(1, Math.ceil(decay * octx.sampleRate));
    const ir = octx.createBuffer(1, len, octx.sampleRate);
    const d = ir.getChannelData(0);
    for(let i = 0; i < len; i++){
      const t = i / octx.sampleRate;
      d[i] = (rng() * 2 - 1) * Math.exp(-6.9 * t / decay); // ~60 dB so'nish
    }
    return ir;
  }

  async function render(sampleRate){
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if(!OAC) throw new Error('OfflineAudioContext yo\'q');

    const rv = SPEC.reverb;
    const frames = Math.ceil((SPEC.duration + rv.predelay + rv.decay + 0.05) * sampleRate);
    const octx = new OAC(1, frames, sampleRate);
    const rng = makeRng(SPEC.seed);

    // Qatlamlar yig'iladigan umumiy shina → lowpass
    const bus = octx.createGain();
    const lp = octx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = SPEC.lowpass;
    lp.Q.value = 0.707;
    bus.connect(lp);

    SPEC.layers.forEach(layer => {
      const at = layer.at || 0;
      const layerGain = dbToGain(layer.gain || 0);

      if(layer.type === 'tone'){
        layer.partials.forEach(([ratio, amp, decayScale]) => {
          const osc = octx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = layer.freq * ratio;
          const g = octx.createGain();
          const end = applyEnv(g, layer.env, at, decayScale);
          // envelope qiymati 0..1 — partial va qatlam kuchi alohida gain'da
          const amt = octx.createGain();
          amt.gain.value = layerGain * amp;
          osc.connect(g); g.connect(amt); amt.connect(bus);
          osc.start(at);
          osc.stop(end + 0.01);
        });
      } else if(layer.type === 'noise'){
        const dur = layer.env.attack + layer.env.decay + 0.02;
        const src = octx.createBufferSource();
        src.buffer = makePinkNoise(octx, dur, rng);
        let node = src;
        (layer.filter || []).forEach(f => {
          const bq = octx.createBiquadFilter();
          bq.type = f.type;
          bq.frequency.value = f.freq;
          bq.Q.value = f.q;
          node.connect(bq);
          node = bq;
        });
        const g = octx.createGain();
        const end = applyEnv(g, layer.env, at, 1);
        const amt = octx.createGain();
        amt.gain.value = layerGain;
        node.connect(g); g.connect(amt); amt.connect(bus);
        src.start(at);
        src.stop(end + 0.01);
      }
    });

    // Quruq + reverb (predelay → konvolver → damp)
    const dry = octx.createGain();
    dry.gain.value = 1 - rv.mix;
    lp.connect(dry);
    dry.connect(octx.destination);

    const pre = octx.createDelay(1);
    pre.delayTime.value = rv.predelay;
    const conv = octx.createConvolver();
    conv.buffer = makeReverbIR(octx, rv.decay, makeRng(SPEC.seed + 1));
    const damp = octx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = rv.damp;
    const wet = octx.createGain();
    wet.gain.value = rv.mix;
    lp.connect(pre); pre.connect(conv); conv.connect(damp); damp.connect(wet);
    wet.connect(octx.destination);

    const rendered = await octx.startRendering();

    // Balandlikni taxminan SPEC.loudness (LUFS) ga keltirish va clipping'dan saqlash
    const data = rendered.getChannelData(0);
    let sumSq = 0, peak = 0;
    for(let i = 0; i < data.length; i++){
      const v = data[i];
      sumSq += v * v;
      const a = Math.abs(v);
      if(a > peak) peak = a;
    }
    const lufs = -0.691 + 10 * Math.log10(Math.max(sumSq / data.length, 1e-12));
    let k = dbToGain(SPEC.loudness - lufs);
    if(peak * k > 0.89) k = 0.89 / peak;
    for(let i = 0; i < data.length; i++) data[i] *= k;
    return rendered;
  }

  function getCtx(){
    if(!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      ctx = new AC();
    }
    return ctx;
  }

  function ensureBuffer(c){
    if(buffer) return Promise.resolve(buffer);
    if(!rendering){
      rendering = render(c.sampleRate)
        .then(b => (buffer = b))
        .catch(e => { console.warn('Xabar tovushi tayyorlanmadi:', e); rendering = null; return null; });
    }
    return rendering;
  }

  // Brauzer foydalanuvchi bosmaguncha tovushga ruxsat bermaydi — birinchi bosishda tayyorlab qo'yamiz.
  function unlock(){
    const c = getCtx();
    if(!c) return;
    if(c.state === 'suspended') c.resume().catch(() => {});
    ensureBuffer(c);
  }

  function play(){
    const c = getCtx();
    if(!c) return;
    const resumed = c.state === 'running' ? Promise.resolve() : c.resume().catch(() => {});
    Promise.all([resumed, ensureBuffer(c)]).then(() => {
      // Sahifa hali bosilmagan bo'lsa (ruxsat yo'q) — keyin kutilmaganda chalinib qolmasin
      if(c.state !== 'running' || !buffer) return;
      const src = c.createBufferSource();
      src.buffer = buffer;
      const g = c.createGain();
      g.gain.value = volume;
      src.connect(g);
      g.connect(c.destination);
      src.start();
    });
  }

  function setVolume(v){
    volume = Math.max(0, Math.min(1, Number(v)));
    if(isNaN(volume)) volume = 1;
  }

  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => {
    window.addEventListener(ev, unlock, { once: true, passive: true });
  });

  window.MessageSound = { play, unlock, setVolume, spec: SPEC };
  window.playMessageSound = play;
})();
