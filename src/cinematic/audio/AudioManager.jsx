import { useRef, useEffect } from "react";
import { saved } from "../../../model";
function makeMixer() {
  const ctx = new AudioContext(),
    master = ctx.createGain(),
    buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  master.connect(ctx.destination);
  master.gain.value = 0;
  function layer(hz, speed, depth) {
    const filter = ctx.createBiquadFilter(),
      source = ctx.createBufferSource(),
      lfo = ctx.createOscillator(),
      amount = ctx.createGain(),
      volume = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = hz;
    volume.gain.value = 0;
    lfo.frequency.value = speed;
    amount.gain.value = depth;
    lfo.connect(amount).connect(filter.frequency);
    source.connect(filter).connect(volume).connect(master);
    lfo.start();
    source.start();
    return volume.gain;
  }
  const tracks = [
    layer(500, 0.09, 300),
    layer(1250, 0.16, 800),
    layer(260, 3.3, 135),
    layer(3800, 0.07, 180),
  ];
  return {
    ctx,
    play(scene, enabled) {
      if (enabled) ctx.resume().catch(() => {});
      master.gain.setTargetAtTime(enabled ? 0.085 : 0, ctx.currentTime, 0.18);
      tracks.forEach((g, i) =>
        g.setTargetAtTime(i === scene ? 1 : 0, ctx.currentTime, 0.42),
      );
    },
    click() {
      const osc = ctx.createOscillator(),
        g = ctx.createGain();
      osc.frequency.value = 720;
      g.gain.value = 0.1;
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.055);
      osc.connect(g).connect(master);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    },
  };
}
export default function useAudio(scene, hidden) {
  const [sound, set] = saved("sound", false),
    mixer = useRef(null);
  const start = () => {
    if (window.AudioContext && !mixer.current) mixer.current = makeMixer();
  };
  const play = () =>
    mixer.current?.play(
      [0, 1, 0, 1, 2, 2, 3, 0, 0, 0][scene] ?? 0,
      sound && !hidden,
    );
  useEffect(() => {
    if (hidden) mixer.current?.ctx.suspend();
    else play();
    const tap = (e) => {
      if (!sound || hidden || !e.isTrusted) return;
      start();
      play();
      if (e.target.closest("button,a")) mixer.current?.click();
    };
    document.addEventListener("click", tap);
    return () => document.removeEventListener("click", tap);
  }, [scene, sound, hidden]);
  useEffect(
    () => () => {
      mixer.current?.ctx.close();
    },
    [],
  );
  return {
    sound,
    toggleSound() {
      if (!sound) start();
      set(!sound);
    },
  };
}
