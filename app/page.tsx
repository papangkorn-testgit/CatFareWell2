'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

/* ══════════════════════════════════════════
   TYPES
══════════════════════════════════════════ */
interface Particle {
  x: number; y: number
  vx: number; vy: number
  life: number; decay: number
  size: number
  type: 'hearts' | 'sparkles'
  color: string
}

/* ══════════════════════════════════════════
   HELPERS
══════════════════════════════════════════ */
function clamp01(t: number) { return Math.max(0, Math.min(1, t)) }
function easeOut(t: number) { t = clamp01(t); return 1 - Math.pow(1 - t, 3) }
function easeInOut(t: number) {
  t = clamp01(t)
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
}

/* ══════════════════════════════════════════
   CAT COLORS
══════════════════════════════════════════ */
const FUR_BASE  = '#E0822A'
const FUR_LIGHT = '#F4A555'
const EAR_INNER = '#d4917a'
const STRIPE    = 'rgba(160,65,8,0.3)'

/* ══════════════════════════════════════════
   DRAW CAT
══════════════════════════════════════════ */
function drawCat(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, scale: number,
  eyeOpen: number, tailWag: number,
  alpha: number, glow: number,
  wingP: number, fc: number
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  if (glow > 0) {
    ctx.shadowColor = `rgba(240,170,80,${glow * 0.85})`
    ctx.shadowBlur = 30 * glow
  }

  /* tail */
  const ta = Math.sin(tailWag) * 0.52
  ctx.save(); ctx.translate(22, 14); ctx.rotate(ta)
  ctx.strokeStyle = FUR_BASE; ctx.lineWidth = 10; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(24,-8,30,14); ctx.stroke()
  ctx.strokeStyle = FUR_LIGHT; ctx.lineWidth = 5.5
  ctx.beginPath(); ctx.moveTo(18,4); ctx.quadraticCurveTo(26,0,30,14); ctx.stroke()
  ctx.restore()

  /* wings */
  if (wingP > 0) {
    const ws = wingP * 50
    const wAlpha = Math.min(1, wingP * 1.3) * 0.72
    ctx.save(); ctx.globalAlpha = alpha * wAlpha

    const lgr = ctx.createLinearGradient(-16-ws, 0, -16, 0)
    lgr.addColorStop(0, 'rgba(170,200,240,0.0)')
    lgr.addColorStop(1, 'rgba(200,220,255,0.85)')
    ctx.fillStyle = lgr
    ctx.beginPath(); ctx.moveTo(-14,-6)
    ctx.quadraticCurveTo(-14-ws,-18,-14-ws*1.3,10)
    ctx.quadraticCurveTo(-14-ws*0.4,20,-14,20)
    ctx.closePath(); ctx.fill()

    const rgr = ctx.createLinearGradient(16, 0, 16+ws, 0)
    rgr.addColorStop(0, 'rgba(200,220,255,0.85)')
    rgr.addColorStop(1, 'rgba(170,200,240,0.0)')
    ctx.fillStyle = rgr
    ctx.beginPath(); ctx.moveTo(14,-6)
    ctx.quadraticCurveTo(14+ws,-18,14+ws*1.3,10)
    ctx.quadraticCurveTo(14+ws*0.4,20,14,20)
    ctx.closePath(); ctx.fill()

    ctx.strokeStyle = 'rgba(200,225,255,0.5)'; ctx.lineWidth = 1
    for (let f = 0; f < 4; f++) {
      const fp = f / 4
      ctx.beginPath(); ctx.moveTo(-14-ws*0.05, 2+f*4.5); ctx.lineTo(-14-ws*(0.25+fp*0.5), 4+f*6); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(14+ws*0.05, 2+f*4.5); ctx.lineTo(14+ws*(0.25+fp*0.5), 4+f*6); ctx.stroke()
    }
    ctx.restore()
  }

  /* body */
  const bodyGrad = ctx.createRadialGradient(0, 5, 5, 0, 10, 28)
  bodyGrad.addColorStop(0, FUR_LIGHT)
  bodyGrad.addColorStop(1, FUR_BASE)
  ctx.fillStyle = bodyGrad
  ctx.beginPath(); ctx.ellipse(0,10,28,22,0,0,Math.PI*2); ctx.fill()

  ctx.fillStyle = FUR_LIGHT
  ctx.beginPath(); ctx.ellipse(0,14,15,14,0,0,Math.PI*2); ctx.fill()

  ctx.strokeStyle = STRIPE; ctx.lineWidth = 3.5; ctx.lineCap = 'round'
  ;[[-16,2,-12,20],[-5,-2,-3,18],[5,-2,3,18],[16,2,12,20]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke()
  })

  /* head */
  const headGrad = ctx.createRadialGradient(-4,-28,4,0,-22,22)
  headGrad.addColorStop(0, FUR_LIGHT)
  headGrad.addColorStop(1, FUR_BASE)
  ctx.fillStyle = headGrad
  ctx.beginPath(); ctx.ellipse(0,-22,22,20,0,0,Math.PI*2); ctx.fill()

  ctx.strokeStyle = STRIPE; ctx.lineWidth = 2.5
  ;[[-8,-40,-6,-30],[0,-42,0,-32],[8,-40,6,-30]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke()
  })

  ctx.fillStyle = FUR_LIGHT
  ctx.beginPath(); ctx.ellipse(0,-16,11,8,0,0,Math.PI*2); ctx.fill()

  /* ears */
  ;[[-14,-36,-22,-52,-4,-40],[14,-36,22,-52,4,-40]].forEach(([x1,y1,x2,y2,x3,y3]) => {
    ctx.fillStyle = FUR_BASE
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.closePath(); ctx.fill()
  })
  ;[[-13,-38,-19,-50,-6,-41],[13,-38,19,-50,6,-41]].forEach(([x1,y1,x2,y2,x3,y3]) => {
    ctx.fillStyle = EAR_INNER
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.closePath(); ctx.fill()
  })

  /* eyes */
  if (eyeOpen > 0.12) {
    if (glow > 0.2) {
      ctx.save()
      ctx.shadowColor = 'rgba(200,160,40,0.9)'; ctx.shadowBlur = 8 * glow
      ctx.fillStyle = `rgba(200,140,20,${glow * 0.5})`
      ctx.beginPath(); ctx.ellipse(-8,-23,4.5,4.5*eyeOpen,0,0,Math.PI*2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(8,-23,4.5,4.5*eyeOpen,0,0,Math.PI*2); ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = '#201008'
    ctx.beginPath(); ctx.ellipse(-8,-23,4,4*eyeOpen,0,0,Math.PI*2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(8,-23,4,4*eyeOpen,0,0,Math.PI*2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.beginPath(); ctx.arc(-6.5,-24.5,1.2,0,Math.PI*2); ctx.fill()
    ctx.beginPath(); ctx.arc(9.5,-24.5,1.2,0,Math.PI*2); ctx.fill()
  } else {
    ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.arc(-8,-22,3.5,Math.PI,0); ctx.stroke()
    ctx.beginPath(); ctx.arc(8,-22,3.5,Math.PI,0); ctx.stroke()
  }

  /* nose + whiskers */
  ctx.fillStyle = '#d4917a'
  ctx.beginPath(); ctx.moveTo(0,-17); ctx.lineTo(-3,-13.5); ctx.lineTo(3,-13.5); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.9
  ;[[-4,-15,-22,-12],[-4,-13.5,-22,-16],[4,-15,22,-12],[4,-13.5,22,-16]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke()
  })

  /* paws */
  ctx.fillStyle = FUR_BASE
  ctx.beginPath(); ctx.ellipse(-16,28,9,5.5,0,0,Math.PI*2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(16,28,9,5.5,0,0,Math.PI*2); ctx.fill()
  ctx.fillStyle = FUR_LIGHT
  ctx.beginPath(); ctx.ellipse(-16,28,5,3,0,0,Math.PI*2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(16,28,5,3,0,0,Math.PI*2); ctx.fill()

  /* sparkle stars */
  if (glow > 0.35) {
    const starPos: [number,number][] = [[-44,-46],[46,-40],[-50,5],[48,3],[-30,-62],[34,-60],[-8,-62],[10,-58]]
    ctx.fillStyle = `rgba(255,220,80,${glow * 0.85})`
    starPos.forEach(([sx,sy]) => {
      const ox = Math.sin(fc*0.04 + sx)*3.5
      const oy = Math.cos(fc*0.04 + sy)*2.5
      ctx.save(); ctx.translate(sx+ox, sy+oy)
      const r1 = 3.5 * glow, r2 = 1.2 * glow
      ctx.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const r = i % 2 === 0 ? r1 : r2
        if (i === 0) ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r)
        else ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r)
      }
      ctx.closePath(); ctx.fill(); ctx.restore()
    })
  }

  ctx.restore()
}

function drawHearts(ctx: CanvasRenderingContext2D, progress: number, cx: number) {
  const pos: [number,number][] = [[cx-80,0],[cx+50,20],[cx-20,-30],[cx+80,10],[cx+10,-50]]
  for (let i = 0; i < 5; i++) {
    const p = Math.max(0, progress - i * 0.11)
    if (p <= 0) continue
    const a = Math.min(1, p*3) * Math.max(0, 1 - p*0.75)
    const [bx, by] = pos[i]
    ctx.save(); ctx.globalAlpha = a
    ctx.font = `${13 + p*9}px serif`; ctx.textAlign = 'center'
    ctx.fillStyle = `hsl(${340 + i*8},65%,78%)`
    ctx.fillText('♡', bx, by + 240 - p * 55)
    ctx.restore()
  }
}

function drawStarBurst(ctx: CanvasRenderingContext2D, progress: number, cx: number) {
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2
    const dist = 55 + progress * 145
    ctx.save()
    ctx.globalAlpha = Math.max(0, 1 - progress) * 0.75
    ctx.fillStyle = `hsl(${45 + i*4},90%,80%)`
    ctx.beginPath()
    ctx.arc(cx + Math.cos(angle)*dist, 155 + Math.sin(angle)*dist, 2.2, 0, Math.PI*2)
    ctx.fill(); ctx.restore()
  }
}

