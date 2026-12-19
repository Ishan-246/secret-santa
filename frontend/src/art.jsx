// Original festive artwork, drawn in SVG. No image files needed.

export function FairyLights() {
  return (
    <svg className="lights" viewBox="0 0 480 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 7 Q40 25 80 7 T160 7 T240 7 T320 7 T400 7 T480 7" fill="none" stroke="#4a3328" strokeWidth="2.2" />

      {/* coloured bulbs */}
      {[{ x: 40, c: '#d2302a' }, { x: 120, c: '#1c6b4a' }, { x: 200, c: '#d2302a' }, { x: 280, c: '#1c6b4a' }, { x: 360, c: '#d2302a' }, { x: 440, c: '#1c6b4a' }].map((b) => (
        <g key={'b' + b.x} className="bulb">
          <rect x={b.x - 3} y="15" width="6" height="4" rx="1" fill="#4a3328" />
          <path d={`M${b.x - 6.5} 19 q6.5 17 13 0 z`} fill={b.c} />
          <ellipse cx={b.x - 2} cy="23" rx="1.6" ry="2.6" fill="#fff" opacity="0.55" />
        </g>
      ))}

      {/* gold jingle bells with holly */}
      {[80, 160, 240, 320, 400].map((x) => (
        <g key={'j' + x}>
          <path d={`M${x - 7} 16 q-3 -5 1 -7`} stroke="#1c6b4a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d={`M${x + 7} 16 q3 -5 -1 -7`} stroke="#1c6b4a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <circle cx={x} cy="13" r="2.2" fill="#d2302a" />
          <path d={`M${x} 15 q-9 4 -9 13 h18 q0 -9 -9 -13 z`} fill="#e5a72c" />
          <rect x={x - 9} y="27" width="18" height="2.6" rx="1.3" fill="#c98d19" />
          <path d={`M${x - 3} 29.6 h6 l-1.4 4 h-3.2 z`} fill="#c98d19" />
          <ellipse cx={x - 3.5} cy="21" rx="1.8" ry="3" fill="#fff3d2" opacity="0.65" />
        </g>
      ))}
    </svg>
  )
}

