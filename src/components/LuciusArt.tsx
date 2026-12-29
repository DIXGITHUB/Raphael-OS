import { useMemo, useState } from 'react'
import { addDays, DAYS_SHORT, fmtLong, range, weekStart } from '../lib/dates'
import { PULITAS_ROOMS, roomLabel, roomLevel, skyPhase, type BunnyMood } from '../lib/lucius'
import type { Habit, HabitLog, LuciusAccessory, LuciusRoom, LuciusState } from '../lib/types'

export function LuciusCat({
  mood = 'idle',
  accessory = 'none',
  size = 160,
  onPet,
}: {
  mood?: BunnyMood
  accessory?: LuciusAccessory
  size?: number
  onPet?: () => void
}) {
  const isSad = mood === 'sad'
  const isSleep = mood === 'sleeping'
  const isHappy = mood === 'happy' || mood === 'petting'
  const isEating = mood === 'eating'

  return (
    <button
      type="button"
      className={`pulita-btn mood-${mood}`}
      onClick={onPet}
      aria-label="Acariciar a Lucius"
      title="Toca a Lucius para acariciarlo 🐾"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 180 180" width={size} height={size} className="pulita-svg">
        <ellipse cx="90" cy="162" rx="46" ry="9" fill="rgba(60,40,20,0.12)" />

        <g className="pulita-body-group">
          {/* Cola peluda crema/rubia que se mueve */}
          <path
            className="lucius-tail"
            d="M126 144 C156 142 164 112 146 98 C136 90 128 102 135 112 C142 122 134 132 122 134 Z"
            fill="#ebd0a4"
            stroke="#d2a973"
            strokeWidth="2"
          />

          {/* Cuerpo peludito crema/dorado */}
          <ellipse cx="90" cy="130" rx="41" ry="33" fill="#f0d6ac" stroke="#d4ab74" strokeWidth="2" />
          {/* Rayitas suaves en el lomo */}
          <path d="M54 122 Q64 118 70 124 M110 124 Q118 118 126 122" stroke="#cf9559" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.65" />

          {/* Melena peludita del pecho (muy característico de la foto real de Lucius) */}
          <path
            d="M62 114 Q70 132 76 126 Q82 142 90 134 Q98 142 104 126 Q110 132 118 114 Q104 106 90 108 Q76 106 62 114 Z"
            fill="#fbf0dc"
          />

          {/* Patitas delanteras colgando/apoyadas */}
          <ellipse cx="70" cy="153" rx="13" ry="11" fill="#f7e6c9" stroke="#d4ab74" strokeWidth="1.8" />
          <ellipse cx="110" cy="153" rx="13" ry="11" fill="#f7e6c9" stroke="#d4ab74" strokeWidth="1.8" />
          <path d="M66 155 L66 160 M72 156 L72 161 M108 156 L108 161 M114 155 L114 160" stroke="#c89a64" strokeWidth="1.5" strokeLinecap="round" />

          {/* Bufanda cozy */}
          {accessory === 'bufanda' && (
            <g>
              <path d="M56 108 Q90 122 124 108 L120 120 Q90 132 60 120 Z" fill="#dc2626" />
              <path d="M104 116 L116 142 L103 144 L94 120 Z" fill="#b91c1c" />
              <path d="M68 114 L74 122 M86 118 L92 126" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          )}

          {/* Orejas puntiagudas de gato */}
          <g className={`pulita-ear-l ${isSad ? 'droopy-l' : ''}`}>
            <path d="M52 72 L46 32 Q46 25 54 29 L78 52 Z" fill="#edd0a1" stroke="#cf9d63" strokeWidth="2" strokeLinejoin="round" />
            <path d="M54 64 L51 38 L71 53 Z" fill="#e8a7a3" opacity="0.88" />
          </g>
          <g className={`pulita-ear-r ${isSad ? 'droopy-r' : ''}`}>
            <path d="M128 72 L134 32 Q134 25 126 29 L102 52 Z" fill="#edd0a1" stroke="#cf9d63" strokeWidth="2" strokeLinejoin="round" />
            <path d="M126 64 L129 38 L109 53 Z" fill="#e8a7a3" opacity="0.88" />
          </g>

          {/* Cabeza peludita con mechones en las mejillas */}
          <path
            d="M46 84 C44 58 64 46 90 46 C116 46 136 58 134 84 C138 92 132 104 122 108 C112 115 102 118 90 118 C78 118 68 115 58 108 C48 104 42 92 46 84 Z"
            fill="#f4dcb6"
            stroke="#d4ab74"
            strokeWidth="2"
          />

          {/* Rayitas tabby en la frente (forma de M como en ambas fotos) */}
          <path d="M84 50 L87 64 M90 48 L90 66 M96 50 L93 64" stroke="#cc8d50" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
          <path d="M74 54 Q78 60 80 65 M106 54 Q102 60 100 65" stroke="#cc8d50" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.7" />
          {/* Rayitas en las mejillas */}
          <path d="M49 88 L59 90 M48 95 L58 95 M131 88 L121 90 M132 95 L122 95" stroke="#cc8d50" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />

          {/* Banda gym */}
          {accessory === 'banda' && (
            <g>
              <path d="M51 64 Q90 54 129 64 L128 73 Q90 63 52 73 Z" fill="#f59e0b" />
              <circle cx="90" cy="64" r="4" fill="#fff" />
            </g>
          )}

          {/* Hocico blanquito */}
          <ellipse cx="83" cy="99" rx="9" ry="6.5" fill="#fffaf2" />
          <ellipse cx="97" cy="99" rx="9" ry="6.5" fill="#fffaf2" />

          {/* Ojos grandes verde-oliva / ámbar (fieles a las 2 fotos de Lucius) */}
          <g className="pulita-eyes">
            {isSleep ? (
              <>
                <path d="M62 83 Q72 90 81 83" stroke="#4a4035" strokeWidth="2.8" fill="none" strokeLinecap="round" />
                <path d="M99 83 Q108 90 118 83" stroke="#4a4035" strokeWidth="2.8" fill="none" strokeLinecap="round" />
              </>
            ) : isHappy ? (
              <>
                <path d="M62 85 Q72 75 81 85" stroke="#4a4035" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M99 85 Q108 75 118 85" stroke="#4a4035" strokeWidth="3" fill="none" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="71" cy="82" rx="9.5" ry="9" fill="#5e6538" stroke="#363228" strokeWidth="1.5" />
                <ellipse cx="109" cy="82" rx="9.5" ry="9" fill="#5e6538" stroke="#363228" strokeWidth="1.5" />
                <ellipse cx="71" cy="82" rx="5.2" ry="6.2" fill="#181816" />
                <ellipse cx="109" cy="82" rx="5.2" ry="6.2" fill="#181816" />
                <circle cx="74" cy="78" r="2.7" fill="#fff" />
                <circle cx="112" cy="78" r="2.7" fill="#fff" />
              </>
            )}
          </g>

          {/* Lentes de lectura */}
          {accessory === 'lentes' && (
            <g stroke="#334155" strokeWidth="2.3" fill="rgba(255,255,255,0.22)">
              <circle cx="71" cy="82" r="13" />
              <circle cx="109" cy="82" r="13" />
              <line x1="84" y1="82" x2="96" y2="82" />
            </g>
          )}

          {/* Naricita rosada triangular */}
          <g className="pulita-nose">
            <path d="M85 92 Q90 90 95 92 L90 97 Z" fill="#df8e8b" />
          </g>

          {/* Boquita */}
          {isEating ? (
            <ellipse cx="90" cy="104" rx="5" ry="4" fill="#d97777" />
          ) : isSad ? (
            <path d="M84 105 Q90 100 96 105" stroke="#7d5c45" strokeWidth="2" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M83 101 Q86.5 105 90 101 Q93.5 105 97 101" stroke="#7d5c45" strokeWidth="2" fill="none" strokeLinecap="round" />
          )}

          {/* Bigotes blancos largos */}
          <g stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" opacity="0.95">
            <line x1="74" y1="97" x2="34" y2="92" />
            <line x1="74" y1="101" x2="32" y2="103" />
            <line x1="75" y1="104" x2="38" y2="112" />
            <line x1="106" y1="97" x2="146" y2="92" />
            <line x1="106" y1="101" x2="148" y2="103" />
            <line x1="105" y1="104" x2="142" y2="112" />
          </g>

          {/* Sombrero Mago */}
          {accessory === 'mago' && (
            <g transform="translate(0,-6)">
              <ellipse cx="90" cy="54" rx="36" ry="7" fill="#1e1b2e" />
              <path d="M68 52 L73 16 L107 16 L112 52 Z" fill="#27233a" />
              <rect x="70" y="42" width="40" height="7" rx="2" fill="#d97706" />
              <text x="86" y="34" fontSize="11" fill="#fde68a">✦</text>
            </g>
          )}

          {/* Corona 66 días */}
          {accessory === 'corona' && (
            <path d="M68 48 L72 28 L82 40 L90 24 L98 40 L108 28 L112 48 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
          )}

          {/* Pececito al comer */}
          {isEating && (
            <text x="108" y="114" fontSize="22">🐟</text>
          )}
        </g>

        {mood === 'petting' && (
          <g className="pulita-hearts">
            <text x="26" y="48" fontSize="18">💛</text>
            <text x="136" y="44" fontSize="16">🐾</text>
          </g>
        )}
        {isSleep && (
          <g className="pulita-zzz">
            <text x="130" y="46" fontSize="16" fill="#64748b" fontWeight="700">Z</text>
            <text x="142" y="34" fontSize="12" fill="#94a3b8" fontWeight="700">z</text>
          </g>
        )}
        {(mood === 'happy') && (
          <g className="pulita-sparkles">
            <text x="22" y="44" fontSize="16">✨</text>
            <text x="140" y="42" fontSize="16">✨</text>
          </g>
        )}
      </svg>
    </button>
  )
}


