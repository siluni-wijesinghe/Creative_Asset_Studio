const sans = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const heart =
  "M8 14 C8 14 0 9 0 4.5 C0 1.5 2.2 0 4.2 0 C5.8 0 7.2 .9 8 2.2 C8.8 .9 10.2 0 11.8 0 C13.8 0 16 1.5 16 4.5 C16 9 8 14 8 14Z";

// Points of an 8-sided shape (used for the pizza)
const octagon = (cx, cy, r) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = ((i * 45 + 22.5) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

const cards = [
  { type: "ig", x: 0, y: 110, rot: -5, delay: 0.5, floatDelay: -1, mobile: false },
  { type: "fb", x: 183, y: 30, rot: 3, delay: 0.2, floatDelay: -3, mobile: true },
  { type: "web", x: 366, y: 120, rot: 4, delay: 0.8, floatDelay: -5, mobile: true },
  { type: "mkt", x: 549, y: 60, rot: -4, delay: 1.1, floatDelay: -2, mobile: false },
];

function InstagramCard() {
  return (
    <g clipPath="url(#clipIG)">
      <rect width="165" height="240" fill="#fff" />
      <circle cx="18" cy="18" r="8" fill="#d4d4d4" />
      <text x="32" y="21" fontSize="8" fontWeight="600" fontFamily={sans} fill="#111">studio.ceramics</text>
      <text x="147" y="20" fontSize="10" fontFamily={sans} fill="#111">···</text>

      {/* Picture: faceted mug */}
      <g transform="translate(0 36)">
        <rect width="165" height="150" fill="#e9dfcc" />
        <polygon points="0,0 100,0 0,90" fill="#f1e8d8" />
        <polygon points="165,150 165,70 80,150" fill="#ddd0b8" />
        {/* leaves in the corners */}
        <polygon points="0,90 24,70 18,150 0,150" fill="#2f4d3a" />
        <polygon points="24,70 38,150 18,150" fill="#1f3629" />
        <polygon points="165,100 150,80 146,150 165,150" fill="#2f4d3a" />
        <polygon points="150,80 138,150 146,150" fill="#3a5a45" />
        {/* shadow */}
        <polygon points="36,116 60,122 100,124 134,118 112,112 50,112" fill="#7a6a50" opacity="0.25" />
        {/* handle */}
        <polygon points="118,60 134,62 142,74 130,76 124,68" fill="#f1e5ce" />
        <polygon points="142,74 140,90 128,98 130,76" fill="#d9c5a5" />
        <polygon points="130,76 128,98 116,92 120,84 124,80" fill="#b99f79" />
        {/* body */}
        <polygon points="40,52 58,58 60,112 46,104" fill="#c4aa86" />
        <polygon points="58,58 80,60 80,114 60,112" fill="#dcc9aa" />
        <polygon points="80,60 102,58 100,112 80,114" fill="#ecdcc2" />
        <polygon points="102,58 120,52 114,104 100,112" fill="#f5eada" />
        {/* blue band */}
        <polygon points="43,76 59,80 60,92 46,88" fill="#1d4fa8" />
        <polygon points="59,80 80,82 80,94 60,92" fill="#2a62c2" />
        <polygon points="80,82 101,80 100,92 80,94" fill="#3a74d6" />
        <polygon points="101,80 117,76 114,88 100,92" fill="#4a82e0" />
        {/* rim and opening */}
        <polygon points="40,52 46,45 62,41 80,39 98,41 114,45 120,52 114,59 98,63 80,64 62,63 46,59" fill="#f8efe0" />
        <polygon points="47,52 54,47 66,44 80,43 80,58 66,57 54,56" fill="#8a7556" />
        <polygon points="80,43 94,44 106,47 113,52 106,56 94,57 80,58" fill="#a68d68" />
      </g>

      <path d={heart} transform="translate(10 196)" fill="#ed4956" />
      <circle cx="40" cy="203" r="6.5" fill="none" stroke="#111" strokeWidth="1.3" />
      <path d="M58 197 L72 203 L58 209 L61 203 Z" fill="none" stroke="#111" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="79" cy="203" r="2" fill="#3897f0" />
      <circle cx="86" cy="203" r="2" fill="#c4c4c4" />
      <circle cx="93" cy="203" r="2" fill="#c4c4c4" />
      <path d="M144 196 H155 V210 L149.5 206 L144 210 Z" fill="none" stroke="#111" strokeWidth="1.3" strokeLinejoin="round" />
      <text x="10" y="222" fontSize="7" fontWeight="700" fontFamily={sans} fill="#111">1,248 likes</text>
      <text x="10" y="231" fontSize="6.5" fontFamily={sans} fill="#111">
      <tspan fontWeight="700">studio.ceramics </tspan>Cobalt glaze. <tspan fill="#3897f0">#handmade</tspan>
      </text>
    </g>
  );
}

function FacebookCard() {
  return (
    <g clipPath="url(#clipFB)">
      <rect width="165" height="236" fill="#fff" />
      <rect width="165" height="22" fill="#4267b2" />
      {[14, 44, 74, 104, 140].map((x) => (
        <rect key={x} x={x} y="7" width="10" height="8" rx="2" fill="#fff" opacity="0.85" />
      ))}
      <circle cx="18" cy="40" r="8" fill="#b8c2d9" />
      <text x="32" y="39" fontSize="8" fontWeight="700" fontFamily={sans} fill="#111">Sage &amp; Stone Studio</text>
      <text x="32" y="48" fontSize="6" fontFamily={sans} fill="#999">Just now</text>
      <text x="10" y="67" fontSize="6.5" fontFamily={sans} fill="#555">
      New in: the sage planter. <tspan fill="#4267b2">#plants</tspan>
      </text>

      {/* Picture: faceted sage plant in a cream pot */}
      <g transform="translate(0 76)">
        <rect width="165" height="106" fill="#dfe6dc" />
        <polygon points="0,0 165,0 0,60" fill="#e8eee4" />
        <polygon points="165,106 165,40 100,106" fill="#d3dccf" />
        {/* leaves (drawn first so the pot covers the stems) */}
        <polygon points="76,66 30,56 22,44" fill="#1f3629" />
        <polygon points="76,66 22,44 50,52" fill="#34523f" />
        <polygon points="88,66 134,56 142,44" fill="#1f3629" />
        <polygon points="88,66 142,44 114,52" fill="#34523f" />
        <polygon points="80,64 48,40 44,24" fill="#284231" />
        <polygon points="80,64 44,24 68,36" fill="#3a5a45" />
        <polygon points="84,64 116,40 120,24" fill="#284231" />
        <polygon points="84,64 120,24 96,36" fill="#3a5a45" />
        <polygon points="82,64 74,22 82,8" fill="#3a5a45" />
        <polygon points="82,64 82,8 90,22" fill="#2f4d3a" />
        {/* pot */}
        <polygon points="62,70 82,70 80,104 67,104" fill="#dcc9aa" />
        <polygon points="82,70 103,70 98,104 80,104" fill="#ecdcc2" />
        <polygon points="64,82 82,82 81,90 66,90" fill="#2a62c2" />
        <polygon points="82,82 101,82 100,90 81,90" fill="#3a74d6" />
        <polygon points="58,64 107,64 103,70 62,70" fill="#f8efe0" />
      </g>

      <circle cx="14" cy="193" r="4" fill="#4267b2" />
      <circle cx="21" cy="193" r="4" fill="#ed4956" />
      <text x="29" y="196" fontSize="6.5" fontFamily={sans} fill="#555">24</text>
      <text x="155" y="196" textAnchor="end" fontSize="6.5" fontFamily={sans} fill="#555">6 Shares</text>
      <line x1="0" y1="203" x2="165" y2="203" stroke="#e5e5e5" />
      <text x="41" y="222" textAnchor="middle" fontSize="8" fontFamily={sans} fill="#777">Like</text>
      <text x="124" y="222" textAnchor="middle" fontSize="8" fontFamily={sans} fill="#777">Share</text>
    </g>
  );
}

function WebsiteCard() {
  return (
    <g clipPath="url(#clipWeb)">
      <rect width="165" height="224" fill="#fff" />

      {/* Picture: warm faceted landscape */}
      <g transform="translate(8 8)">
        <g clipPath="url(#clipWebImg)">
          <rect width="149" height="104" fill="#e9a46a" />
          <polygon points="0,0 149,0 149,40 0,70" fill="#f0b886" />
          <polygon points="0,70 149,40 149,104 0,104" fill="#c9773f" />
          <polygon points="0,104 60,60 149,104" fill="#a85d2c" />
          <polygon points="100,104 149,70 149,104" fill="#8a4a22" />
          {/* sun */}
          <polygon points="100,20 112,24 118,34 112,44 100,48 88,44 82,34 88,24" fill="#fbeacc" />
          <polygon points="100,20 112,24 118,34 100,34" fill="#fff5e2" />
          {/* leaves */}
          <polygon points="0,104 14,60 28,104" fill="#2f4d3a" />
          <polygon points="14,60 36,104 28,104" fill="#3a5a45" />
        </g>
      </g>

      <text x="82.5" y="134" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily={sans} fill="#111">Golden Hour Collection</text>
      <text x="82.5" y="148" textAnchor="middle" fontSize="6.5" fontFamily={sans} fill="#666">Warm tones and soft light, our new</text>
      <text x="82.5" y="157" textAnchor="middle" fontSize="6.5" fontFamily={sans} fill="#666">autumn range is here.</text>
      <text x="82.5" y="174" textAnchor="middle" fontSize="6" fontFamily={sans} fill="#999">New this week</text>
      <rect x="42" y="188" width="81" height="20" rx="3" fill="#b59a8a" />
      <text x="82.5" y="201" textAnchor="middle" fontSize="7" fontFamily={sans} fill="#fff">Shop Now</text>
    </g>
  );
}

function MarketplaceCard() {
  return (
    <g clipPath="url(#clipMkt)">
      <rect width="165" height="150" fill="#fff" />

      {/* Picture: faceted pizza on orange */}
      <g clipPath="url(#clipMktImg)">
        <rect x="6" y="6" width="153" height="92" fill="#f26a1b" />
        <polygon points="6,6 110,6 6,70" fill="#f78a3c" />
        <polygon points="159,98 159,30 80,98" fill="#e5560e" />
        <polygon points={octagon(82, 52, 38)} fill="#fff" />
        <polygon points={octagon(82, 52, 33)} fill="#e8b562" />
        {Array.from({ length: 8 }, (_, i) => {
          const a1 = ((i * 45 + 22.5) * Math.PI) / 180;
          const a2 = ((i * 45 + 67.5) * Math.PI) / 180;
          const r = 28;
          const pts = `82,52 ${(82 + r * Math.cos(a1)).toFixed(1)},${(52 + r * Math.sin(a1)).toFixed(1)} ${(82 + r * Math.cos(a2)).toFixed(1)},${(52 + r * Math.sin(a2)).toFixed(1)}`;
          return <polygon key={i} points={pts} fill={i % 2 ? "#f0d494" : "#f7e3b0"} />;
        })}
        {[[72, 42], [92, 44], [80, 60], [96, 58], [68, 56]].map(([cx, cy], i) => (
          <polygon
            key={i}
            points={`${cx},${cy - 4} ${cx + 4},${cy} ${cx},${cy + 4} ${cx - 4},${cy}`}
            fill="#d94a2b"
          />
        ))}
        {[[84, 50], [74, 50], [88, 66]].map(([cx, cy], i) => (
          <polygon key={i} points={`${cx},${cy - 3} ${cx + 3},${cy + 2} ${cx - 3},${cy + 2}`} fill="#4c8c3a" />
        ))}
      </g>

      <circle cx="20" cy="20" r="8" fill="#fff" />
      <path d={heart} transform="translate(15.6 16.2) scale(0.55)" fill="#f26a1b" />
      <text x="10" y="114" fontSize="9" fontWeight="700" fontFamily={sans} fill="#111">Margherita Pizza</text>
      <text x="10" y="132" fontSize="10" fontWeight="700" fontFamily={sans} fill="#f26a1b">$12.40</text>
      <text x="155" y="132" textAnchor="end" fontSize="8" fontFamily={sans} fill="#444">
        <tspan fill="#f59e0b">★</tspan> 4.9
      </text>
    </g>
  );
}

const views = { ig: InstagramCard, fb: FacebookCard, web: WebsiteCard, mkt: MarketplaceCard };

export default function HeroMockups() {
  return (
    <div className="overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 720 420" className="hero-mock-svg">
        <defs>
          <clipPath id="clipIG"><rect width="165" height="240" rx="12" /></clipPath>
          <clipPath id="clipFB"><rect width="165" height="236" rx="12" /></clipPath>
          <clipPath id="clipWeb"><rect width="165" height="224" rx="10" /></clipPath>
          <clipPath id="clipMkt"><rect width="165" height="150" rx="12" /></clipPath>
          <clipPath id="clipWebImg"><rect width="149" height="104" rx="4" /></clipPath>
          <clipPath id="clipMktImg"><rect x="6" y="6" width="153" height="92" rx="8" /></clipPath>
        </defs>
        {cards.map((c, i) => {
          const Card = views[c.type];
          return (
            <g
              key={i}
              transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`}
              className={c.mobile ? "" : "mock-hide-mobile"}
            >
              <g className="mock-enter" style={{ animationDelay: `${c.delay}s` }}>
                <g className="mock-float" style={{ animationDelay: `${c.floatDelay}s` }}>
                  <Card />
                </g>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}