export function SantaScene() {
  return (
    <svg className="hero-art" viewBox="0 0 480 280" role="img" aria-label="Santa waving from a chimney, a reindeer with jingle bells, and a decorated Christmas tree on a snowy night">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#152242" />
          <stop offset="60%" stopColor="#2e4068" />
          <stop offset="100%" stopColor="#4d5f88" />
        </linearGradient>
        <radialGradient id="moonGlow">
          <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ffe9a8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="noseGlow">
          <stop offset="0%" stopColor="#ff6a5e" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#ff6a5e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e03931" />
          <stop offset="100%" stopColor="#b3231d" />
        </linearGradient>
        <clipPath id="frame"><rect x="0" y="0" width="480" height="280" rx="16" /></clipPath>
      </defs>

      <g clipPath="url(#frame)">
        <rect x="0" y="0" width="480" height="280" fill="url(#sky)" />

        {/* moon and stars */}
        <circle cx="258" cy="48" r="52" fill="url(#moonGlow)" />
        <circle cx="258" cy="48" r="23" fill="#ffeeb8" />
        <circle cx="250" cy="42" r="4.5" fill="#f2dda0" />
        <circle cx="265" cy="56" r="3.2" fill="#f2dda0" />
        <circle cx="258" cy="36" r="2.4" fill="#f2dda0" />

        <g fill="#fff7e2">
          <circle cx="40" cy="30" r="1.7" /><circle cx="96" cy="18" r="1.3" />
          <circle cx="150" cy="40" r="1.6" /><circle cx="196" cy="22" r="1.2" />
          <circle cx="330" cy="26" r="1.6" /><circle cx="392" cy="40" r="1.3" />
          <circle cx="452" cy="22" r="1.7" /><circle cx="300" cy="80" r="1.4" />
          <circle cx="18" cy="72" r="1.5" /><circle cx="466" cy="78" r="1.4" />
        </g>
        <g>
          <path d="M120 58 Q120 64 126 64 Q120 64 120 70 Q120 64 114 64 Q120 64 120 58 Z" fill="#fff7e2" />
          <path d="M424 98.5 Q424 104 429.5 104 Q424 104 424 109.5 Q424 104 418.5 104 Q424 104 424 98.5 Z" fill="#fff7e2" />
          <path d="M300 145.5 Q300 150 304.5 150 Q300 150 300 154.5 Q300 150 295.5 150 Q300 150 300 145.5 Z" fill="#fff7e2" />
        </g>
        <g fill="#fffdf9" opacity="0.8">
          <circle cx="76" cy="150" r="2.3" /><circle cx="186" cy="118" r="2" />
          <circle cx="308" cy="140" r="2.2" /><circle cx="356" cy="86" r="1.9" />
          <circle cx="30" cy="196" r="2.1" /><circle cx="228" cy="164" r="1.8" />
          <circle cx="470" cy="140" r="2" /><circle cx="140" cy="206" r="2.2" />
          <circle cx="268" cy="118" r="1.7" /><circle cx="412" cy="162" r="2" />
        </g>

        {/* snow ground */}
        <path d="M0 220 Q70 200 150 216 Q240 234 320 212 Q400 192 480 214 L480 280 L0 280 Z" fill="#fdfaf4" />
        <path d="M0 238 Q80 224 170 236 Q250 246 330 232 Q410 218 480 234 L480 280 L0 280 Z" fill="#eef2f8" />

        {/* ---------- decorated tree ---------- */}
        <g>
          <rect x="62" y="222" width="13" height="20" rx="2" fill="#7a4a28" />
          <path d="M68.5 62 L98 104 L39 104 Z" fill="#2a8c60" />
          <path d="M68.5 88 L108 138 L29 138 Z" fill="#1f7a52" />
          <path d="M68.5 118 L118 176 L19 176 Z" fill="#1c6b4a" />
          <path d="M68.5 150 L126 224 L11 224 Z" fill="#175b3e" />

          {/* snow caps */}
          <path d="M39 104 q14 -8 29.5 -4 q15 4 29.5 4 q-12 6 -29.5 6 q-17 0 -29.5 -6 z" fill="#fdfaf4" opacity="0.9" />
          <path d="M29 138 q19 -9 39.5 -5 q20 4 39.5 5 q-16 7 -39.5 7 q-23 0 -39.5 -7 z" fill="#fdfaf4" opacity="0.9" />
          <path d="M19 176 q24 -10 49.5 -6 q25 4 49.5 6 q-20 8 -49.5 8 q-29 0 -49.5 -8 z" fill="#fdfaf4" opacity="0.85" />

          {/* tinsel garlands */}
          <path d="M42 116 q13 10 27 0 q13 -10 26 2" stroke="#f0c45a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M31 154 q17 11 37 1 q18 -9 35 4" stroke="#f0c45a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M22 196 q22 12 46 2 q22 -10 44 5" stroke="#f0c45a" strokeWidth="2.6" fill="none" strokeLinecap="round" />

          {/* baubles */}
          <g>
            <circle cx="56" cy="124" r="5" fill="#d2302a" /><circle cx="54" cy="122" r="1.6" fill="#fff" opacity="0.7" />
            <circle cx="84" cy="130" r="4.6" fill="#f2f6fb" />
            <circle cx="44" cy="162" r="5.4" fill="#e5a72c" /><circle cx="42" cy="160" r="1.7" fill="#fff" opacity="0.7" />
            <circle cx="74" cy="166" r="5" fill="#2f6fb5" />
            <circle cx="98" cy="170" r="4.6" fill="#d2302a" />
            <circle cx="36" cy="206" r="5.4" fill="#f2f6fb" />
            <circle cx="68" cy="208" r="5.6" fill="#d2302a" /><circle cx="66" cy="206" r="1.8" fill="#fff" opacity="0.7" />
            <circle cx="100" cy="210" r="5" fill="#e5a72c" />
          </g>

          {/* candy canes */}
          <g stroke="#fdfaf4" strokeWidth="3.4" fill="none" strokeLinecap="round">
            <path d="M62 142 v13 q0 6 6 6" /><path d="M92 190 v13 q0 6 6 6" />
          </g>
          <g stroke="#d2302a" strokeWidth="1.6" fill="none" strokeLinecap="round">
            <path d="M60.4 145 h3.2 M60.4 151 h3.2 M64 157.5 l2.5 2.5" />
            <path d="M90.4 193 h3.2 M90.4 199 h3.2 M94 205.5 l2.5 2.5" />
          </g>

          {/* star */}
          <path d="M68.5 38 l6.2 12.8 14.1 2 -10.2 9.9 2.4 14.1 -12.5 -6.6 -12.5 6.6 2.4 -14.1 -10.2 -9.9 14.1 -2 Z" fill="#f0c45a" />
          <path d="M68.5 48 l2.6 5.4 5.9 0.9 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -0.9 Z" fill="#ffe9a8" />
        </g>

        {/* presents under the tree */}
        <g>
          <rect x="16" y="206" width="30" height="26" rx="3" fill="#d2302a" />
          <rect x="27" y="206" width="7" height="26" fill="#f0c45a" />
          <rect x="16" y="215" width="30" height="6" fill="#f0c45a" />
          <path d="M30.5 206 q-9 -10 -3 -11 q6 -1 3 11 q3 -12 9 -11 q6 1 -3 11 z" fill="#f0c45a" />
          <rect x="96" y="212" width="26" height="21" rx="3" fill="#2f6fb5" />
          <rect x="105" y="212" width="6" height="21" fill="#fdfaf4" />
          <rect x="96" y="219" width="26" height="5" fill="#fdfaf4" />
        </g>

        {/* ---------- reindeer with jingle bells ---------- */}
        <g>
          {/* back legs */}
          <path d="M252 212 l5 32" stroke="#8a5a33" strokeWidth="9" strokeLinecap="round" />
          <path d="M268 210 l3 34" stroke="#7a4d2b" strokeWidth="9" strokeLinecap="round" />
          <rect x="252" y="240" width="10" height="7" rx="2.5" fill="#3f2b22" />
          <rect x="266" y="240" width="10" height="7" rx="2.5" fill="#3f2b22" />

          {/* body */}
          <ellipse cx="228" cy="196" rx="48" ry="29" fill="#9a6639" />
          <ellipse cx="226" cy="206" rx="38" ry="18" fill="#b5804d" />
          <path d="M272 176 q14 -10 10 2 q-2 9 -11 8 z" fill="#9a6639" />

          {/* front legs */}
          <path d="M196 214 l-3 30" stroke="#9a6639" strokeWidth="9" strokeLinecap="round" />
          <path d="M212 216 l0 28" stroke="#8a5a33" strokeWidth="9" strokeLinecap="round" />
          <rect x="186" y="240" width="10" height="7" rx="2.5" fill="#3f2b22" />
          <rect x="207" y="240" width="10" height="7" rx="2.5" fill="#3f2b22" />

          {/* blanket */}
          <path d="M206 172 q22 -8 44 2 l-6 22 q-18 -7 -34 -2 z" fill="#d2302a" />
          <path d="M204 186 q22 -7 42 2" stroke="#f0c45a" strokeWidth="3" fill="none" />

          {/* neck and head */}
          <path d="M196 188 q-14 -22 -26 -32 l20 -14 q10 16 22 28 z" fill="#a06c3d" />
          <ellipse cx="166" cy="148" rx="23" ry="17" transform="rotate(-18 166 148)" fill="#a97340" />
          <ellipse cx="144" cy="160" rx="13" ry="10.5" transform="rotate(-18 144 160)" fill="#c99a68" />
          <circle cx="135" cy="163" r="9" fill="url(#noseGlow)" />
          <circle cx="135" cy="163" r="5.6" fill="#e8403a" />
          <circle cx="133" cy="161" r="1.8" fill="#fff" opacity="0.7" />
          <ellipse cx="146" cy="166" rx="1.6" ry="1.1" fill="#6b4524" />
          <circle cx="163" cy="142" r="3.4" fill="#3f2b22" />
          <circle cx="164.4" cy="140.6" r="1.2" fill="#fff" />
          <path d="M150 151 q7 4 14 1" stroke="#8a5a33" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M178 136 q12 -5 12 4 q0 8 -12 5 z" fill="#8a5a33" />

          {/* antlers */}
          <g stroke="#c99a63" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M164 130 q-6 -20 -20 -28" />
            <path d="M156 116 q-12 -3 -16 -12" />
            <path d="M150 104 q-10 2 -16 -4" />
            <path d="M180 126 q4 -20 18 -28" />
            <path d="M186 112 q11 -5 14 -14" />
            <path d="M192 102 q10 0 14 -6" />
          </g>

          {/* harness with jingle bells */}
          <path d="M166 162 q20 14 26 32" stroke="#8c2f1e" strokeWidth="6" fill="none" strokeLinecap="round" />
          <g stroke="#a8740f" strokeWidth="1">
            <path d="M168 172 q-7 3.5 -7 10.5 h14 q0 -7 -7 -10.5 z" fill="#f0c45a" />
            <rect x="159.5" y="182" width="17" height="2.6" rx="1.3" fill="#c98d19" />
            <path d="M165.6 184.6 h4.8 l-1 3.6 h-2.8 z" fill="#c98d19" />
            <path d="M180 186 q-7 3.5 -7 10.5 h14 q0 -7 -7 -10.5 z" fill="#f0c45a" />
            <rect x="171.5" y="196" width="17" height="2.6" rx="1.3" fill="#c98d19" />
            <path d="M177.6 198.6 h4.8 l-1 3.6 h-2.8 z" fill="#c98d19" />
            <path d="M192 200 q-6.5 3 -6.5 9.5 h13 q0 -6.5 -6.5 -9.5 z" fill="#f0c45a" />
            <rect x="184" y="209" width="16" height="2.4" rx="1.2" fill="#c98d19" />
          </g>
        </g>

        {/* ---------- chimney ---------- */}
        <g>
          <rect x="350" y="192" width="112" height="76" rx="4" fill="#8c3d33" />
          <rect x="344" y="182" width="124" height="16" rx="4" fill="#a24a3e" />
          <g fill="#7a332a">
            <rect x="356" y="204" width="46" height="11" rx="2" />
            <rect x="410" y="204" width="46" height="11" rx="2" />
            <rect x="350" y="222" width="46" height="11" rx="2" />
            <rect x="404" y="222" width="52" height="11" rx="2" />
            <rect x="356" y="240" width="46" height="11" rx="2" />
            <rect x="410" y="240" width="46" height="11" rx="2" />
          </g>
          <path d="M342 178 q20 -10 42 0 q22 -10 44 0 q20 -9 42 0 l0 10 l-128 0 Z" fill="#fdfaf4" />
        </g>

        {/* ---------- santa ---------- */}
        <g>
          {/* waving arm */}
          <path d="M378 166 q-28 -10 -34 -38" stroke="url(#coat)" strokeWidth="17" strokeLinecap="round" fill="none" />
          <ellipse cx="354" cy="139" rx="9.5" ry="7.5" transform="rotate(-38 354 139)" fill="#fdfaf4" />
          <circle cx="340" cy="120" r="12" fill="#fdfaf4" />
          <path d="M330 117 q-8 -5 -3 -10 q6 -4 9 4 z" fill="#fdfaf4" />
          <path d="M334 112 q7 5 7 14" stroke="#e3dccd" strokeWidth="1.6" fill="none" strokeLinecap="round" />

          {/* coat */}
          <path d="M372 190 q6 -34 33 -34 q27 0 33 34 z" fill="url(#coat)" />
          <rect x="368" y="178" width="74" height="11" rx="5" fill="#3f2b22" />
          <rect x="394" y="175" width="20" height="17" rx="3" fill="#f0c45a" />
          <rect x="400" y="181" width="8" height="5" rx="1.5" fill="#c98d19" />

          {/* beard */}
          <path d="M381 112 q24 56 48 0 q-3 34 -24 38 q-21 -4 -24 -38 z" fill="#fdfaf4" />
          <g fill="#fdfaf4">
            <circle cx="383" cy="124" r="8" /><circle cx="388" cy="138" r="9.5" />
            <circle cx="398" cy="148" r="9.5" /><circle cx="412" cy="148" r="9.5" />
            <circle cx="422" cy="138" r="9.5" /><circle cx="427" cy="124" r="8" />
          </g>

          {/* face */}
          <circle cx="405" cy="112" r="26" fill="#f5c9a4" />
          <path d="M379 108 q26 -14 52 0 q-2 -22 -26 -22 q-24 0 -26 22 z" fill="#efbb92" opacity="0.5" />
          <circle cx="395" cy="108" r="3.4" fill="#3f2b22" />
          <circle cx="396.3" cy="106.6" r="1.2" fill="#fff" />
          <circle cx="415" cy="108" r="3.4" fill="#3f2b22" />
          <circle cx="416.3" cy="106.6" r="1.2" fill="#fff" />
          <path d="M388 100 q7 -5 14 -1" stroke="#fdfaf4" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M408 99 q7 -4 14 1" stroke="#fdfaf4" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <circle cx="386" cy="120" r="6.5" fill="#ef9f92" opacity="0.8" />
          <circle cx="424" cy="120" r="6.5" fill="#ef9f92" opacity="0.8" />
          <circle cx="405" cy="120" r="5" fill="#e08a7a" />
          <circle cx="403" cy="118" r="1.6" fill="#fff" opacity="0.6" />

          {/* moustache */}
          <path d="M405 126 q-14 2 -17 10 q12 3 17 -6 q5 9 17 6 q-3 -8 -17 -10 z" fill="#fdfaf4" />

          {/* hat */}
          <path d="M381 92 q24 -34 48 0 z" fill="#d2302a" />
          <path d="M425 78 q26 -20 32 6 q-16 9 -28 0 z" fill="#c42a24" />
          <rect x="377" y="86" width="56" height="13" rx="6.5" fill="#fdfaf4" />
          <circle cx="458" cy="86" r="9.5" fill="#fdfaf4" />
        </g>
      </g>
    </svg>
  )
}

