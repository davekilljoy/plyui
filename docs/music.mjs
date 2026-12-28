// Original 24-second, four-chord loop for the transport demo.
export function sample(seconds = 24, transpose = 0, tempo = 2) {
  const hz = 22050,
    n = hz * seconds,
    wav = Buffer.alloc(44 + 2 * n);
  wav.write("RIFF");
  wav.writeUInt32LE(36 + 2 * n, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(hz, 24);
  wav.writeUInt32LE(hz * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(2 * n, 40);
  const chords = [
    [50, 57, 61, 66],
    [45, 52, 59, 64],
    [42, 49, 57, 61],
    [47, 54, 61, 62],
  ];
  for (let i = 0; i < n; i++) {
    const t = i / hz;
    let signal = 0;
    for (
      let beat = Math.max(0, Math.floor(t * tempo) - 12);
      beat <= t * tempo;
      beat++
    ) {
      const age = t - beat / tempo,
        note = chords[Math.floor(beat / 6) % 4][[0, 2, 1, 3, 2, 1][beat % 6]];
      const phase = age * 2 * Math.PI * 440 * 2 ** ((note + transpose - 69) / 12);
      signal +=
        (Math.sin(phase) + 0.18 * Math.sin(phase * 2.002)) *
        Math.min(1, age * 26) *
        Math.exp(-age * 1.3);
    }
    wav.writeInt16LE(
      Math.round(5300 * signal * Math.min(1, (seconds - t) / 2)),
      44 + i * 2,
    );
  }
  return wav;
}
