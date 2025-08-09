const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audio;

function beep({type='sine', freq=440, duration=0.12, gain=0.08, glide=0, attack=0.01, release=0.06} = {}){
  try{
    audio = audio || new AudioCtx();
    const t0 = audio.currentTime;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if(glide) osc.frequency.linearRampToValueAtTime(freq+glide, t0+duration);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0+attack);
    g.gain.linearRampToValueAtTime(0.0001, t0+duration+release);
    osc.connect(g).connect(audio.destination);
    osc.start(t0); osc.stop(t0 + duration + release + 0.01);
  }catch(e){/* ignore */}
}

export const sfx = {
  catchGood: () => beep({type:'triangle', freq:660, glide:120, gain:0.09, duration:0.15}),
  catchBad:  () => { beep({type:'sawtooth', freq:180, glide:-80, gain:0.08, duration:0.2}); setTimeout(()=>beep({type:'sawtooth', freq:140, glide:-60, gain:0.06, duration:0.22}),140); },
  miss:      () => beep({type:'square', freq:280, glide:-120, gain:0.03, duration:0.08}),
  win:       () => { [660,880,990,1320].forEach((f,i)=> setTimeout(()=>beep({type:'triangle', freq:f, gain:0.09}), i*120)); },
  lose:      () => { [220,180,140].forEach((f,i)=> setTimeout(()=>beep({type:'square', freq:f, gain:0.08, duration:0.18}), i*160)); },
  start:     () => { [330,392,523].forEach((f,i)=> setTimeout(()=>beep({type:'triangle', freq:f, gain:0.07}), i*90)); }
};