// ---------------------------------------------------------------- states

// Santa hurtling along on his sleigh, hanging on to his hat.
export function Loading({ text = 'Loading...' }) {
  return (
    <div className="loading" role="status">
      <svg className="loading-art" viewBox="0 0 170 72" aria-hidden="true">
        <g className="speed" stroke="#c6b196" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M2 20 H40" strokeDasharray="12 9" />
          <path d="M6 34 H34" strokeDasharray="10 8" />
          <path d="M2 48 H44" strokeDasharray="14 10" />
        </g>

        <g className="sleigh">
          {/* hat streaming out behind him */}
          <path d="M71 11 q-20 -9 -33 1 q15 11 32 3 z" fill="#d2302a" />
          <circle cx="36" cy="13" r="5.2" fill="#fdfaf4" />

          {/* santa */}
          <path d="M66 40 q2 -15 15 -15 q13 0 15 15 z" fill="#d2302a" />
          <path d="M74 18 q8 17 15 0 q-1 11 -7.5 12.5 q-6.5 -1.5 -7.5 -12.5 z" fill="#fdfaf4" />
          <circle cx="81.5" cy="18" r="10" fill="#f5c9a4" />
          <circle cx="78" cy="16" r="1.8" fill="#3f2b22" />
          <circle cx="85" cy="16" r="1.8" fill="#3f2b22" />
          <circle cx="74.5" cy="20.5" r="2.8" fill="#ef9f92" opacity="0.8" />
          <circle cx="88.5" cy="20.5" r="2.8" fill="#ef9f92" opacity="0.8" />
          <circle cx="81.5" cy="20.5" r="2.4" fill="#e08a7a" />
          <rect x="70" y="8" width="23" height="5.8" rx="2.9" fill="#fdfaf4" />

          {/* arm up, hanging on to it */}
          <path d="M71 29 q-8 -11 -14 -16" stroke="#c42a24" strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <circle cx="56" cy="12" r="4.8" fill="#fdfaf4" />
          <circle cx="56" cy="12" r="4.8" fill="none" stroke="#e3dccd" strokeWidth="1" />

          {/* sleigh */}
          <path d="M52 40 L112 40 Q118 40 116 50 L58 50 Q52 50 52 40 Z" fill="#1c6b4a" />
          <path d="M52 40 L52 27 Q52 23 58 23 L64 23 L64 40 Z" fill="#175b3e" />
          <path d="M112 40 Q128 38 126 25 Q125 18 117 20 Q123 24 120 31 Q117 37 112 40 Z" fill="#1c6b4a" />
          <path d="M58 50 L58 56 M106 50 L106 56" stroke="#c98d19" strokeWidth="3" strokeLinecap="round" />
          <path d="M46 58 H118 Q130 58 133 48" stroke="#e5a72c" strokeWidth="4" strokeLinecap="round" fill="none" />
          <rect x="66" y="43" width="34" height="4" rx="2" fill="#e5a72c" />
        </g>

        <g className="puff" fill="#ffffff">
          <circle cx="54" cy="64" r="4.5" /><circle cx="76" cy="66" r="3.6" />
          <circle cx="100" cy="64" r="4" />
        </g>
      </svg>
      <span>{text}</span>
    </div>
  )
}

