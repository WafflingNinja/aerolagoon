let audio
export function tone(frequency = 620) {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  const oscillator = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime
  oscillator.frequency.value = frequency
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.45, t + 0.09)
  gain.gain.setValueAtTime(0.045, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(t)
  oscillator.stop(t + 0.16)
}
