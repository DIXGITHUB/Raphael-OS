import { useMemo, useState } from 'react'
import { addDays, DAYS_SHORT, fmtLong, weekStart } from '../lib/dates'
import { HOUSE_THEMES, PULITAS_ROOMS, roomLabel, roomLevel, skyPhase, type BunnyMood } from '../lib/lucius'
import type { Habit, HabitLog, LuciusAccessory, LuciusRoom, LuciusState } from '../lib/types'

/** Vista previa SVG limpia para cada accesorio en la tienda (sin emojis genéricos). */
export function AccessoryPreview({ id, size = 44 }: { id: LuciusAccessory; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {id === 'mago' && (
        <g>
          <ellipse cx="24" cy="34" rx="18" ry="4.5" fill="#18181b" />
          <path d="M13 33 L16 11 Q24 9 32 11 L35 33 Z" fill="#27272a" />
          <path d="M14 28 Q24 30.5 34 28 L34.5 31.5 Q24 34 13.5 31.5 Z" fill="#eab308" />
          <path d="M18 14 L20 26" stroke="#52525b" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
        </g>
      )}
      {id === 'corona' && (
        <g>
          <path d="M9 34 L12 16 L19 24 L24 12 L29 24 L36 16 L39 34 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="9" y="32" width="30" height="5" rx="2" fill="#d97706" />
          <circle cx="24" cy="27" r="2.2" fill="#ef4444" />
          <circle cx="16" cy="28" r="1.6" fill="#38bdf8" />
          <circle cx="32" cy="28" r="1.6" fill="#38bdf8" />
        </g>
      )}
      {id === 'gorra' && (
        <g>
          <path d="M10 30 C10 17 36 17 36 30 Z" fill="#1d4ed8" />
          <path d="M22 28 L42 29 C41 34 32 34 22 33 Z" fill="#1e3a8a" />
          <circle cx="23" cy="18" r="2" fill="#93c5fd" />
        </g>
      )}
      {id === 'boina' && (
        <g>
          <path d="M8 29 C8 16 38 15 40 28 C38 33 12 34 8 29 Z" fill="#991b1b" />
          <path d="M23 15 L25 11" stroke="#7f1d1d" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M11 30 Q24 33 38 29" stroke="#7f1d1d" strokeWidth="2" fill="none" />
        </g>
      )}
      {id === 'audifonos' && (
        <g>
          <path d="M11 28 A13 13 0 0 1 37 28" fill="none" stroke="#18181b" strokeWidth="4" strokeLinecap="round" />
          <rect x="7" y="24" width="7" height="13" rx="3.5" fill="#27272a" />
          <rect x="34" y="24" width="7" height="13" rx="3.5" fill="#27272a" />
          <rect x="9" y="26" width="2" height="9" rx="1" fill="#f59e0b" />
          <rect x="37" y="26" width="2" height="9" rx="1" fill="#f59e0b" />
        </g>
      )}
      {id === 'estrellas' && (
        <g fill="#f59e0b">
          <path d="M24 8 L26.5 16.5 L35 19 L26.5 21.5 L24 30 L21.5 21.5 L13 19 L21.5 16.5 Z" />
          <path d="M36 28 L37.3 32.2 L41.5 33.5 L37.3 34.8 L36 39 L34.7 34.8 L30.5 33.5 L34.7 32.2 Z" opacity="0.85" />
          <circle cx="13" cy="31" r="2.2" fill="#fbbf24" />
        </g>
      )}
      {id === 'lentes' && (
        <g stroke="#1e293b" strokeWidth="2.4" fill="rgba(255,255,255,0.45)">
          <circle cx="15" cy="24" r="7.5" />
          <circle cx="33" cy="24" r="7.5" />
          <path d="M22.5 24 Q24 22.5 25.5 24" fill="none" />
        </g>
      )}
      {id === 'lentes_sol' && (
        <g>
          <rect x="6" y="18" width="15" height="11" rx="3.5" fill="#0f172a" />
          <rect x="27" y="18" width="15" height="11" rx="3.5" fill="#0f172a" />
          <path d="M21 22 L27 22" stroke="#0f172a" strokeWidth="2.5" />
          <path d="M9 21 L14 21" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          <path d="M30 21 L35 21" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
      {id === 'banda' && (
        <g>
          <rect x="7" y="19" width="34" height="10" rx="5" fill="#dc2626" />
          <rect x="7" y="23" width="34" height="2.4" fill="#ffffff" opacity="0.9" />
        </g>
      )}
      {id === 'bufanda' && (
        <g>
          <rect x="9" y="16" width="30" height="10" rx="5" fill="#b91c1c" />
          <rect x="26" y="23" width="8" height="17" rx="3" fill="#991b1b" />
          <path d="M12 21 L36 21" stroke="#fca5a5" strokeWidth="1.5" strokeDasharray="3 3" />
        </g>
      )}
      {id === 'humita' && (
        <g>
          <path d="M9 17 L24 24 L9 31 Z" fill="#18181b" />
          <path d="M39 17 L24 24 L39 31 Z" fill="#18181b" />
          <circle cx="24" cy="24" r="4" fill="#3f3f46" />
        </g>
      )}
      {id === 'capa' && (
        <g>
          <path d="M14 14 Q24 18 34 14 L41 38 Q24 42 7 38 Z" fill="#b91c1c" />
          <path d="M16 14 Q24 17 32 14" stroke="#f59e0b" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {id === 'none' && <circle cx="24" cy="24" r="11" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeDasharray="4 4" />}
    </svg>
  )
}

function CatAccessory({ accessory }: { accessory: LuciusAccessory }) {
  if (accessory === 'none') return null
  if (accessory === 'mago') {
    return (
      <g>
        <ellipse cx="90" cy="48" rx="30" ry="6.5" fill="#18181b" />
        <path d="M68 46 L73 14 Q90 10 107 14 L112 46 Z" fill="#27272a" />
        <path d="M70 39 Q90 43 110 39 L111 44 Q90 48 69 44 Z" fill="#eab308" />
        <path d="M77 18 L79 35" stroke="#52525b" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      </g>
    )
  }
  if (accessory === 'corona') {
    return (
      <g>
        <path d="M68 46 L73 25 L82 35 L90 21 L98 35 L107 25 L112 46 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="68" y="43" width="44" height="6" rx="2.5" fill="#d97706" />
        <circle cx="90" cy="38" r="2.6" fill="#ef4444" />
        <circle cx="79" cy="39" r="1.8" fill="#38bdf8" />
        <circle cx="101" cy="39" r="1.8" fill="#38bdf8" />
      </g>
    )
  }
  if (accessory === 'gorra') {
    return (
      <g>
        <path d="M64 52 C64 33 112 33 112 52 Z" fill="#1d4ed8" />
        <path d="M90 49 L126 51 C124 57 108 58 90 56 Z" fill="#1e3a8a" />
        <circle cx="88" cy="36" r="2.5" fill="#93c5fd" />
      </g>
    )
  }
  if (accessory === 'boina') {
    return (
      <g>
        <path d="M60 51 C60 32 114 30 118 48 C115 55 68 57 60 51 Z" fill="#991b1b" />
        <path d="M88 32 L90 26" stroke="#7f1d1d" strokeWidth="3" strokeLinecap="round" />
      </g>
    )
  }
  if (accessory === 'audifonos') {
    return (
      <g>
        <path d="M51 74 A39 39 0 0 1 129 74" fill="none" stroke="#18181b" strokeWidth="5.5" strokeLinecap="round" />
        <rect x="44" y="68" width="11" height="22" rx="5.5" fill="#27272a" />
        <rect x="125" y="68" width="11" height="22" rx="5.5" fill="#27272a" />
        <rect x="47" y="72" width="3" height="14" rx="1.5" fill="#f59e0b" />
        <rect x="130" y="72" width="3" height="14" rx="1.5" fill="#f59e0b" />
      </g>
    )
  }
  if (accessory === 'estrellas') {
    return (
      <g fill="#f59e0b" opacity="0.92">
        <path d="M44 40 L46 46 L52 48 L46 50 L44 56 L42 50 L36 48 L42 46 Z" />
        <path d="M136 36 L137.8 41.2 L143 43 L137.8 44.8 L136 50 L134.2 44.8 L129 43 L134.2 41.2 Z" />
        <circle cx="90" cy="24" r="3" fill="#fbbf24" />
      </g>
    )
  }
  if (accessory === 'lentes') {
    return (
      <g stroke="#1e293b" strokeWidth="2.4" fill="rgba(255,255,255,0.28)">
        <circle cx="72" cy="80" r="11.5" />
        <circle cx="108" cy="80" r="11.5" />
        <path d="M83.5 80 Q90 77 96.5 80" fill="none" />
      </g>
    )
  }
  if (accessory === 'lentes_sol') {
    return (
      <g>
        <rect x="59" y="72" width="25" height="15" rx="5" fill="#0f172a" />
        <rect x="96" y="72" width="25" height="15" rx="5" fill="#0f172a" />
        <path d="M84 77 L96 77" stroke="#0f172a" strokeWidth="2.8" />
        <path d="M64 76 L73 76" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
        <path d="M101 76 L110 76" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
      </g>
    )
  }
  if (accessory === 'banda') {
    return (
      <g>
        <path d="M55 61 Q90 52 125 61 L124 69 Q90 60 56 69 Z" fill="#dc2626" />
        <path d="M56 64.5 Q90 55.5 124 64.5" stroke="#ffffff" strokeWidth="2.2" fill="none" opacity="0.9" />
      </g>
    )
  }
  if (accessory === 'bufanda') {
    return (
      <g>
        <path d="M58 109 Q90 120 122 109 L120 121 Q90 131 60 121 Z" fill="#b91c1c" />
        <rect x="98" y="116" width="13" height="25" rx="4" fill="#991b1b" />
        <path d="M64 115 Q90 124 116 115" stroke="#fca5a5" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
      </g>
    )
  }
  if (accessory === 'humita') {
    return (
      <g>
        <path d="M74 111 L90 118 L74 125 Z" fill="#18181b" />
        <path d="M106 111 L90 118 L106 125 Z" fill="#18181b" />
        <circle cx="90" cy="118" r="4.5" fill="#3f3f46" />
      </g>
    )
  }
  return null
}

/** Lucius: gatito crema/dorado peludito, vivo, juguetón, con sombreado 2.5D y ojos verde-oliva. */
export function LuciusCat({
  mood = 'idle',
  accessory = 'none',
  size = 156,
  onPet,
}: {
  mood?: BunnyMood
  accessory?: LuciusAccessory
  size?: number
  onPet?: () => void
}) {
  const animClass =
    mood === 'happy' ? 'pulita-binky' :
    mood === 'petting' ? 'pulita-pet' :
    mood === 'eating' ? 'pulita-eat' :
    mood === 'sleeping' ? 'pulita-sleep' : 'pulita-idle'

  return (
    <button
      type="button"
      className={`pulita-btn ${animClass}`}
      onClick={onPet}
      aria-label="Acariciar a Lucius"
      title="Toca a Lucius"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 180 180" width={size} height={size} className="pulita-svg">
        <defs>
          <radialGradient id="l-fur" cx="44%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fff7e6" />
            <stop offset="68%" stopColor="#f2d5a7" />
            <stop offset="100%" stopColor="#d9b078" />
          </radialGradient>
          <radialGradient id="l-chest" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fffdf7" />
            <stop offset="100%" stopColor="#f7e5c6" />
          </radialGradient>
          <radialGradient id="l-eye" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#a3b85b" />
            <stop offset="60%" stopColor="#657a33" />
            <stop offset="100%" stopColor="#2c3a14" />
          </radialGradient>
          <filter id="l-soft" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#704a22" floodOpacity="0.16" />
          </filter>
        </defs>

        <ellipse cx="90" cy="162" rx="46" ry="9" fill="rgba(55,35,12,0.14)" />

        {accessory === 'capa' && (
          <path d="M54 114 Q90 124 126 114 L142 156 Q90 166 38 156 Z" fill="#b91c1c" />
        )}

        <g filter="url(#l-soft)">
          {/* Colita peluda animada */}
          <path className="lucius-tail" d="M126 138 C148 134 156 112 146 98 C140 90 132 95 135 104 C139 114 134 124 124 128" fill="none" stroke="#e4bc84" strokeWidth="11" strokeLinecap="round" />

          {/* Orejas triangulares peluditas */}
          <path d="M54 68 L48 31 Q62 34 78 51 Z" fill="url(#l-fur)" stroke="#cfa46b" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M57 62 L54 40 L71 52 Z" fill="#f4b4bc" opacity="0.85" />
          <path d="M126 68 L132 31 Q118 34 102 51 Z" fill="url(#l-fur)" stroke="#cfa46b" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M123 62 L126 40 L109 52 Z" fill="#f4b4bc" opacity="0.85" />

          {/* Cuerpo peludo */}
          <ellipse cx="90" cy="130" rx="41" ry="31" fill="url(#l-fur)" stroke="#cfa46b" strokeWidth="1.3" />
          <ellipse cx="90" cy="128" rx="23" ry="20" fill="url(#l-chest)" />
          <ellipse cx="72" cy="154" rx="12" ry="7.5" fill="url(#l-chest)" stroke="#d6b485" strokeWidth="1.2" />
          <ellipse cx="108" cy="154" rx="12" ry="7.5" fill="url(#l-chest)" stroke="#d6b485" strokeWidth="1.2" />

          {/* Cabeza */}
          <ellipse cx="90" cy="83" rx="40" ry="34" fill="url(#l-fur)" stroke="#cfa46b" strokeWidth="1.3" />
          {/* Rayitas tabby suaves en la frente */}
          <g stroke="#c49456" strokeWidth="2.4" strokeLinecap="round" opacity="0.7">
            <path d="M90 52 L90 61" />
            <path d="M81 54 L84 62" />
            <path d="M99 54 L96 62" />
          </g>
          {/* Hocico crema claro */}
          <ellipse cx="90" cy="95" rx="16" ry="11" fill="#fffaf0" opacity="0.92" />

          {/* Ojos verde-oliva luminosos */}
          {mood === 'sleeping' ? (
            <>
              <path d="M64 81 Q72 87 80 81" fill="none" stroke="#4a3520" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M100 81 Q108 87 116 81" fill="none" stroke="#4a3520" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : mood === 'happy' || mood === 'petting' ? (
            <>
              <path d="M64 82 Q72 74 80 82" fill="none" stroke="#4a3520" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M100 82 Q108 74 116 82" fill="none" stroke="#4a3520" strokeWidth="2.6" strokeLinecap="round" />
            </>
          ) : (
            <g className="pulita-eyes">
              <circle cx="72" cy="80" r="8" fill="url(#l-eye)" />
              <ellipse cx="72" cy="80" rx="3.2" ry="5.5" fill="#18220b" />
              <circle cx="69.5" cy="77" r="2.3" fill="#ffffff" />
              <circle cx="74.5" cy="82.5" r="1.1" fill="#ffffff" opacity="0.85" />

              <circle cx="108" cy="80" r="8" fill="url(#l-eye)" />
              <ellipse cx="108" cy="80" rx="3.2" ry="5.5" fill="#18220b" />
              <circle cx="105.5" cy="77" r="2.3" fill="#ffffff" />
              <circle cx="110.5" cy="82.5" r="1.1" fill="#ffffff" opacity="0.85" />
            </g>
          )}

          {/* Naricita triangular rosada y sonrisa gatuna */}
          <path d="M86 89 L94 89 L90 93.5 Z" fill="#e88a9a" />
          <path d="M83 96 Q86.5 101 90 96 Q93.5 101 97 96" fill="none" stroke="#634527" strokeWidth="1.9" strokeLinecap="round" />

          {/* Bigotes */}
          <g stroke="#b8986b" strokeWidth="1.2" strokeLinecap="round" opacity="0.88">
            <line x1="56" y1="88" x2="33" y2="84" />
            <line x1="56" y1="93" x2="32" y2="95" />
            <line x1="124" y1="88" x2="147" y2="84" />
            <line x1="124" y1="93" x2="148" y2="95" />
          </g>

          <CatAccessory accessory={accessory} />
        </g>

        {mood === 'eating' && (
          <g transform="translate(115, 118)">
            <ellipse cx="12" cy="10" rx="10" ry="6" fill="#38bdf8" />
            <path d="M20 10 L27 5 L27 15 Z" fill="#0284c7" />
          </g>
        )}
      </svg>
    </button>
  )
}

function RoomFurniture({ room, level, accent }: { room: LuciusRoom; level: number; accent: string }) {
  return (
    <svg viewBox="0 0 120 48" className="room-decor" aria-hidden="true">
      <rect x="4" y="38" width="112" height="7" rx="3" fill={accent} opacity="0.14" />
      {level >= 1 && (
        room === 'gimnasio' ? (
          <g stroke={accent} strokeWidth="2.4" strokeLinecap="round">
            <line x1="18" y1="36" x2="42" y2="36" />
            <rect x="14" y="30" width="4" height="12" rx="1.5" fill={accent} />
            <rect x="42" y="30" width="4" height="12" rx="1.5" fill={accent} />
          </g>
        ) : room === 'biblioteca' ? (
          <g>
            <rect x="14" y="16" width="26" height="24" rx="2" fill="#92400e" opacity="0.82" />
            <rect x="17" y="20" width="4" height="16" rx="1" fill="#f59e0b" />
            <rect x="23" y="22" width="4" height="14" rx="1" fill="#2563eb" />
            <rect x="29" y="19" width="4" height="17" rx="1" fill="#10b981" />
          </g>
        ) : room === 'cocina' ? (
          <g>
            <rect x="14" y="22" width="28" height="18" rx="2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
            <rect x="20" y="14" width="10" height="8" rx="2" fill="#38bdf8" opacity="0.85" />
          </g>
        ) : room === 'jardin' ? (
          <g>
            <rect x="18" y="30" width="14" height="10" rx="2" fill="#b45309" />
            <circle cx="25" cy="24" r="7" fill="#10b981" />
            <circle cx="31" cy="26" r="5" fill="#059669" />
          </g>
        ) : room === 'pieza' ? (
          <g>
            <rect x="12" y="26" width="34" height="14" rx="3" fill="#64748b" />
            <rect x="14" y="23" width="11" height="6" rx="2" fill="#ffffff" />
            <rect x="26" y="26" width="18" height="10" rx="2" fill="#94a3b8" />
          </g>
        ) : (
          <g>
            <rect x="14" y="26" width="30" height="4" rx="1.5" fill="#475569" />
            <rect x="18" y="30" width="3" height="10" fill="#64748b" />
            <rect x="37" y="30" width="3" height="10" fill="#64748b" />
            <rect x="21" y="14" width="16" height="11" rx="2" fill="#1e293b" />
          </g>
        )
      )}
      {level >= 2 && (
        <g>
          <rect x="54" y="12" width="18" height="14" rx="2" fill="#ffffff" stroke={accent} strokeWidth="1.5" opacity="0.9" />
          <circle cx="63" cy="19" r="3" fill={accent} opacity="0.45" />
        </g>
      )}
      {level >= 3 && (
        <g>
          <line x1="94" y1="40" x2="94" y2="18" stroke="#475569" strokeWidth="2" />
          <path d="M87 18 L101 18 L98 11 L90 11 Z" fill="#f59e0b" />
          <circle cx="94" cy="18" r="10" fill="#fde68a" opacity="0.22" />
        </g>
      )}
      {level >= 4 && (
        <g>
          <rect x="76" y="32" width="10" height="8" rx="2" fill="#92400e" />
          <circle cx="81" cy="28" r="5" fill="#16a34a" />
        </g>
      )}
    </svg>
  )
}

export function LuciusHouse({
  habits,
  logs,
  state,
  mood,
  dialogue,
  selectedRoom,
  onSelectRoom,
  onPet,
}: {
  habits: Habit[]
  logs: HabitLog[]
  state: LuciusState
  mood: BunnyMood
  dialogue: string
  selectedRoom: LuciusRoom | null
  onSelectRoom: (r: LuciusRoom | null) => void
  onPet: () => void
}) {
  const phase = skyPhase()
  const theme = HOUSE_THEMES.find((t) => t.id === (state.houseTheme ?? 'clasica')) ?? HOUSE_THEMES[0]

  return (
    <div className={`pulita-scene sky-${phase} theme-${theme.id}`} style={{ ['--house-frame' as string]: theme.frame, ['--house-wall' as string]: theme.wall, ['--house-roof' as string]: theme.roof }}>
      <div className="pulita-sky-decor" aria-hidden="true">
        {phase === 'night' ? (
          <svg width="88" height="32" viewBox="0 0 88 32">
            <path d="M68 8 A10 10 0 1 0 78 22 A8 8 0 1 1 68 8 Z" fill="#fde68a" />
            <circle cx="20" cy="12" r="1.6" fill="#fef3c7" opacity="0.85" />
            <circle cx="42" cy="8" r="1.3" fill="#fef3c7" opacity="0.7" />
          </svg>
        ) : (
          <svg width="88" height="32" viewBox="0 0 88 32">
            <circle cx="70" cy="16" r="10" fill={phase === 'sunset' ? '#fb923c' : '#facc15'} opacity="0.92" />
            <ellipse cx="32" cy="20" rx="14" ry="6" fill="#ffffff" opacity="0.65" />
            <ellipse cx="42" cy="18" rx="10" ry="5" fill="#ffffff" opacity="0.7" />
          </svg>
        )}
      </div>

      <div className="pulita-hero">
        <LuciusCat mood={mood} accessory={state.accessory} size={146} onPet={onPet} />
        <div className="pulita-bubble" role="status">
          <p>{dialogue}</p>
        </div>
      </div>

      <div className="house-shell">
        <div className="house-roof-bar">
          <span>Casa de Lucius</span>
          <span className="house-theme-tag">{theme.name}</span>
        </div>
        <div className="house-grid">
          {PULITAS_ROOMS.map((room) => {
            const info = roomLevel(room.id, habits, logs)
            const count = habits.filter((h) => !h.archived && (h.room ?? 'estudio') === room.id).length
            const active = selectedRoom === room.id
            const pct = info.nextAt > 0 ? Math.min(100, Math.round((info.completions / info.nextAt) * 100)) : 100
            return (
              <button
                key={room.id}
                type="button"
                className={'house-room' + (active ? ' on' : '')}
                style={{ ['--room-accent' as string]: room.accent }}
                onClick={() => onSelectRoom(active ? null : room.id)}
              >
                <div className="row between" style={{ width: '100%' }}>
                  <b className="small cut">{roomLabel(room.id, state)}</b>
                  <span className="room-lvl">Nv. {info.level}</span>
                </div>
                <RoomFurniture room={room.id} level={info.level} accent={room.accent} />
                <div className="room-bar"><i style={{ width: `${pct}%`, background: room.accent }} /></div>
                <div className="row between" style={{ width: '100%' }}>
                  <span className="tiny muted">{count} hábito{count === 1 ? '' : 's'}</span>
                  <span className="tiny muted">{info.completions} días</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function YearHeatmap({
  year,
  habits,
  logs,
  summaryFn,
}: {
  year: number
  habits: Habit[]
  logs: HabitLog[]
  summaryFn: (habits: Habit[], logs: HabitLog[], date: string) => { done: number; total: number; ratio: number }
}) {
  const [tip, setTip] = useState<{ date: string; done: number; total: number } | null>(null)
  const { weeks, monthLabels, totalDoneDays } = useMemo(() => {
    const start = `${year}-01-01`
    const end = `${year}-12-31`
    const firstMon = weekStart(start)
    const cells: { date: string; inYear: boolean; done: number; total: number; level: number }[] = []
    let cur = firstMon
    let doneDays = 0
    while (cur <= end || cells.length % 7 !== 0) {
      const inYear = cur >= start && cur <= end
      const s = inYear ? summaryFn(habits, logs, cur) : { done: 0, total: 0, ratio: 0 }
      const level = !inYear || s.done === 0 ? 0 : s.ratio >= 0.9 ? 4 : s.ratio >= 0.65 ? 3 : s.ratio >= 0.35 ? 2 : 1
      if (inYear && s.done > 0) doneDays++
      cells.push({ date: cur, inYear, done: s.done, total: s.total, level })
      cur = addDays(cur, 1)
    }
    const wks: typeof cells[] = []
    for (let i = 0; i < cells.length; i += 7) wks.push(cells.slice(i, i + 7))
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
    const labels: { col: number; text: string }[] = []
    let lastM = -1
    wks.forEach((w, idx) => {
      const firstIn = w.find((c) => c.inYear)
      if (!firstIn) return
      const m = Number(firstIn.date.slice(5, 7)) - 1
      if (m !== lastM) {
        labels.push({ col: idx, text: months[m] })
        lastM = m
      }
    })
    return { weeks: wks, monthLabels: labels, totalDoneDays: doneDays }
  }, [year, habits, logs, summaryFn])

  return (
    <div className="col" style={{ gap: 10 }}>
      <div className="row between">
        <div>
          <b>Actividad {year}</b>
          <div className="small muted">{totalDoneDays} día{totalDoneDays === 1 ? '' : 's'} con avance registrado</div>
        </div>
        <div className="row nw small muted" style={{ gap: 4 }}>
          <span>Menos</span>
          {[0, 1, 2, 3, 4].map((lv) => <span key={lv} className={`gh-cell lv-${lv}`} />)}
          <span>Más</span>
        </div>
      </div>

      <div className="gh-wrap">
        <div className="gh-months">
          {weeks.map((_, idx) => {
            const found = monthLabels.find((m) => m.col === idx)
            return <span key={idx} className="gh-m">{found?.text ?? ''}</span>
          })}
        </div>
        <div className="gh-body">
          <div className="gh-days">
            {DAYS_SHORT.map((d, i) => <span key={d}>{i % 2 === 0 ? d : ''}</span>)}
          </div>
          <div className="gh-grid">
            {weeks.map((w, wi) => (
              <div key={wi} className="gh-col">
                {w.map((c) => (
                  <button
                    key={c.date}
                    type="button"
                    className={`gh-cell lv-${c.level}` + (c.inYear ? '' : ' out')}
                    title={c.inYear ? `${fmtLong(c.date)}: ${c.done}/${c.total} hábitos` : ''}
                    onMouseEnter={() => c.inYear && setTip({ date: c.date, done: c.done, total: c.total })}
                    onClick={() => c.inYear && setTip({ date: c.date, done: c.done, total: c.total })}
                    aria-label={`${c.date}: ${c.done} hábitos`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {tip && (
        <div className="small muted" style={{ textTransform: 'capitalize' }}>
          <b>{fmtLong(tip.date)}</b>: {tip.done} hábito{tip.done === 1 ? '' : 's'} cumplido{tip.done === 1 ? '' : 's'}
        </div>
      )}
    </div>
  )
}