function CrackedBauble() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <line x1="12" y1="1.5" x2="12" y2="4" stroke="#a3221d" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="9.6" y="3.6" width="4.8" height="2.8" rx="0.9" fill="#a3221d" />
      <circle cx="12" cy="14.5" r="7.8" fill="#d2302a" />
      <path d="M12 6.8 L8.6 12 L12.6 14.6 L9.4 22.1" fill="none" stroke="#fff7ee" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="16.2" cy="12" r="1.5" fill="#fff7ee" opacity="0.5" />
    </svg>
  )
}

function CryingSanta() {
  return (
    <svg className="notice-santa" viewBox="0 0 84 62" aria-hidden="true">
      {/* arms resting on the frame */}
      <path d="M30 42 q-12 2 -16 9" stroke="#d2302a" strokeWidth="11" strokeLinecap="round" fill="none" />
      <path d="M54 42 q12 2 16 9" stroke="#d2302a" strokeWidth="11" strokeLinecap="round" fill="none" />
      <ellipse cx="13" cy="53" rx="8.5" ry="6.4" fill="#fdfaf4" />
      <ellipse cx="71" cy="53" rx="8.5" ry="6.4" fill="#fdfaf4" />

      {/* beard */}
      <path d="M29 28 q13 30 26 0 q-1 17 -13 19 q-12 -2 -13 -19 z" fill="#fdfaf4" />
      <g fill="#fdfaf4">
        <circle cx="30" cy="35" r="5.4" /><circle cx="34" cy="42" r="6" />
        <circle cx="42" cy="46" r="6" /><circle cx="50" cy="42" r="6" />
        <circle cx="54" cy="35" r="5.4" />
      </g>

      {/* face */}
      <circle cx="42" cy="28" r="13" fill="#f5c9a4" />
      <path d="M34 27 q3 -4.6 6 0" stroke="#3f2b22" strokeWidth="1.9" fill="none" strokeLinecap="round" />
      <path d="M44 27 q3 -4.6 6 0" stroke="#3f2b22" strokeWidth="1.9" fill="none" strokeLinecap="round" />
      <circle cx="31.5" cy="32" r="3.6" fill="#ef9f92" opacity="0.85" />
      <circle cx="52.5" cy="32" r="3.6" fill="#ef9f92" opacity="0.85" />
      <circle cx="42" cy="31" r="3.2" fill="#e08a7a" />
      <ellipse cx="42" cy="38.5" rx="3.6" ry="3" fill="#8c3b31" />

      {/* tears */}
      <path d="M35 31 q-2.6 4.2 0 5.6 q2.6 -1.4 0 -5.6 z" fill="#5aa9e6" />
      <path d="M49 34 q-2.6 4.2 0 5.6 q2.6 -1.4 0 -5.6 z" fill="#5aa9e6" />

      {/* hat */}
      <path d="M30 16 q12 -18 24 0 z" fill="#d2302a" />
      <path d="M51 8 q14 -9 17 4 q-9 5 -14 0 z" fill="#c42a24" />
      <rect x="27" y="13" width="30" height="7" rx="3.5" fill="#fdfaf4" />
      <circle cx="69" cy="13" r="5.2" fill="#fdfaf4" />
    </svg>
  )
}

