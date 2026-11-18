import { getAnalyser, getSampleRate } from "./audioEngine";
import { BANDS, GAIN, FFT_SIZE, BeatDetector, bandLevel } from "./analysis";

// Mutable on purpose. Visuals read it inside useFrame every frame,
// which avoids pushing 60 updates/second through React state.
export const audioData = {
  bass: 0,   // 0..1, smoothed
  mid: 0,
  treble: 0,
  level: 0,  // weighted overall loudness
  beat: 0,   // envelope: 1 right on a beat, fading to 0
  beatHit: false, // true only on the single frame a beat is detected
  freq: new Uint8Array(FFT_SIZE / 2), // raw spectrum (0..255 per bin)
  wave: new Uint8Array(FFT_SIZE),     // raw waveform (128 = silence)
};
audioData.wave.fill(128);
const detector = new BeatDetector();

// Instant attack, gentle release, so peaks hit hard and fall smoothly.
const relax = (current, target, dt) =>
  target > current ? target : current + (target - current) * (1 - Math.exp(-8 * dt));

export function updateAudioData(dt, enabled) {
  const analyser = enabled ? getAnalyser() : null;
  let bass = 0;
  let mid = 0;
  let treble = 0;

  if (analyser) {
    analyser.getByteFrequencyData(audioData.freq);
    analyser.getByteTimeDomainData(audioData.wave);
    const sr = getSampleRate();
    const band = (name) =>
      Math.min(
        1,
        bandLevel(audioData.freq, BANDS[name][0], BANDS[name][1], sr) * GAIN[name]
      );
    bass = band("bass");
    mid = band("mid");
    treble = band("treble");
  } else {
    audioData.freq.fill(0);
    audioData.wave.fill(128);
  }

  audioData.bass = relax(audioData.bass, bass, dt);
  audioData.mid = relax(audioData.mid, mid, dt);
  audioData.treble = relax(audioData.treble, treble, dt);
  audioData.level = audioData.bass * 0.5 + audioData.mid * 0.3 + audioData.treble * 0.2;

  // Beat detection uses the un-relaxed bass so onsets stay sharp.
  audioData.beatHit = detector.update(bass, dt);
  audioData.beat = detector.value;
}