/* ══════════════════════════════════════════
   AUDIO HELPERS
══════════════════════════════════════════ */
function createReverb(ctx: AudioContext): ConvolverNode {
  const reverb = ctx.createConvolver()
  const len = ctx.sampleRate * 2.5
  const ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const ch = ir.getChannelData(c)
    for (let i = 0; i < len; i++) ch[i] = (Math.random()*2-1) * Math.pow(1 - i/len, 2.8)
  }
  reverb.buffer = ir
  return reverb
}

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
export default function Home() {
  const starFieldRef   = useRef<HTMLDivElement>(null)
  const catCanvasRef   = useRef<HTMLCanvasElement>(null)
  const pCanvasRef     = useRef<HTMLCanvasElement>(null)
  const audioCtxRef    = useRef<AudioContext | null>(null)
  const musicNodesRef  = useRef<AudioNode[]>([])
  const musicPlayingRef = useRef(false)
  const animRunningRef = useRef(false)
  const frameCountRef  = useRef(0)
  const particlesRef   = useRef<Particle[]>([])
  const sfxFlags       = useRef({ heart: false, wings: false, ascend: false, star: false })
  const musicAutoRef   = useRef(false)

  const [message, setMessage]     = useState('')
  const [showAnim, setShowAnim]   = useState(false)
  const [showThank, setShowThank] = useState(false)
  const [btnDisabled, setBtnDisabled] = useState(false)
  const [musicOn, setMusicOn]     = useState(false)

  /* ── star field ── */
  useEffect(() => {
    const el = starFieldRef.current
    if (!el) return
    for (let i = 0; i < 140; i++) {
      const s = document.createElement('div')
      s.className = 'star'
      const sz = Math.random() * 2.2 + 0.4
      s.style.cssText = `width:${sz}px;height:${sz}px;left:${Math.random()*100}%;top:${Math.random()*100}%;--dur:${2+Math.random()*5}s;--delay:${Math.random()*5}s;--min:${0.1+Math.random()*0.3}`
      el.appendChild(s)
    }
  }, [])

  /* ── particle loop ── */
  useEffect(() => {
    const canvas = pCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let rafId: number

    function resize() {
      canvas!.width  = window.innerWidth
      canvas!.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    function loop() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height)
      particlesRef.current = particlesRef.current.filter(p => p.life > 0)
      for (const p of particlesRef.current) {
        p.x += p.vx; p.y += p.vy
        p.vy += 0.04; p.life -= p.decay
        ctx!.globalAlpha = Math.max(0, p.life)
        ctx!.fillStyle = p.color
        if (p.type === 'hearts') {
          ctx!.font = `${p.size}px serif`
          ctx!.textAlign = 'center'
          ctx!.fillText('♡', p.x, p.y)
        } else {
          ctx!.beginPath()
          ctx!.arc(p.x, p.y, p.size, 0, Math.PI*2)
          ctx!.fill()
        }
      }
      ctx!.globalAlpha = 1
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(rafId); window.removeEventListener('resize', resize) }
  }, [])

  /* ── audio context ── */
  function getAudioCtx(): AudioContext {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    }
    return audioCtxRef.current
  }

  const startMusic = useCallback(() => {
    if (musicPlayingRef.current) return
    musicPlayingRef.current = true
    const ctx = getAudioCtx()
    const freqs = [261.63, 329.63, 392.00, 440.00, 523.25, 659.25]
    const masterGain = ctx.createGain()
    masterGain.gain.setValueAtTime(0, ctx.currentTime)
    masterGain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 3)

    const reverb = createReverb(ctx)
    const reverbGain = ctx.createGain()
    reverbGain.gain.value = 0.6
    reverb.connect(reverbGain)
    reverbGain.connect(masterGain)
    masterGain.connect(ctx.destination)

    musicNodesRef.current = [masterGain, reverb, reverbGain]

    let step = 0
    const pattern = [0, 2, 4, 3, 1, 4, 2, 0]
    function scheduleNote() {
      if (!musicPlayingRef.current) return
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freqs[pattern[step % pattern.length]]
      env.gain.setValueAtTime(0, ctx.currentTime)
      env.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.3)
      env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.8)
      osc.connect(env); env.connect(reverb); env.connect(masterGain)
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 3.0)
      musicNodesRef.current.push(osc, env)
      step++
      setTimeout(scheduleNote, 1800 + Math.random() * 900)
    }
    scheduleNote()

    const drone = ctx.createOscillator()
    const droneEnv = ctx.createGain()
    drone.type = 'sine'; drone.frequency.value = 130.81; droneEnv.gain.value = 0.06
    drone.connect(droneEnv); droneEnv.connect(masterGain); drone.start()
    musicNodesRef.current.push(drone, droneEnv)
  }, [])

  const stopMusic = useCallback(() => {
    if (!musicPlayingRef.current) return
    musicPlayingRef.current = false
    const ctx = audioCtxRef.current
    if (!ctx) return
    const mg = musicNodesRef.current[0] as GainNode
    if (mg?.gain) mg.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5)
    setTimeout(() => {
      musicNodesRef.current.forEach(n => { try { n.disconnect() } catch(_) {} })
      musicNodesRef.current = []
    }, 2000)
  }, [])

  /* auto-start music on first touch/click */
  useEffect(() => {
    function handleFirst() {
      if (musicAutoRef.current) return
      musicAutoRef.current = true
      startMusic()
      setMusicOn(true)
    }
    window.addEventListener('click', handleFirst, { once: true })
    window.addEventListener('touchstart', handleFirst, { once: true })
    return () => {
      window.removeEventListener('click', handleFirst)
      window.removeEventListener('touchstart', handleFirst)
    }
  }, [startMusic])

  /* ── sfx ── */
  function sfxHeartReceive() {
    const ctx = getAudioCtx()
    const osc = ctx.createOscillator(); const g = ctx.createGain()
    osc.frequency.value = 660; osc.type = 'sine'
    g.gain.setValueAtTime(0.28, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55)
    osc.connect(g); g.connect(ctx.destination)
    osc.start(); osc.stop(ctx.currentTime + 0.55)
  }

  function sfxWings() {
    const ctx = getAudioCtx()
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random()*2-1) * Math.pow(1 - i/ch.length, 1.5)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2000
    const g = ctx.createGain(); g.gain.value = 0.15
    src.connect(filter); filter.connect(g); g.connect(ctx.destination); src.start()
  }

  /* ── sfxAscend: lullaby ลงต่ำ เศร้า อ่อนโยน ── */
  function sfxAscend() {
    const ctx = getAudioCtx()
    const reverb = createReverb(ctx)
    const masterGain = ctx.createGain()
    masterGain.connect(ctx.destination)
    reverb.connect(masterGain)

    // เสียงหลัก — ค่อยๆ ลงต่ำเหมือน lullaby จบ
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(440, ctx.currentTime)
    osc.frequency.linearRampToValueAtTime(220, ctx.currentTime + 3.8)
    g.gain.setValueAtTime(0, ctx.currentTime)
    g.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.5)
    g.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 2.2)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 4.0)
    osc.connect(g); g.connect(reverb); g.connect(masterGain)
    osc.start(); osc.stop(ctx.currentTime + 4.0)

    // harmony 5th — ให้ความรู้สึกสงบ ไม่โดดเดี่ยว
    const osc2 = ctx.createOscillator()
    const g2 = ctx.createGain()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(293.66, ctx.currentTime + 0.7) // D4
    osc2.frequency.linearRampToValueAtTime(164.81, ctx.currentTime + 3.8) // E3
    g2.gain.setValueAtTime(0, ctx.currentTime + 0.7)
    g2.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 1.2)
    g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 4.2)
    osc2.connect(g2); g2.connect(reverb)
    osc2.start(ctx.currentTime + 0.7); osc2.stop(ctx.currentTime + 4.2)

    // เสียงลมเบาๆ — เหมือนลาจาก
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2.5, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < ch.length; i++) {
      ch[i] = (Math.random()*2-1) * Math.pow(1 - i/ch.length, 2.5)
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'; filter.frequency.value = 500
    const gn = ctx.createGain(); gn.gain.value = 0.05
    src.connect(filter); filter.connect(gn); gn.connect(masterGain)
    src.start(ctx.currentTime + 1.0)

    // โน้ตเศร้า minor — A minor ลงมา
    const sadNotes = [440, 392, 349.23, 329.63] // A4 → G4 → F4 → E4
    sadNotes.forEach((freq, i) => {
      const delay = 0.3 + i * 0.7
      const oscS = ctx.createOscillator()
      const gS = ctx.createGain()
      oscS.type = 'sine'
      oscS.frequency.value = freq * 0.5 // octave ต่ำลง
      const t0 = ctx.currentTime + delay
      gS.gain.setValueAtTime(0, t0)
      gS.gain.linearRampToValueAtTime(0.06, t0 + 0.2)
      gS.gain.exponentialRampToValueAtTime(0.001, t0 + 1.2)
      oscS.connect(gS); gS.connect(reverb)
      oscS.start(t0); oscS.stop(t0 + 1.4)
    })
  }

  /* ── sfxStar: glitter soft — เบา นุ่ม ระยิบ ── */
  function sfxStar() {
    const ctx = getAudioCtx()
    const reverb = createReverb(ctx)
    const master = ctx.createGain()
    master.gain.value = 0.65
    reverb.connect(master); master.connect(ctx.destination)

    // glitter particles — sine เบาๆ กระจาย
    const count = 20
    for (let i = 0; i < count; i++) {
      const delay = Math.random() * 0.7
      const freq = 2800 + Math.random() * 4500
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'; osc.frequency.value = freq
      const t0 = ctx.currentTime + delay
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.05, t0 + 0.018)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18 + Math.random() * 0.2)
      osc.connect(g); g.connect(reverb)
      osc.start(t0); osc.stop(t0 + 0.45)
    }

    // base notes triangle — ให้รู้สึกว่ามีทำนอง ไม่แค่ noise
    const baseNotes = [1046.5, 1318.5, 1567.98, 2093] // C6 E6 G6 C7
    baseNotes.forEach((freq, i) => {
      const t0 = ctx.currentTime + i * 0.14
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'; osc.frequency.value = freq
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.07, t0 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6)
      osc.connect(g); g.connect(reverb); g.connect(master)
      osc.start(t0); osc.stop(t0 + 0.7)
    })
  }

  /* ── spawn particles ── */
  function spawnParticles(cx: number, cy: number, type: 'hearts' | 'sparkles') {
    const count = type === 'hearts' ? 10 : 18
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 0.8 + Math.random() * 2.2
      particlesRef.current.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        life: 1, decay: 0.012 + Math.random() * 0.01,
        size: type === 'hearts' ? 12 + Math.random()*10 : 3 + Math.random()*4,
        type,
        color: type === 'hearts'
          ? `hsl(${340 + Math.random()*30},70%,${70 + Math.random()*20}%)`
          : `hsl(${40 + Math.random()*30},90%,80%)`
      })
    }
  }

  /* ── start animation ── */
  function startAnimation() {
    if (!message.trim()) return
    setBtnDisabled(true)
    setShowAnim(true)
    setShowThank(false)
    animRunningRef.current = true
    frameCountRef.current  = 0
    sfxFlags.current = { heart: false, wings: false, ascend: false, star: false }

    const canvas = catCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const TOTAL = 480
    const wrapEl = canvas.parentElement
    const getCenter = () => {
      if (!wrapEl) return { cx: window.innerWidth/2, cy: window.innerHeight/2 }
      const r = wrapEl.getBoundingClientRect()
      return { cx: r.left + r.width/2, cy: r.top + r.height/2 }
    }

    function render() {
      if (!animRunningRef.current) return
      frameCountRef.current++
      const fc = frameCountRef.current
      const t  = fc / TOTAL
      const W  = canvas!.width
      const cx = W / 2
      const { cx: scx, cy: scy } = getCenter()

      ctx!.clearRect(0, 0, W, canvas!.height)

      if (t <= 0.25) {
        const p = easeOut(t / 0.25)
        drawCat(ctx!, cx, 190 - p*25, 0.72 + p*0.18, p, fc*0.07, p, 0, 0, fc)
        drawHearts(ctx!, t / 0.25, cx)
        if (p > 0.3 && !sfxFlags.current.heart) { sfxFlags.current.heart = true; sfxHeartReceive() }
        if (fc % 18 === 0 && p > 0.2) spawnParticles(scx, scy - 60, 'hearts')

      } else if (t <= 0.55) {
        const p = easeInOut((t - 0.25) / 0.30)
        const bob = Math.sin(fc * 0.055) * 5
        drawCat(ctx!, cx, 168+bob, 0.9, 1, fc*0.10, 1, 0.2+p*0.65, 0, fc)
        ctx!.save()
        ctx!.globalAlpha = p * 0.28
        ctx!.strokeStyle = '#f0b060'; ctx!.lineWidth = 0.8
        ctx!.beginPath(); ctx!.ellipse(cx, 222, 65*p, 16*p, 0, 0, Math.PI*2); ctx!.stroke()
        ctx!.restore()
        if (p > 0.45) {
          const ta = easeOut((p - 0.45) / 0.55)
          ctx!.save(); ctx!.globalAlpha = ta
          ctx!.fillStyle = '#f0d8a0'
          ctx!.font = '500 15px Sarabun, sans-serif'; ctx!.textAlign = 'center'
          ctx!.fillText('ขอบคุณที่รักหนูนะคะ ♡', cx, 286)
          ctx!.restore()
          if (ta > 0.3 && fc % 22 === 0) spawnParticles(scx, scy + 60, 'sparkles')
        }

      } else if (t <= 0.72) {
        const p = easeInOut((t - 0.55) / 0.17)
        const bob = Math.sin(fc * 0.08) * 3
        drawCat(ctx!, cx, 168+bob, 0.9, 0.18, fc*0.14, 1, 0.5+p*0.4, p, fc)
        if (!sfxFlags.current.wings && p > 0.2) { sfxFlags.current.wings = true; sfxWings() }
        ctx!.save(); ctx!.globalAlpha = Math.max(0, 1 - p*2.5)
        ctx!.fillStyle = '#f0d8a0'
        ctx!.font = '500 15px Sarabun, sans-serif'; ctx!.textAlign = 'center'
        ctx!.fillText('ขอบคุณที่รักหนูนะคะ ♡', cx, 286)
        ctx!.restore()

      } else {
        const p = easeInOut((t - 0.72) / 0.28)
        const flyY = 168 - p * 290
        const shrink = 1 - p * 0.72
        drawCat(ctx!, cx, flyY, 0.9*shrink, 0, fc*0.22, 1 - p*0.25, 0.85, 1, fc)
        drawStarBurst(ctx!, p, cx)
        if (!sfxFlags.current.ascend) { sfxFlags.current.ascend = true; sfxAscend() }
        if (fc % 15 === 0 && p < 0.7) spawnParticles(scx, scy + flyY/2, 'sparkles')
        if (p > 0.65) {
          const sa = easeOut((p - 0.65) / 0.35)
          ctx!.save()
          ctx!.shadowColor = '#f0e880'; ctx!.shadowBlur = 22 * sa
          ctx!.fillStyle = `rgba(255,235,100,${sa})`
          ctx!.beginPath(); ctx!.arc(cx, 22, 9*sa, 0, Math.PI*2); ctx!.fill()
          ctx!.restore()
          if (!sfxFlags.current.star && sa > 0.5) {
            sfxFlags.current.star = true; sfxStar()
            spawnParticles(scx, scy - 120, 'sparkles')
          }
        }
      }

      if (fc < TOTAL) requestAnimationFrame(render)
      else { animRunningRef.current = false; setShowThank(true) }
    }
    requestAnimationFrame(render)
  }

  /* ── toggle music ── */
  function toggleMusic() {
    if (musicPlayingRef.current) { stopMusic(); setMusicOn(false) }
    else { startMusic(); setMusicOn(true) }
  }

  /* ══════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════ */
  return (
    <>
      {/* Global styles */}
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --gold: #e8c878;
          --gold-dim: rgba(232,200,120,0.55);
          --gold-faint: rgba(232,200,120,0.18);
          --cream: #f0e8d5;
          --text-dim: rgba(240,232,213,0.45);
          --bg-deep: #060a12;
        }
        html, body {
          height: 100%; background: var(--bg-deep); color: var(--cream);
          font-family: 'Sarabun', sans-serif; font-weight: 300;
          overflow-x: hidden; -webkit-font-smoothing: antialiased;
        }
        .nebula {
          position: fixed; inset: 0; z-index: 0; pointer-events: none;
        }
        .nebula::before {
          content: ''; position: absolute; inset: -20%;
          background:
            radial-gradient(ellipse 60% 40% at 20% 20%, rgba(80,60,140,0.22) 0%, transparent 70%),
            radial-gradient(ellipse 50% 60% at 80% 70%, rgba(40,70,130,0.18) 0%, transparent 70%),
            radial-gradient(ellipse 70% 50% at 50% 90%, rgba(120,60,80,0.12) 0%, transparent 70%);
          animation: nebulaDrift 30s ease-in-out infinite alternate;
        }
        @keyframes nebulaDrift {
          from { transform: scale(1) rotate(0deg); }
          to   { transform: scale(1.08) rotate(2deg); }
        }
        .star-field { position: fixed; inset: 0; z-index: 1; pointer-events: none; }
        .star {
          position: absolute; border-radius: 50%; background: white;
          animation: twinkle var(--dur, 3s) ease-in-out var(--delay, 0s) infinite alternate;
        }
        @keyframes twinkle {
          from { opacity: var(--min, 0.2); transform: scale(1); }
          to   { opacity: 0.9; transform: scale(1.4); }
        }
        .shoot-wrap { position: fixed; inset: 0; z-index: 2; pointer-events: none; overflow: hidden; }
        .shooting-star {
          position: absolute; width: 120px; height: 1.5px;
          background: linear-gradient(90deg, white, transparent);
          border-radius: 2px; opacity: 0;
          top: 18%; left: -140px;
          animation: shoot 12s ease-in 4s infinite;
          transform: rotate(-22deg);
        }
        @keyframes shoot {
          0%  { left: -140px; opacity: 0; }
          5%  { opacity: 0.9; }
          35% { left: 110%; opacity: 0; }
          100%{ left: 110%; opacity: 0; }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn { to { opacity: 1; } }
        @keyframes musicPulse {
          0%,100% { transform: scale(1); }
          50%     { transform: scale(1.15); }
        }
        .paw { opacity: 0; animation: pawAppear 0.5s ease forwards; }
        .paw:nth-child(1) { animation-delay: 0.8s; }
        .paw:nth-child(2) { animation-delay: 1.0s; }
        .paw:nth-child(3) { animation-delay: 1.2s; }
        @keyframes pawAppear {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 0.35; transform: translateY(0); }
        }
        textarea::placeholder { color: rgba(240,232,213,0.2); }
        textarea:focus {
          border-color: rgba(232,200,120,0.45) !important;
          box-shadow: 0 0 0 3px rgba(232,200,120,0.06), inset 0 0 20px rgba(232,200,120,0.03) !important;
        }
        .send-btn:not(:disabled):hover, .send-btn:not(:disabled):active {
          background: rgba(232,200,120,0.15) !important;
          box-shadow: 0 0 20px rgba(232,200,120,0.12) !important;
        }
      `}</style>

      {/* Google Fonts */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=Sarabun:wght@200;300;400&display=swap" rel="stylesheet" />

      {/* Music button */}
      <button
        onClick={toggleMusic}
        aria-label="toggle music"
        style={{
          position:'fixed', top:'max(env(safe-area-inset-top), 16px)', right:'1.2rem',
          zIndex:100,
          background:'rgba(10,14,25,0.65)', backdropFilter:'blur(10px)',
          border:'0.5px solid rgba(232,200,120,0.18)',
          borderRadius:'50%', width:40, height:40,
          display:'flex', alignItems:'center', justifyContent:'center',
          cursor:'pointer', color:'#e8c878', fontSize:'1rem',
          transition:'all 0.3s', opacity:0,
          animation:'fadeIn 1s ease forwards 2s',
        }}
      >
        <span style={{ animation: musicOn ? 'musicPulse 1.2s ease-in-out infinite' : 'none' }}>
          {musicOn ? '♫' : '♪'}
        </span>
      </button>

      {/* Nebula + Stars */}
      <div className="nebula" />
      <div className="star-field" ref={starFieldRef} />
      <div className="shoot-wrap"><div className="shooting-star" /></div>

      {/* Particle canvas */}
      <canvas
        ref={pCanvasRef}
        style={{ position:'fixed', inset:0, zIndex:5, pointerEvents:'none', width:'100%', height:'100%' }}
      />

      {/* Main */}
      <main style={{
        position:'relative', zIndex:10,
        maxWidth:560, margin:'0 auto',
        padding:'0 1.5rem',
        paddingTop:'max(env(safe-area-inset-top), 0px)',
        paddingBottom:'max(env(safe-area-inset-bottom), 5rem)',
        display:'flex', flexDirection:'column', alignItems:'center',
        gap:'2rem', minHeight:'100dvh',
      }}>

        {/* Header */}
        <div style={{ textAlign:'center', paddingTop:'3.5rem', opacity:0, animation:'fadeUp 1.2s ease forwards 0.4s' }}>
          <div style={{ display:'flex', gap:'0.5rem', justifyContent:'center', marginBottom:'1.2rem' }}>
            {['🐾','🐾','🐾'].map((p,i) => <span key={i} className="paw" style={{ fontSize:'0.75rem' }}>{p}</span>)}
          </div>
          <h1 style={{
            fontFamily:"'Cormorant Garamond', serif",
            fontSize:'clamp(1.6rem, 5vw, 2.2rem)',
            fontWeight:300, color:'#f0e8d5',
            letterSpacing:'0.04em', lineHeight:1.3,
          }}>บอกให้น้องแมวได้ยิน</h1>
          <p style={{
            marginTop:'0.9rem',
            fontSize:'clamp(0.82rem, 2.5vw, 0.9rem)',
            color:'rgba(240,232,213,0.45)',
            fontWeight:200, lineHeight:1.9, letterSpacing:'0.03em',
          }}>
            ถ้าอยากบอกอะไรน้องสักอย่าง<br/>
            ตรงนี้น้องรับฟังอยู่นะ
          </p>
          <div style={{
            width:32, height:'0.5px',
            background:'linear-gradient(90deg, transparent, rgba(232,200,120,0.55), transparent)',
            margin:'0.5rem auto 0', opacity:0, animation:'fadeUp 1s ease forwards 1.5s',
          }} />
        </div>

        {/* Input block — ซ่อนเมื่อกดส่งแล้ว */}
        <div style={{
          width:'100%', opacity:0, animation:'fadeUp 1.2s ease forwards 0.8s',
          display: showAnim ? 'none' : 'block',
        }}>
          <label style={{
            display:'block', fontSize:'0.72rem',
            color:'rgba(240,232,213,0.45)',
            letterSpacing:'0.15em', textTransform:'uppercase', marginBottom:'0.65rem',
          }}>
            ความรู้สึกของคุณ
          </label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            maxLength={400}
            placeholder="หนูรักน้องมากนะ... ขอบคุณที่อยู่เคียงข้างตลอดมา"
            style={{
              width:'100%', minHeight:120,
              background:'rgba(255,255,255,0.03)',
              border:'0.5px solid rgba(232,200,120,0.2)',
              borderRadius:14, padding:'1rem 1.1rem',
              color:'#f0e8d5',
              fontFamily:"'Sarabun', sans-serif",
              fontSize:'clamp(0.92rem, 2.8vw, 1rem)',
              fontWeight:300, lineHeight:1.85,
              resize:'none', outline:'none',
              transition:'border-color 0.3s, box-shadow 0.3s',
              WebkitAppearance:'none',
            }}
          />
          <div style={{
            display:'flex', justifyContent:'flex-end',
            marginTop:'0.35rem', fontSize:'0.72rem',
            color:'rgba(240,232,213,0.35)', letterSpacing:'0.05em',
          }}>
            {message.length} / 400
          </div>
          <button
            className="send-btn"
            onClick={startAnimation}
            disabled={btnDisabled}
            style={{
              marginTop:'0.85rem', width:'100%', padding:'0.9rem',
              background:'rgba(232,200,120,0.08)',
              border:'0.5px solid rgba(232,200,120,0.38)',
              borderRadius:12, color:'#e8c878',
              fontFamily:"'Sarabun', sans-serif",
              fontSize:'clamp(0.88rem, 2.8vw, 0.95rem)',
              fontWeight:300, letterSpacing:'0.1em',
              cursor: btnDisabled ? 'default' : 'pointer',
              opacity: btnDisabled ? 0.35 : 1,
              transition:'all 0.35s',
              WebkitTapHighlightColor:'transparent',
            }}
          >
            ✦ &nbsp;ส่งให้น้องแมว
          </button>
        </div>

        {/* Cat canvas + Thank you — canvas อยู่ใน DOM ตลอด ref พร้อมเสมอ */}
        <div style={{
          width:'100%', display:'flex',
          flexDirection:'column', alignItems:'center', gap:'1.5rem',
          visibility: showAnim ? 'visible' : 'hidden',
          height: showAnim ? 'auto' : 0,
          overflow: showAnim ? 'visible' : 'hidden',
          animation: showAnim ? 'fadeUp 0.9s ease forwards' : 'none',
        }}>
          <canvas
            ref={catCanvasRef}
            width={360} height={320}
            style={{ width:'100%', maxWidth:360, height:'auto', borderRadius:16 }}
          />
          <div style={{
            textAlign:'center',
            opacity: showThank ? 1 : 0,
            transition:'opacity 1.2s ease',
            fontFamily:"'Cormorant Garamond', serif",
            fontStyle:'italic',
            fontSize:'clamp(1rem, 3.2vw, 1.2rem)',
            color:'#e8c878', lineHeight:2, padding:'0 1rem',
          }}>
            &ldquo;ขอบคุณที่รักหนู<br/>
            หนูจะรักคุณจากดาวแมวเสมอ&nbsp;✦&rdquo;
          </div>
        </div>

        {/* Footer stars */}
        <div style={{
          display:'flex', gap:'0.6rem', justifyContent:'center',
          opacity:0, animation:'fadeUp 1s ease forwards 1.8s',
        }}>
          {['✦','✦','✦','✦','✦'].map((s,i) => (
            <span key={i} style={{ fontSize:'0.55rem', opacity:0.25 }}>{s}</span>
          ))}
        </div>

        <div style={{ height:'env(safe-area-inset-bottom, 0)' }} />
      </main>
    </>
  )
}