function Holly() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 13 Q5 12 3 6 Q10 5 12 13 Z" fill="#1c6b4a" />
      <path d="M12 13 Q19 12 21 6 Q14 5 12 13 Z" fill="#20835a" />
      <circle cx="10.4" cy="16.6" r="2.7" fill="#d2302a" />
      <circle cx="15" cy="17.6" r="2.4" fill="#b3231d" />
      <circle cx="12.6" cy="20.2" r="2.2" fill="#d2302a" />
    </svg>
  )
}

// A message box with a festive marker. kind: "bad" | "good"
export function Notice({ kind = 'bad', style, children }) {
  return (
    <div className={'notice notice-' + kind} style={style} role={kind === 'bad' ? 'alert' : 'status'}>
      {kind === 'bad' && <CryingSanta />}
      <span className="notice-art">{kind === 'bad' ? <CrackedBauble /> : <Holly />}</span>
      <span>{children}</span>
    </div>
  )
}

// Shown when there is nothing yet: an empty sack waiting to be filled.
export function EmptyGift({ title, children }) {
  return (
    <div className="empty">
      <svg className="empty-art" viewBox="0 0 90 80" aria-hidden="true">
        <path d="M23 26 q22 -9 44 0 q11 30 3 44 q-25 8 -50 0 q-8 -14 3 -44 z" fill="#e8dcc6" stroke="#b79a6e" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M23 26 q22 -9 44 0 q-5 8 -22 8 q-17 0 -22 -8 z" fill="#d6c4a3" stroke="#b79a6e" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M34 20 q11 -8 22 0" fill="none" stroke="#b79a6e" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M45 34 v26" stroke="#c7b291" strokeWidth="1.4" strokeDasharray="3 4" strokeLinecap="round" />
      </svg>
      {title && <p className="empty-title">{title}</p>}
      {children}
    </div>
  )
}

