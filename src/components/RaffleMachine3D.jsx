import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { useTheme } from '../theme/ThemeContext.jsx'
import { sound } from '../utils/sound.js'

/*
 * Classic 3D raffle drum.
 * The winner is decided BEFORE this component animates (see useRaffle).
 * This component only visualises the outcome: it spins, slows down, then
 * dispenses a golden ticket printed with the winner's ticket number.
 */

const AXLE_Y = 2.15
const DRUM_R = 1.2
const DRUM_LEN = 2.5
const TICKETS = 64

function Environment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

/** Cylinder strut between two points. */
function Strut({ from, to, radius = 0.07, material }) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const dir = b.clone().sub(a)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())
    return { position: a.add(b).multiplyScalar(0.5), quaternion: q, length: dir.length() }
  }, [from, to])
  return (
    <mesh position={position} quaternion={quaternion} material={material} castShadow>
      <cylinderGeometry args={[radius, radius, length, 16]} />
    </mesh>
  )
}

function makeShadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,0.65)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function makeTicketTexture(ticket, primary) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 512, 256)
  g.addColorStop(0, '#fff4c4')
  g.addColorStop(0.45, '#e9b949')
  g.addColorStop(1, '#a6740a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#5b3d00'
  ctx.lineWidth = 6
  ctx.setLineDash([14, 10])
  ctx.strokeRect(16, 16, 480, 224)
  ctx.setLineDash([])
  ctx.fillStyle = '#4a3200'
  ctx.textAlign = 'center'
  ctx.font = '700 30px Georgia, serif'
  ctx.fillText('★  WINNING TICKET  ★', 256, 70)
  ctx.font = '800 104px Georgia, serif'
  ctx.fillStyle = primary || '#3a2600'
  ctx.strokeStyle = '#3a2600'
  ctx.lineWidth = 3
  const label = ticket ? `#${ticket}` : '★'
  ctx.fillText(label, 256, 185, 460)
  ctx.strokeText(label, 256, 185, 460)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Animation timeline shared across sub-components via a ref. */
function useTimeline(spinning, duration) {
  const tl = useRef({ t: 0, active: false, angle: 0, speed: 0 })
  useEffect(() => {
    tl.current.t = 0
    tl.current.active = !!spinning
  }, [spinning, duration])
  return tl
}

function speedAt(t, duration) {
  const p = t / duration
  const max = 9
  if (p < 0.15) return max * (p / 0.15) ** 1.5
  if (p < 0.5) return max
  if (p < 0.8) return max * (1 - (p - 0.5) / 0.3) ** 2
  return 0
}

function Machine({ spinning, duration, ticket, onDone, idle, colors }) {
  const drum = useRef()
  const crank = useRef()
  const ticketsRef = useRef()
  const winTicket = useRef()
  const spot = useRef()
  const root = useRef()
  const doneRef = useRef(false)
  const tickAcc = useRef(0)
  const tl = useTimeline(spinning, duration)

  useEffect(() => {
    doneRef.current = false
  }, [spinning, duration, ticket])

  const mats = useMemo(
    () => ({
      gold: new THREE.MeshStandardMaterial({ color: '#d9a62e', metalness: 1, roughness: 0.22, envMapIntensity: 1.4 }),
      goldDark: new THREE.MeshStandardMaterial({ color: '#9c6f12', metalness: 1, roughness: 0.35, envMapIntensity: 1.2 }),
      lacquer: new THREE.MeshPhysicalMaterial({ color: new THREE.Color(colors.secondary).multiplyScalar(0.35), metalness: 0.2, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2, clearcoat: 1 }),
      glow: new THREE.MeshStandardMaterial({ color: colors.primary, emissive: colors.primary, emissiveIntensity: 1.6, toneMapped: false }),
      ticket: new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide }),
    }),
    [colors.primary, colors.secondary],
  )
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  const shadowTex = useMemo(makeShadowTexture, [])
  const winTex = useMemo(() => makeTicketTexture(ticket, '#3a2600'), [ticket])
  useEffect(() => () => winTex.dispose(), [winTex])

  // Ticket particles state (positions in drum-centred cylindrical coordinates).
  const ticketState = useMemo(() => {
    const palette = [colors.primary, colors.secondary, colors.accent, '#ffffff', '#ef4444', '#22c55e', '#38bdf8']
    return Array.from({ length: TICKETS }, (_, i) => {
      const rest = -Math.PI / 2 + (Math.random() - 0.5) * 1.5
      return {
        theta: rest,
        rest,
        r: 0.55 + Math.random() * 0.5,
        x: (Math.random() - 0.5) * (DRUM_LEN - 0.4),
        w: 0.6 + Math.random() * 0.8,
        rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(8),
        color: new THREE.Color(palette[i % palette.length]),
        phase: Math.random() * 10,
      }
    })
  }, [colors.primary, colors.secondary, colors.accent])

  useEffect(() => {
    const mesh = ticketsRef.current
    if (!mesh) return
    ticketState.forEach((s, i) => mesh.setColorAt(i, s.color))
    mesh.instanceColor.needsUpdate = true
  }, [ticketState])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const T = tl.current
    let speed = idle ? 0.25 : 0.12
    let dispense = 0
    if (T.active) {
      T.t += dt
      speed = speedAt(T.t, duration)
      const start = duration * 0.8
      dispense = THREE.MathUtils.clamp((T.t - start) / (duration * 0.2), 0, 1)
      if (T.t >= duration + 0.4 && !doneRef.current) {
        doneRef.current = true
        onDone?.()
      }
      tickAcc.current += speed * dt
      if (tickAcc.current > 2.2) {
        tickAcc.current = 0
        sound.tick()
      }
    }
    T.speed = THREE.MathUtils.lerp(T.speed, speed, T.active ? 1 : 0.05)
    T.angle += T.speed * dt
    if (drum.current) drum.current.rotation.x = T.angle
    if (crank.current) crank.current.rotation.x = T.angle

    // Gentle presentation sway.
    if (root.current) root.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * (idle ? 0.35 : 0.12)

    // Tickets tumble with the drum, then settle at the bottom.
    const mesh = ticketsRef.current
    if (mesh) {
      const agitation = THREE.MathUtils.clamp(T.speed / 6, 0, 1)
      ticketState.forEach((s, i) => {
        if (agitation > 0.05) {
          s.theta += T.speed * s.w * dt
          s.rot.x += s.spin.x * dt * agitation
          s.rot.y += s.spin.y * dt * agitation
          s.rot.z += s.spin.z * dt * agitation
        } else {
          // Settle: move forward to the nearest resting angle.
          let target = s.rest
          while (target < s.theta - Math.PI) target += Math.PI * 2
          s.theta = THREE.MathUtils.lerp(s.theta, target, 0.04)
        }
        const r = Math.min(DRUM_R - 0.15, s.r + Math.sin(state.clock.elapsedTime * 3 + s.phase) * 0.18 * agitation)
        // Gravity: at low agitation tickets sit low regardless of angle.
        const y = Math.sin(s.theta) * r
        const z = Math.cos(s.theta) * r
        dummy.position.set(s.x + Math.sin(s.phase + state.clock.elapsedTime) * 0.1 * agitation, y, z)
        dummy.rotation.copy(s.rot)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }

    // Winning ticket rises out of the drum and flies to the camera.
    if (winTicket.current) {
      const e = 1 - (1 - dispense) ** 3
      winTicket.current.visible = dispense > 0
      winTicket.current.position.set(0, AXLE_Y + 0.2 - e * 0.9 + Math.sin(e * Math.PI) * 1.2, e * 3.2)
      winTicket.current.rotation.set(-0.15 * e, (1 - e) * Math.PI * 4, (1 - e) * 0.6)
      winTicket.current.scale.setScalar(0.3 + e * 1.1)
    }
    if (spot.current) spot.current.intensity = THREE.MathUtils.lerp(spot.current.intensity, dispense > 0 ? 160 : 40, 0.08)
  })

  // Rods along the octagonal drum edges.
  const rods = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8
        return [0, Math.sin(a) * DRUM_R, Math.cos(a) * DRUM_R]
      }),
    [],
  )

  return (
    <group ref={root}>
      {/* soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <planeGeometry args={[7, 5]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* pedestal */}
      <mesh position={[0, 0.18, 0]} material={mats.lacquer}>
        <cylinderGeometry args={[2.25, 2.4, 0.36, 64]} />
      </mesh>
      <mesh position={[0, 0.37, 0]} material={mats.gold}>
        <cylinderGeometry args={[2.05, 2.25, 0.06, 64]} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glow}>
        <torusGeometry args={[2.33, 0.025, 12, 96]} />
      </mesh>
      <mesh position={[0, 0.5, 0]} material={mats.goldDark}>
        <cylinderGeometry args={[1.5, 1.7, 0.2, 48]} />
      </mesh>

      {/* A-frame stands */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Strut from={[side * 1.55, 0.55, 0.75]} to={[side * 1.55, AXLE_Y, 0]} material={mats.gold} radius={0.075} />
          <Strut from={[side * 1.55, 0.55, -0.75]} to={[side * 1.55, AXLE_Y, 0]} material={mats.gold} radius={0.075} />
          <Strut from={[side * 1.55, 1.05, 0.48]} to={[side * 1.55, 1.05, -0.48]} material={mats.goldDark} radius={0.04} />
          <mesh position={[side * 1.55, AXLE_Y, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.gold}>
            <cylinderGeometry args={[0.17, 0.17, 0.16, 24]} />
          </mesh>
        </group>
      ))}

      {/* axle */}
      <mesh position={[0, AXLE_Y, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.goldDark}>
        <cylinderGeometry args={[0.06, 0.06, 3.7, 16]} />
      </mesh>

      {/* rotating drum */}
      <group ref={drum} position={[0, AXLE_Y, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.glass} renderOrder={2}>
          <cylinderGeometry args={[DRUM_R, DRUM_R, DRUM_LEN, 8, 1, true]} />
        </mesh>
        {rods.map((p, i) => (
          <mesh key={i} position={p} rotation={[0, 0, Math.PI / 2]} material={mats.gold}>
            <cylinderGeometry args={[0.035, 0.035, DRUM_LEN, 8]} />
          </mesh>
        ))}
        {[-1, 1].map((side) => (
          <group key={side} position={[(side * DRUM_LEN) / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh material={mats.gold} rotation={[0, 0, Math.PI / 8]}>
              <torusGeometry args={[DRUM_R, 0.08, 12, 8]} />
            </mesh>
            {/* spokes */}
            {Array.from({ length: 8 }, (_, k) => (
              <mesh key={k} rotation={[0, 0, (k / 8) * Math.PI * 2]} position={[0, 0, 0]} material={mats.goldDark}>
                <boxGeometry args={[0.05, DRUM_R * 2 - 0.1, 0.03]} />
              </mesh>
            ))}
            <mesh material={mats.gold} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.28, 0.28, 0.1, 32]} />
            </mesh>
            <mesh material={mats.glow} rotation={[0, 0, Math.PI / 8]}>
              <torusGeometry args={[DRUM_R * 0.55, 0.018, 8, 8]} />
            </mesh>
          </group>
        ))}
        {/* hatch */}
        <mesh position={[0, 0, DRUM_R * Math.cos(Math.PI / 8) + 0.01]} material={mats.gold}>
          <torusGeometry args={[0.3, 0.025, 8, 4]} />
        </mesh>
      </group>

      {/* crank */}
      <group ref={crank} position={[2.0, AXLE_Y, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.gold}>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 24]} />
        </mesh>
        <mesh position={[0.05, 0.32, 0]} material={mats.gold}>
          <boxGeometry args={[0.06, 0.65, 0.09]} />
        </mesh>
        <mesh position={[0.2, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.lacquer}>
          <cylinderGeometry args={[0.07, 0.07, 0.32, 16]} />
        </mesh>
      </group>

      {/* tickets inside the drum (not rotated with the drum: gravity stays down) */}
      <group position={[0, AXLE_Y, 0]}>
        <instancedMesh ref={ticketsRef} args={[null, null, TICKETS]} material={mats.ticket}>
          <boxGeometry args={[0.3, 0.15, 0.012]} />
        </instancedMesh>
      </group>

      {/* dispensed winning ticket */}
      <mesh ref={winTicket} visible={false}>
        <boxGeometry args={[1.2, 0.6, 0.02]} />
        <meshStandardMaterial attach="material-0" color="#c99a2e" metalness={0.8} roughness={0.3} />
        <meshStandardMaterial attach="material-1" color="#c99a2e" metalness={0.8} roughness={0.3} />
        <meshStandardMaterial attach="material-2" color="#c99a2e" metalness={0.8} roughness={0.3} />
        <meshStandardMaterial attach="material-3" color="#c99a2e" metalness={0.8} roughness={0.3} />
        <meshStandardMaterial attach="material-4" map={winTex} emissive="#ffcf4d" emissiveMap={winTex} emissiveIntensity={0.35} roughness={0.35} metalness={0.3} />
        <meshStandardMaterial attach="material-5" map={winTex} roughness={0.4} metalness={0.3} />
      </mesh>

      <spotLight ref={spot} position={[0, 7, 4]} angle={0.45} penumbra={0.6} intensity={40} color={colors.accent} distance={20} decay={1.5} />
    </group>
  )
}

