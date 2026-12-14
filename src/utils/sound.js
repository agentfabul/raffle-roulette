/**
 * Sound engine. Every default effect is synthesised with the Web Audio API,
 * so the app ships without audio files. Organisers can replace any effect
 * with their own uploaded sound (stored locally in IndexedDB).
 */

export const SOUND_EFFECTS = [
  { id: 'drum', label: 'Drum spinning' },
  { id: 'tick', label: 'Ticket movement' },
  { id: 'countdown', label: 'Countdown' },
  { id: 'winner', label: 'Winner announcement' },
  { id: 'applause', label: 'Applause' },
  { id: 'fireworks', label: 'Fireworks' },
  { id: 'music', label: 'Background / celebration music' },
]

class SoundEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.volume = 0.7
    this.enabled = { drum: true, tick: true, countdown: true, winner: true, applause: true, fireworks: true, music: false }
    this.muted = false
    this.custom = {}
    this.music = null
    this.activeAudio = new Set()
  }

  ensure() {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
    return this.ctx
  }

  configure({ volume, enabled, muted } = {}) {
    if (typeof volume === 'number') {
      this.volume = volume
      if (this.master) this.master.gain.value = volume
      if (this.music?.audio) this.music.audio.volume = Math.min(1, volume * 0.5)
    }
    if (enabled) this.enabled = { ...this.enabled, ...enabled }
    if (typeof muted === 'boolean') this.muted = muted
    if ((this.muted || !this.enabled.music) && this.music) this.stopMusic()
  }

  setCustom(id, dataUrl) {
    if (dataUrl) this.custom[id] = dataUrl
    else delete this.custom[id]
  }

  canPlay(id) {
    return !this.muted && this.enabled[id] !== false
  }

  playCustom(id, { loop = false, volume = 1 } = {}) {
    const src = this.custom[id]
    if (!src) return null
    const audio = new Audio(src)
    audio.loop = loop
    audio.volume = Math.min(1, this.volume * volume)
    audio.play().catch(() => {})
    this.activeAudio.add(audio)
    audio.onended = () => this.activeAudio.delete(audio)
    return () => {
      audio.pause()
      this.activeAudio.delete(audio)
    }
  }

  /* ------------------------------ primitives ------------------------------ */

  tone(freq, { start = 0, dur = 0.2, type = 'sine', gain = 0.3, attack = 0.01, glide } = {}) {
    const ctx = this.ensure()
    if (!ctx) return
    const t0 = ctx.currentTime + start
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t0 + dur)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g).connect(this.master)
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  }

  noise({ start = 0, dur = 0.3, gain = 0.3, filter = 1200, type = 'bandpass', q = 1 } = {}) {
    const ctx = this.ensure()
    if (!ctx) return
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur))
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = filter
    f.Q.value = q
    const g = ctx.createGain()
    const t0 = ctx.currentTime + start
    g.gain.setValueAtTime(gain, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(f).connect(g).connect(this.master)
    src.start(t0)
  }

  /* -------------------------------- effects ------------------------------- */

  tick() {
    if (!this.canPlay('tick')) return
    if (this.playCustom('tick', { volume: 0.6 })) return
    this.tone(1800, { dur: 0.04, type: 'square', gain: 0.06 })
  }

  /** Looping drum / spinning rumble. Returns a stop() function. */
  startDrum() {
    if (!this.canPlay('drum')) return () => {}
    const custom = this.playCustom('drum', { loop: true, volume: 0.8 })
    if (custom) return custom
    const ctx = this.ensure()
    if (!ctx) return () => {}
    let alive = true
    let i = 0
    const loop = () => {
      if (!alive) return
      // Snare-like roll: fast filtered noise hits with slight accent pattern.
      this.noise({ dur: 0.07, gain: i % 4 === 0 ? 0.22 : 0.12, filter: 2200, q: 0.7 })
      if (i % 8 === 0) this.tone(70, { dur: 0.18, type: 'sine', gain: 0.25, glide: 45 })
      i++
      timer = setTimeout(loop, 55)
    }
    let timer = setTimeout(loop, 0)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }

  countdownBeep(final = false) {
    if (!this.canPlay('countdown')) return
    if (this.playCustom('countdown')) return
    if (final) {
      this.tone(880, { dur: 0.5, type: 'triangle', gain: 0.35 })
      this.tone(1320, { dur: 0.5, type: 'sine', gain: 0.15 })
    } else this.tone(660, { dur: 0.18, type: 'triangle', gain: 0.3 })
  }

  winner() {
    if (!this.canPlay('winner')) return
    if (this.playCustom('winner')) return
    // Short brass-ish fanfare: C E G C' with a sustained chord.
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i) => {
      this.tone(f, { start: i * 0.12, dur: 0.35, type: 'sawtooth', gain: 0.12 })
      this.tone(f / 2, { start: i * 0.12, dur: 0.35, type: 'triangle', gain: 0.1 })
    })
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f) => this.tone(f, { start: 0.5, dur: 1.6, type: 'triangle', gain: 0.09, attack: 0.05 }))
    this.noise({ start: 0.5, dur: 1.2, gain: 0.08, filter: 6000, type: 'highpass' })
  }

  applause(duration = 3) {
    if (!this.canPlay('applause')) return
    if (this.playCustom('applause')) return
    const claps = Math.floor(duration * 28)
    for (let i = 0; i < claps; i++) {
      const t = (i / claps) * duration + Math.random() * 0.05
      const fade = 1 - (t / duration) ** 2
      this.noise({ start: t, dur: 0.05 + Math.random() * 0.04, gain: 0.05 + 0.1 * fade * Math.random(), filter: 1000 + Math.random() * 1800, q: 1.2 })
    }
  }

  firework() {
    if (!this.canPlay('fireworks')) return
    if (this.playCustom('fireworks', { volume: 0.7 })) return
    this.tone(400 + Math.random() * 300, { dur: 0.5, type: 'sine', gain: 0.05, glide: 1600 })
    this.noise({ start: 0.5, dur: 0.6, gain: 0.25, filter: 500, type: 'lowpass' })
    this.noise({ start: 0.55, dur: 0.9, gain: 0.08, filter: 5000, type: 'highpass' })
  }

  /** Gentle looping celebration music. */
  startMusic() {
    if (!this.canPlay('music') || this.music) return
    const custom = this.custom.music
    if (custom) {
      const audio = new Audio(custom)
      audio.loop = true
      audio.volume = Math.min(1, this.volume * 0.5)
      audio.play().catch(() => {})
      this.music = { audio }
      return
    }
    if (!this.ensure()) return
    const chords = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ]
    let step = 0
    const beat = 0.32
    const play = () => {
      const chord = chords[Math.floor(step / 8) % chords.length]
      const note = chord[step % 3] * (step % 8 >= 4 ? 2 : 1)
      this.tone(note, { dur: beat * 0.9, type: 'triangle', gain: 0.045 })
      if (step % 4 === 0) this.tone(chord[0] / 2, { dur: beat * 3.5, type: 'sine', gain: 0.05, attack: 0.04 })
      step++
    }
    const timer = setInterval(play, beat * 1000)
    this.music = { timer }
  }

  stopMusic() {
    if (!this.music) return
    if (this.music.timer) clearInterval(this.music.timer)
    if (this.music.audio) this.music.audio.pause()
    this.music = null
  }

  test(id) {
    const prev = this.enabled[id]
    this.enabled[id] = true
    const wasMuted = this.muted
    this.muted = false
    if (id === 'drum') {
      const stop = this.startDrum()
      setTimeout(stop, 1500)
    } else if (id === 'tick') this.tick()
    else if (id === 'countdown') this.countdownBeep(true)
    else if (id === 'winner') this.winner()
    else if (id === 'applause') this.applause(2)
    else if (id === 'fireworks') this.firework()
    else if (id === 'music') {
      this.stopMusic()
      this.startMusic()
      setTimeout(() => this.stopMusic(), 4000)
    }
    this.enabled[id] = prev
    this.muted = wasMuted
  }
}

export const sound = new SoundEngine()