// For the "page doesn't exist" screen: Santa head first in a snowdrift,
// sack tipped over, presents everywhere.
export function LostSanta() {
  return (
    <svg className="lost-art" viewBox="0 0 300 200" role="img" aria-label="Santa upside down in a snowdrift with his sack tipped over and presents scattered">
      <g fill="#ffffff" opacity="0.85">
        <circle cx="34" cy="26" r="2.8" /><circle cx="98" cy="14" r="2.2" />
        <circle cx="208" cy="22" r="2.6" /><circle cx="266" cy="44" r="2.3" />
        <circle cx="152" cy="34" r="2" /><circle cx="284" cy="96" r="2.2" />
        <circle cx="16" cy="78" r="2.1" />
      </g>

      {/* snowdrift */}
      <ellipse cx="150" cy="180" rx="142" ry="31" fill="#e6ecf5" />
      <ellipse cx="144" cy="169" rx="116" ry="22" fill="#fdfaf4" />
      <ellipse cx="110" cy="158" rx="30" ry="8.5" fill="#d3dcea" />
      <g fill="#ffffff">
        <circle cx="80" cy="156" r="5" /><circle cx="142" cy="157" r="4.2" />
        <circle cx="94" cy="151" r="3.4" />
      </g>

      {/* legs sticking up out of the hole */}
      <path d="M103 158 q-8 -26 -14 -44" stroke="#c42a24" strokeWidth="15" strokeLinecap="round" fill="none" />
      <path d="M121 158 q9 -28 16 -46" stroke="#d2302a" strokeWidth="15" strokeLinecap="round" fill="none" />
      <rect x="79" y="112" width="21" height="10" rx="5" fill="#fdfaf4" transform="rotate(-25 89 117)" />
      <rect x="128" y="110" width="21" height="10" rx="5" fill="#fdfaf4" transform="rotate(25 138 115)" />
      <path d="M90 114 q-18 -2 -17 -11 q1 -10 17 -7 z" fill="#3f2b22" />
      <path d="M136 112 q17 -5 18 4 q1 10 -15 10 z" fill="#3f2b22" />

      {/* his hat, knocked off into the snow */}
      <path d="M38 148 q24 -5 40 6 q-18 11 -40 5 z" fill="#d2302a" />
      <ellipse cx="38" cy="153" rx="7" ry="10" fill="#fdfaf4" />
      <circle cx="84" cy="155" r="7.5" fill="#fdfaf4" />

      {/* sack, tipped over and open */}
      <path d="M216 170 q-18 -8 -16 -30 q2 -24 26 -30 q26 -6 36 11 q11 19 -3 36 q-15 19 -43 13 z" fill="#e8dcc6" stroke="#b79a6e" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="212" cy="162" rx="17" ry="11" transform="rotate(-30 212 162)" fill="#c9b48e" stroke="#b79a6e" strokeWidth="2" />
      <path d="M204 138 q12 -9 26 -6" fill="none" stroke="#b79a6e" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M246 120 q10 -7 16 1" fill="none" stroke="#b79a6e" strokeWidth="2.6" strokeLinecap="round" />

      {/* presents spilled out */}
      <g transform="rotate(-10 172 148)">
        <rect x="157" y="136" width="30" height="24" rx="3" fill="#d2302a" />
        <rect x="168" y="136" width="8" height="24" fill="#f0c45a" />
        <rect x="157" y="145" width="30" height="6" fill="#f0c45a" />
      </g>
      <g transform="rotate(14 160 168)">
        <rect x="148" y="159" width="25" height="19" rx="3" fill="#2f6fb5" />
        <rect x="157" y="159" width="7" height="19" fill="#fdfaf4" />
        <rect x="148" y="166" width="25" height="5" fill="#fdfaf4" />
      </g>
      <g transform="rotate(-7 199 172)">
        <rect x="188" y="163" width="22" height="18" rx="3" fill="#1c6b4a" />
        <rect x="195" y="163" width="7" height="18" fill="#f0c45a" />
      </g>
      <circle cx="238" cy="176" r="7.5" fill="#e5a72c" />
      <circle cx="236" cy="173.5" r="2.2" fill="#fff" opacity="0.6" />
    </svg>
  )
}