function Sparkles({ color }) {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const n = 120
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9
      pos[i * 3 + 1] = Math.random() * 5
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])
  useFrame((s) => {
    if (ref.current) {
      ref.current.rotation.y = s.clock.elapsedTime * 0.05
      ref.current.material.opacity = 0.55 + Math.sin(s.clock.elapsedTime * 2) * 0.25
    }
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.045} color={color} transparent opacity={0.7} depthWrite={false} sizeAttenuation />
    </points>
  )
}

export default function RaffleMachine3D({ spinning = false, duration = 6, targets = [], onDone, idle = false, compact = false, className = '' }) {
  const { theme } = useTheme()
  const colors = theme.colors
  const ticket = targets?.[0]?.ticket
  return (
    <div className={`absolute inset-0 ${className}`} role="img" aria-label={spinning ? 'Raffle drum spinning' : '3D raffle drum'}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: compact ? [0, 2.6, 8.2] : [0, 2.5, 7.6], fov: compact ? 36 : 40 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, powerPreference: 'high-performance' }}
        onCreated={({ camera }) => camera.lookAt(0, 1.55, 0)}
      >
        <Environment />
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 6, 5]} intensity={1.6} />
        <pointLight position={[-4, 3, -2]} intensity={25} color={colors.secondary} />
        <pointLight position={[4, 1.5, 3]} intensity={18} color={colors.primary} />
        <Machine spinning={spinning} duration={duration} ticket={ticket} onDone={onDone} idle={idle} colors={colors} />
        <Sparkles color={colors.accent} />
      </Canvas>
    </div>
  )
}
