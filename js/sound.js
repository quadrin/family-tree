/* Sound for the star atlas. It is very quiet, and it starts at the first click or key press unless the visitor muted it. Every sound is made here; there are no recordings.
   The notes are a major pentatonic scale on G, so any two sound well together. The generation sets the note. There is no background sound: only a short, warm music-box note when a star is touched. */
{
  const NOTE = [24, 21, 19, 16, 14, 12, 9, 7, 4, 2].map(n => 196 * 2 ** (n / 12));
  const BELL = {self:[[1,1],[2,.18],[4,.05]], tan:[[1,1],[2,.12]], green:[[1,1],[2,.24]], blue:[[1,1],[3,.1]], pink:[[1,1],[2,.14],[3,.06]]};
  let ac, out, bed, last = 0;
  function start(){
    ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0; const lim = ac.createDynamicsCompressor(), soft = ac.createBiquadFilter(); lim.threshold.value = 0; lim.ratio.value = 1; soft.type = "lowpass"; soft.frequency.value = 1500; out.connect(soft).connect(lim).connect(ac.destination);
    const n = ac.sampleRate * .9 | 0, buf = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    const room = ac.createConvolver(), wet = ac.createGain(); room.buffer = buf; wet.gain.value = .15; bed = ac.createGain(); bed.connect(out); bed.connect(room).connect(wet).connect(out);
  }
  function ring(f, q, loud, at){
    for (const [r, a] of BELL[q] || BELL.self) { const o = ac.createOscillator(), g = ac.createGain(), long = 1.1 / Math.sqrt(r); o.frequency.value = f * r; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(a * loud * .2, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + long); o.connect(g).connect(bed); o.start(at); o.stop(at + long + .05); }
  }
  const S = FT.sound = {
    on:false,
    toggle(){
      if (!ac) start(); S.on = !S.on; ac.resume(); out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(S.on ? .5 : 0, ac.currentTime, .25);
      if (S.on) [5, 3].forEach((n, i) => ring(NOTE[n], "self", .22, ac.currentTime + .1 + i * .14)); return S.on;
    },
    star:(gen, q) => { if (!S.on || ac.currentTime - last < .18) return; last = ac.currentTime; ring(NOTE[Math.min(gen, 9)], q, .3, ac.currentTime); },
    way:steps => S.on && steps.forEach(([gen, q], i) => ring(NOTE[Math.min(gen, 9)], q, i === steps.length - 1 ? .4 : .3, ac.currentTime + i * .21))
  };
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : S.on && ac.resume(); });
}