// For the crash screen: a snowman that has lost his head.
export function BrokenSnowman() {
  return (
    <svg className="lost-art" viewBox="0 0 300 200" role="img" aria-label="A snowman whose head has fallen off and rolled away">
      <g fill="#ffffff" opacity="0.85">
        <circle cx="36" cy="26" r="2.6" /><circle cx="100" cy="16" r="2.1" />
        <circle cx="236" cy="28" r="2.5" /><circle cx="276" cy="64" r="2.2" />
        <circle cx="168" cy="40" r="1.9" />
      </g>

      <ellipse cx="150" cy="182" rx="142" ry="28" fill="#e6ecf5" />
      <ellipse cx="144" cy="172" rx="116" ry="20" fill="#fdfaf4" />

      {/* twig arms */}
      <g stroke="#7a4a28" strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path d="M86 104 l-28 -14" /><path d="M58 90 l-10 -8" /><path d="M58 90 l-12 3" />
        <path d="M138 102 l26 -16" /><path d="M164 86 l9 -9" /><path d="M164 86 l-11 0" />
      </g>

      {/* body */}
      <circle cx="112" cy="146" r="36" fill="#fffdf9" stroke="#dbe3ed" strokeWidth="2.4" />
      <circle cx="112" cy="106" r="26" fill="#fffdf9" stroke="#dbe3ed" strokeWidth="2.4" />
      <g fill="#3f2b22">
        <circle cx="112" cy="138" r="3.4" /><circle cx="112" cy="150" r="3.4" />
        <circle cx="112" cy="162" r="3.4" />
      </g>

      {/* scarf where the head used to be */}
      <path d="M90 84 q22 11 45 0 l3 10 q-25 11 -51 0 z" fill="#d2302a" />
      <path d="M133 92 q14 10 9 28 l-11 -4 q5 -12 -5 -20 z" fill="#b3231d" />

      {/* the head, rolled off */}
      <circle cx="212" cy="156" r="25" fill="#fffdf9" stroke="#dbe3ed" strokeWidth="2.4" />
      <circle cx="203" cy="148" r="3.2" fill="#3f2b22" />
      <circle cx="218" cy="151" r="3.2" fill="#3f2b22" />
      <path d="M210 160 l24 9 l-21 5 z" fill="#e08a2c" />
      <g fill="#3f2b22">
        <circle cx="200" cy="165" r="1.9" /><circle cx="206" cy="170" r="1.9" />
        <circle cx="213" cy="172" r="1.9" />
      </g>

      {/* his hat, left behind */}
      <ellipse cx="256" cy="176" rx="22" ry="6" fill="#3f2b22" />
      <path d="M244 176 q0 -22 3 -26 q9 -3 18 0 q3 4 3 26 z" fill="#3f2b22" />
      <path d="M243 164 q12 4 26 0 l0 6 q-14 4 -26 0 z" fill="#d2302a" />
    </svg>
  )
}