function RoomDecor({ id, level }: { id: LuciusRoom; level: number }) {
  const items: Record<LuciusRoom, string[]> = {
    gimnasio: ['🧘', '🏋️', '⚡', '🏆', '👑'],
    pieza: ['🛏️', '🧸', '🛋️', '🖼️', '✨'],
    cocina: ['💧', '🌱', '🥕', '🪴', '🌟'],
    jardin: ['🪨', '🌿', '⛲', '🌸', '🕊️'],
    biblioteca: ['📖', '📚', '🪔', '🪑', '✨'],
    estudio: ['💻', '♟️', '📝', '🎯', '🚀'],
  }
  return (
    <div className="room-decor" aria-hidden="true">
      {items[id].slice(0, level).map((ic, i) => (
        <span key={i} className="room-item" style={{ animationDelay: `${i * 70}ms` }}>{ic}</span>
      ))}
    </div>
  )
}

/** Casa interactiva de 6 cuartos con ciclo día/noche + Pulitas vivo + burbuja de diálogo. */

export function LuciusHouse({
  state,
  habits,
  logs,
  activeRoom,
  mood,
  dialogue,
  onSelectRoom,
  onPet,
  onNextDialogue,
}: {
  state: LuciusState
  habits: Habit[]
  logs: HabitLog[]
  activeRoom: LuciusRoom | null
  mood: BunnyMood
  dialogue: string
  onSelectRoom: (r: LuciusRoom) => void
  onPet: () => void
  onNextDialogue: () => void
}) {
  const phase = skyPhase(new Date().getHours())
  const isNight = phase === 'night'
  return (
    <section className={`pulita-scene sky-${phase}`} aria-label="Casa de Lucius">
      {/* Cielo animado */}
      <div className="sky-orb" aria-hidden="true">{isNight ? '🌙' : phase === 'sunset' ? '🌇' : '☀️'}</div>
      {isNight && <div className="sky-stars" aria-hidden="true">✦ &nbsp; ✧ &nbsp; ✦ &nbsp; ✧ &nbsp; ✦</div>}

      {/* Hero: Lucius + Burbuja de diálogo */}
      <div className="pulita-stage">
        <LuciusCat mood={mood} accessory={state.accessory} size={136} onPet={onPet} />
        <div className="pulita-bubble" role="status" aria-live="polite">
          <p>{dialogue}</p>
          <button type="button" className="bubble-next" onClick={onNextDialogue} title="Otra frase">💬</button>
        </div>
      </div>

      {/* Techo de la casa */}
      <div className="house-roof" aria-hidden="true">
        <span>🏠 La Casita de Lucius</span>
      </div>

      {/* 6 cuartos interactivos */}
      <div className="house-grid">
        {PULITAS_ROOMS.map((room) => {
          const lv = roomLevel(room.id, habits, logs)
          const selected = activeRoom === room.id
          const name = roomLabel(room.id, state)
          const count = habits.filter((h) => !h.archived && (h.room ?? 'estudio') === room.id).length
          return (
            <button
              key={room.id}
              type="button"
              className={`house-room${selected ? ' on' : ''}${isNight ? ' lit' : ''}`}
              style={{ ['--rc' as string]: room.color, ['--rbg' as string]: room.bg }}
              onClick={() => onSelectRoom(room.id)}
            >
              <div className="room-top">
                <span className="room-name">{room.emoji} {name}</span>
                <span className="room-lv">Nv.{lv.level}</span>
              </div>
              <RoomDecor id={room.id} level={lv.level} />
              <div className="room-foot">
                <span>{room.levels[lv.level - 1]}</span>
                {count > 0 && <small>{count} {count === 1 ? 'hábito' : 'hábitos'}</small>}
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

/** Diagrama anual estilo GitHub (52 semanas) de cumplimiento de hábitos. */
export function YearHeatmap({
  end,
  level,
  detail,
  color = '#059669',
}: {
  end: string
  level: (date: string) => number | null
  detail: (date: string) => string
  color?: string
}) {
  const weeks = 52
  const start = addDays(weekStart(end), -7 * (weeks - 1))
  const [picked, setPicked] = useState<string>(end)

  const monthLabels = useMemo(() => {
    const out: { col: number; label: string }[] = []
    let prev = -1
    for (let w = 0; w < weeks; w++) {
      const d = addDays(start, w * 7)
      const m = Number(d.slice(5, 7)) - 1
      if (m !== prev) {
        out.push({ col: w, label: MONTHS_SHORT[m] })
        prev = m
      }
    }
    return out
  }, [start])

  const bucket = (v: number | null) => {
    if (v == null || v <= 0) return 0
    if (v < 0.3) return 1
    if (v < 0.6) return 2
    if (v < 0.9) return 3
    return 4
  }

  return (
    <div className="gh-wrap" style={{ ['--gh' as string]: color }}>
      <div className="gh-scroll">
        <div className="gh-months">
          <span className="gh-day-spacer" />
          {Array.from({ length: weeks }, (_, w) => {
            const m = monthLabels.find((x) => x.col === w)
            return <span key={w} className="gh-m">{m ? m.label : ''}</span>
          })}
        </div>
        <div className="gh-grid" role="img" aria-label="Diagrama anual de hábitos estilo GitHub">
          <div className="gh-days">
            {DAYS_SHORT.map((d, i) => <span key={i}>{i % 2 === 0 ? d : ''}</span>)}
          </div>
          {Array.from({ length: weeks }, (_, w) => (
            <div key={w} className="gh-col">
              {range(addDays(start, w * 7), 7).map((d) => {
                const future = d > end
                const lv = future ? null : level(d)
                const b = bucket(lv)
                const isSel = d === picked
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={future}
                    className={`gh-cell b${b}${future ? ' off' : ''}${isSel ? ' sel' : ''}`}
                    title={future ? '' : detail(d)}
                    onClick={() => setPicked(d)}
                    aria-label={future ? undefined : detail(d)}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="gh-foot">
        <span className="small muted">{detail(picked)}</span>
        <div className="gh-legend" aria-hidden="true">
          <span className="small muted">Menos</span>
          <i className="gh-cell b0" />
          <i className="gh-cell b1" />
          <i className="gh-cell b2" />
          <i className="gh-cell b3" />
          <i className="gh-cell b4" />
          <span className="small muted">Más</span>
        </div>
      </div>
      <div className="small muted" style={{ marginTop: 2 }}>{fmtLong(picked)}</div>
    </div>
  )
}