// Gentle snow over the whole page. Paused by prefers-reduced-motion in CSS.
export function Snowfall() {
  const flakes = [
    { l: 4, s: 6, d: 13, delay: 0, drift: 30 },
    { l: 11, s: 4, d: 17, delay: 3, drift: -22 },
    { l: 19, s: 7, d: 11, delay: 6, drift: 38 },
    { l: 26, s: 3, d: 19, delay: 1, drift: -16 },
    { l: 33, s: 5, d: 15, delay: 8, drift: 26 },
    { l: 41, s: 8, d: 12, delay: 4, drift: -34 },
    { l: 48, s: 4, d: 18, delay: 10, drift: 20 },
    { l: 56, s: 6, d: 14, delay: 2, drift: -28 },
    { l: 63, s: 3, d: 20, delay: 7, drift: 34 },
    { l: 70, s: 7, d: 12, delay: 11, drift: -20 },
    { l: 78, s: 5, d: 16, delay: 5, drift: 28 },
    { l: 85, s: 4, d: 19, delay: 9, drift: -36 },
    { l: 92, s: 6, d: 13, delay: 12, drift: 22 },
    { l: 97, s: 3, d: 17, delay: 2, drift: -24 },
  ]
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <i
          key={i}
          style={{
            left: f.l + '%',
            width: f.s + 'px',
            height: f.s + 'px',
            animationDuration: f.d + 's',
            animationDelay: '-' + f.delay + 's',
            '--drift': f.drift + 'px',
          }}
        />
      ))}
    </div>
  )
}

// A wrapped present. The lid lifts off when `open` is true.
export function GiftBox() {
  return (
    <svg viewBox="0 0 240 210" aria-hidden="true">
      <ellipse cx="120" cy="192" rx="78" ry="11" fill="#e6d9c2" />

      <rect x="42" y="92" width="156" height="94" rx="8" fill="#c8262c" />
      <rect x="42" y="92" width="156" height="94" rx="8" fill="none" stroke="#9e1d22" strokeWidth="2" />
      <rect x="104" y="92" width="32" height="94" fill="#e5a72c" />
      <rect x="42" y="126" width="156" height="24" fill="#e5a72c" />
      <rect x="104" y="126" width="32" height="24" fill="#f0c45a" />

      <g className="lid">
        <rect x="30" y="62" width="180" height="36" rx="8" fill="#b62127" />
        <rect x="30" y="62" width="180" height="36" rx="8" fill="none" stroke="#8f181d" strokeWidth="2" />
        <rect x="104" y="62" width="32" height="36" fill="#e5a72c" />
        <path d="M120 62 q-34 -24 -12 -36 q22 -10 12 36 z" fill="#f0c45a" stroke="#c98d19" strokeWidth="2" strokeLinejoin="round" />
        <path d="M120 62 q34 -24 12 -36 q-22 -10 -12 36 z" fill="#f0c45a" stroke="#c98d19" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="120" cy="58" r="10" fill="#e5a72c" stroke="#c98d19" strokeWidth="2" />
      </g>
    </svg>
  )
}

// One burst of confetti, fired when the box opens.
export function Confetti() {
  const colours = ['#c8262c', '#1e6b4a', '#e5a72c', '#fdfaf4', '#2f6fb5', '#f0c45a']
  const bits = Array.from({ length: 26 }, (_, i) => {
    const angle = (i / 26) * Math.PI * 2
    const spread = 150 + ((i * 37) % 120)
    return {
      bx: Math.cos(angle) * spread,
      by: Math.sin(angle) * spread - 60,
      br: ((i * 53) % 720) - 360,
      c: i % 3 === 0 ? '#ffffff' : colours[i % colours.length],
      round: i % 3 === 0,
      delay: (i % 6) * 0.035,
    }
  })
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i
          key={i}
          style={{
            background: b.c,
            borderRadius: b.round ? '50%' : '2px',
            width: b.round ? '8px' : '9px',
            height: b.round ? '8px' : '14px',
            animationDelay: b.delay + 's',
            '--bx': b.bx + 'px',
            '--by': b.by + 'px',
            '--br': b.br + 'deg',
          }}
        />
      ))}
    </div>
  )
}
