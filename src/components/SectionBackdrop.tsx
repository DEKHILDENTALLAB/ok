export type SectionBackdropVariant =
  | 'prestations'
  | 'partenaires'
  | 'collaboration'
  | 'tarifs'
  | 'engagement'
  | 'contact';

interface SectionBackdropProps {
  variant: SectionBackdropVariant;
}

export function SectionBackdrop({ variant }: SectionBackdropProps) {
  if (variant === 'prestations') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#EDF5FA] via-[#E2EFF6] to-[#EDF5F4]"
      >
        {/* Porcelain & sapphire atmospheric glows */}
        <div className="ddl-orb-1 absolute -right-24 -top-20 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(59,176,181,0.28)_0%,rgba(59,176,181,0.08)_48%,transparent_72%)] blur-[72px]" />
        <div className="ddl-orb-2 absolute -left-24 bottom-0 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(8,42,78,0.16)_0%,rgba(15,59,105,0.06)_50%,transparent_72%)] blur-[80px]" />
        <div className="ddl-grid-light absolute inset-0 opacity-65" />

        {/* Subtle porcelain light sweep */}
        <div className="ddl-canvas-sweep absolute -inset-y-16 w-[36%] bg-gradient-to-r from-transparent via-white/35 to-transparent" />

        {/* 3-Unit Zirconia Bridge CAD Wireframe — Top Right */}
        <svg
          viewBox="0 0 460 220"
          fill="none"
          className="ddl-float-slow absolute -right-12 top-6 w-[340px] max-w-[55vw] opacity-[0.18] lg:w-[450px]"
        >
          {/* Baseline alveolar contour */}
          <path
            d="M14 176 Q115 152, 230 162 T446 172"
            stroke="#082A4E"
            strokeWidth="1.2"
            strokeDasharray="5 6"
          />
          {/* Left abutment crown */}
          <path
            d="M66 64 C52 66, 44 88, 48 118 C52 142, 62 152, 76 154 C96 156, 118 152, 130 142 C142 132, 146 98, 138 76 C132 60, 118 54, 102 58 C90 61, 78 62, 66 64 Z"
            stroke="#082A4E"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Left Cr-Co intrados collar ring */}
          <ellipse cx="95" cy="140" rx="34" ry="8" stroke="#1F8286" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Central pontic crown */}
          <path
            d="M168 58 C154 62, 146 86, 150 116 C154 140, 174 150, 210 150 C246 150, 266 138, 270 112 C274 86, 264 60, 246 56 C228 52, 218 62, 208 62 C198 62, 184 54, 168 58 Z"
            stroke="#1F8286"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M174 84 C190 96, 224 96, 242 84" stroke="#082A4E" strokeWidth="1.1" strokeLinecap="round" />
          {/* Right abutment crown */}
          <path
            d="M300 62 C286 66, 278 90, 282 118 C286 142, 304 152, 330 154 C354 156, 376 146, 384 124 C392 98, 386 72, 370 62 C356 54, 342 62, 330 62 C320 62, 310 59, 300 62 Z"
            stroke="#082A4E"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Right Cr-Co intrados collar ring */}
          <ellipse cx="334" cy="140" rx="35" ry="8" stroke="#1F8286" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Connector bars */}
          <path d="M138 106 C144 103, 146 103, 152 106" stroke="#082A4E" strokeWidth="2" strokeLinecap="round" />
          <path d="M268 106 C274 103, 276 103, 282 106" stroke="#082A4E" strokeWidth="2" strokeLinecap="round" />
          {/* Margin caliper line */}
          <line x1="36" y1="32" x2="404" y2="32" stroke="#1F8286" strokeWidth="0.9" strokeDasharray="3 7" />
          <circle cx="95" cy="32" r="3" fill="#1F8286" />
          <circle cx="210" cy="32" r="3" fill="#082A4E" />
          <circle cx="334" cy="32" r="3" fill="#1F8286" />
        </svg>

        {/* Anterior Ceramic Veneer Arc — Bottom Left */}
        <svg
          viewBox="0 0 380 180"
          fill="none"
          className="ddl-float-reverse absolute -left-10 bottom-8 hidden w-[260px] opacity-[0.16] md:block lg:w-[330px]"
        >
          <path
            d="M28 148 Q190 22, 352 148"
            stroke="#1F8286"
            strokeWidth="1.1"
            strokeDasharray="4 6"
          />
          {[
            { x: 64, y: 118, w: 28, h: 40, rot: -20 },
            { x: 106, y: 88, w: 28, h: 42, rot: -12 },
            { x: 152, y: 68, w: 32, h: 48, rot: -4 },
            { x: 198, y: 68, w: 32, h: 48, rot: 4 },
            { x: 244, y: 88, w: 28, h: 42, rot: 12 },
            { x: 286, y: 118, w: 28, h: 40, rot: 20 },
          ].map((v, i) => (
            <g key={i} transform={`translate(${v.x} ${v.y}) rotate(${v.rot})`}>
              <rect
                x={0}
                y={0}
                width={v.w}
                height={v.h}
                rx={9}
                stroke="#082A4E"
                strokeWidth="1.35"
                fill="rgba(255,255,255,0.28)"
              />
              <line x1={6} y1={10} x2={v.w - 6} y2={10} stroke="#3BB0B5" strokeWidth="1" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (variant === 'partenaires') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#CFE4EC] via-[#DEEEF3] to-[#CEE0EC]"
      >
        {/* Crystal-teal & sapphire studio glows */}
        <div className="ddl-orb-4 absolute -left-20 top-0 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(59,176,181,0.34)_0%,rgba(59,176,181,0.1)_48%,transparent_72%)] blur-[70px]" />
        <div className="ddl-orb-3 absolute -right-16 bottom-0 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(8,42,78,0.22)_0%,rgba(15,59,105,0.08)_48%,transparent_72%)] blur-[78px]" />

        {/* Technical CAD scanner grid */}
        <div className="ddl-grid-canvas absolute inset-0 opacity-75" />

        {/* Soft horizontal 3D intraoral laser scan beam */}
        <div className="ddl-scan-y absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-transparent via-[#3BB0B5]/24 to-transparent" />

        {/* Rotating Zirconia CAD/CAM Milling Disc — Left */}
        <svg
          viewBox="0 0 260 260"
          fill="none"
          className="ddl-spin-slow absolute -left-16 top-1/2 w-[210px] -translate-y-1/2 opacity-[0.20] lg:w-[270px]"
        >
          <circle cx="130" cy="130" r="118" stroke="#082A4E" strokeWidth="1.5" />
          <circle cx="130" cy="130" r="106" stroke="#1F8286" strokeWidth="1.1" strokeDasharray="6 6" />
          <circle cx="130" cy="130" r="90" stroke="#082A4E" strokeWidth="1" />
          {/* Nested crown blanks inside zirconia disc */}
          {[
            { cx: 92, cy: 96, r: 16 },
            { cx: 132, cy: 84, r: 18 },
            { cx: 168, cy: 102, r: 15 },
            { cx: 170, cy: 148, r: 17 },
            { cx: 130, cy: 174, r: 19 },
            { cx: 88, cy: 148, r: 15 },
          ].map((blank, i) => (
            <g key={i}>
              <circle cx={blank.cx} cy={blank.cy} r={blank.r} stroke="#082A4E" strokeWidth="1.2" fill="rgba(255,255,255,0.22)" />
              <circle cx={blank.cx} cy={blank.cy} r={blank.r * 0.45} stroke="#1F8286" strokeWidth="0.9" strokeDasharray="2 3" />
            </g>
          ))}
        </svg>

        {/* Counter-rotating 3D Scanner Ring & Concentric Wave — Right */}
        <div className="pointer-events-none absolute -right-14 top-1/2 hidden h-[260px] w-[260px] -translate-y-1/2 items-center justify-center md:flex">
          <div className="ddl-radar-pulse absolute h-[180px] w-[180px] rounded-full border border-[#1F8286]/35" />
          <div className="ddl-radar-pulse-delayed absolute h-[180px] w-[180px] rounded-full border border-[#082A4E]/28" />
          <svg
            viewBox="0 0 240 240"
            fill="none"
            className="ddl-spin-reverse h-[230px] w-[230px] opacity-[0.20]"
          >
            <circle cx="120" cy="120" r="108" stroke="#082A4E" strokeWidth="1.2" strokeDasharray="3 8" />
            <circle cx="120" cy="120" r="82" stroke="#1F8286" strokeWidth="1.4" />
            <circle cx="120" cy="120" r="52" stroke="#082A4E" strokeWidth="1" strokeDasharray="8 6" />
            <path d="M120 12 V32 M120 208 V228 M12 120 H32 M208 120 H228" stroke="#1F8286" strokeWidth="1.4" />
          </svg>
        </div>
      </div>
    );
  }

  if (variant === 'collaboration') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#F3EFE6] via-[#ECF0F4] to-[#E3EEF2]"
      >
        {/* Warm champagne gold & pearl teal glows */}
        <div className="ddl-orb-3 absolute -left-20 top-10 h-[430px] w-[430px] rounded-full bg-[radial-gradient(circle,rgba(229,193,123,0.34)_0%,rgba(229,193,123,0.1)_48%,transparent_72%)] blur-[76px]" />
        <div className="ddl-orb-1 absolute -right-16 bottom-6 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(59,176,181,0.22)_0%,rgba(8,42,78,0.08)_50%,transparent_72%)] blur-[80px]" />

        {/* Twin interlocking dental arches — subtle gold & navy */}
        <svg
          viewBox="0 0 540 320"
          fill="none"
          className="ddl-drift-horizontal absolute -right-16 top-4 w-[380px] max-w-[60vw] opacity-[0.19] lg:w-[490px]"
        >
          {/* Upper arch curve */}
          <path
            d="M68 258 C68 92, 162 28, 270 28 C378 28, 472 92, 472 258"
            stroke="#082A4E"
            strokeWidth="1.4"
            strokeDasharray="6 6"
          />
          <path
            d="M112 258 C112 128, 184 72, 270 72 C356 72, 428 128, 428 258"
            stroke="#B68A3E"
            strokeWidth="1.3"
          />
          {/* Lower complementary arc */}
          <path
            d="M138 78 C138 228, 198 282, 270 282 C342 282, 402 228, 402 78"
            stroke="#1F8286"
            strokeWidth="1.1"
            strokeDasharray="3 7"
          />
          {/* Key node intersections */}
          {[
            { x: 148, y: 120 },
            { x: 204, y: 66 },
            { x: 270, y: 50 },
            { x: 336, y: 66 },
            { x: 392, y: 120 },
          ].map((pt, i) => (
            <g key={i}>
              <circle cx={pt.x} cy={pt.y} r="7" stroke="#B68A3E" strokeWidth="1.1" />
              <circle cx={pt.x} cy={pt.y} r="2.2" fill="#082A4E" />
            </g>
          ))}
        </svg>

        {/* Precision Titanium Implant Fixture — Bottom Left */}
        <svg
          viewBox="0 0 130 240"
          fill="none"
          className="ddl-float-slow-delayed absolute -left-2 bottom-4 hidden w-[96px] opacity-[0.17] md:block lg:w-[116px]"
        >
          <path
            d="M36 78 C24 62, 24 34, 38 20 C50 9, 80 9, 92 20 C106 34, 106 62, 94 78 Z"
            stroke="#B68A3E"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="44" y="78" width="42" height="16" rx="3" stroke="#082A4E" strokeWidth="1.3" />
          <path d="M44 98 H86 L81 206 C81 214, 49 214, 49 206 Z" stroke="#082A4E" strokeWidth="1.3" />
          {[116, 132, 148, 164, 180, 194].map((y) => (
            <line key={y} x1="40" y1={y + 4} x2="90" y2={y} stroke="#1F8286" strokeWidth="1.3" strokeLinecap="round" />
          ))}
          <line x1="65" y1="2" x2="65" y2="226" stroke="#B68A3E" strokeWidth="0.8" strokeDasharray="3 6" />
        </svg>
      </div>
    );
  }

  if (variant === 'tarifs') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#E7EFF5] via-[#EFF4F8] to-[#E2ECEF]"
      >
        {/* Crisp clinical drafting millimeter grid */}
        <div className="ddl-grid-drafting absolute inset-0 opacity-60" />
        <div className="ddl-orb-2 absolute -left-24 top-16 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(59,176,181,0.2)_0%,transparent_72%)] blur-[82px]" />
        <div className="ddl-orb-3 absolute -right-24 bottom-20 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(229,193,123,0.22)_0%,transparent_72%)] blur-[84px]" />

        {/* Stylized VITA Shade-Guide Fan — Top Right */}
        <svg
          viewBox="0 0 280 260"
          fill="none"
          className="ddl-sway-gentle absolute right-0 top-10 hidden w-[210px] opacity-[0.26] md:block lg:w-[250px]"
        >
          {[
            { deg: -32, color: '#FAF6EE', label: 'B1' },
            { deg: -16, color: '#F3EAD8', label: 'A1' },
            { deg: 0, color: '#EBDCC2', label: 'A2' },
            { deg: 16, color: '#E1CCA8', label: 'A3' },
            { deg: 32, color: '#D6BA8C', label: '1M2' },
          ].map((tab) => (
            <g key={tab.label} transform={`translate(140 232) rotate(${tab.deg})`}>
              <rect
                x="-15"
                y="-196"
                width="30"
                height="136"
                rx="9"
                fill={tab.color}
                stroke="#082A4E"
                strokeWidth="1.2"
              />
              <rect x="-4" y="-60" width="8" height="48" rx="2" stroke="#1F8286" strokeWidth="1" />
              <circle cx="0" cy="-24" r="2.2" fill="#082A4E" />
            </g>
          ))}
        </svg>

        {/* Molar Occlusal Heightmap Contours — Bottom Left */}
        <svg
          viewBox="0 0 260 260"
          fill="none"
          className="ddl-float-slow absolute -left-16 bottom-24 w-[220px] opacity-[0.17] lg:w-[290px]"
        >
          <path
            d="M72 48 C46 50, 32 76, 36 112 C40 144, 58 176, 94 188 C126 198, 168 192, 196 172 C226 150, 232 108, 218 76 C204 46, 174 42, 146 52 C122 60, 98 46, 72 48 Z"
            stroke="#082A4E"
            strokeWidth="1.5"
          />
          <path
            d="M84 72 C64 74, 56 94, 58 118 C60 140, 76 160, 102 168 C128 176, 158 172, 180 156 C202 140, 206 108, 194 88 C184 70, 164 68, 142 74 C122 80, 104 70, 84 72 Z"
            stroke="#1F8286"
            strokeWidth="1.15"
            strokeDasharray="5 4"
          />
          <path
            d="M104 96 C92 98, 88 112, 92 126 C96 138, 110 146, 128 146 C148 146, 164 136, 166 122 C168 106, 156 96, 140 98 C128 100, 116 94, 104 96 Z"
            stroke="#082A4E"
            strokeWidth="1"
          />
          <circle cx="129" cy="122" r="4" fill="#1F8286" />
        </svg>
      </div>
    );
  }

  if (variant === 'engagement') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#D9EBEF] via-[#E4EFF4] to-[#DAE7F3]"
      >
        <div className="ddl-orb-4 absolute -right-12 -top-16 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(59,176,181,0.32)_0%,transparent_72%)] blur-[74px]" />
        <div className="ddl-orb-2 absolute -left-16 bottom-4 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(8,42,78,0.18)_0%,transparent_72%)] blur-[78px]" />
        <div className="ddl-grid-light absolute inset-0 opacity-60" />

        {/* Dual Counter-Rotating 5-Axis CNC Milling Rings — Top Right */}
        <div className="pointer-events-none absolute -right-24 -top-24 hidden h-[360px] w-[360px] items-center justify-center md:flex">
          <svg
            viewBox="0 0 360 360"
            fill="none"
            className="ddl-spin-slow absolute inset-0 h-full w-full opacity-[0.19]"
          >
            <circle cx="180" cy="180" r="160" stroke="#082A4E" strokeWidth="1.2" strokeDasharray="4 8" />
            <circle cx="180" cy="180" r="134" stroke="#1F8286" strokeWidth="1.5" />
            {Array.from({ length: 24 }).map((_, i) => {
              const angle = (i * 15 * Math.PI) / 180;
              const x1 = 180 + Math.cos(angle) * 134;
              const y1 = 180 + Math.sin(angle) * 134;
              const inner = i % 3 === 0 ? 116 : 124;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={180 + Math.cos(angle) * inner}
                  y2={180 + Math.sin(angle) * inner}
                  stroke="#082A4E"
                  strokeWidth={i % 3 === 0 ? '1.4' : '0.9'}
                />
              );
            })}
          </svg>
          <svg
            viewBox="0 0 220 220"
            fill="none"
            className="ddl-spin-reverse absolute h-[200px] w-[200px] opacity-[0.2]"
          >
            <circle cx="110" cy="110" r="88" stroke="#1F8286" strokeWidth="1.2" strokeDasharray="10 8" />
            <circle cx="110" cy="110" r="56" stroke="#082A4E" strokeWidth="1.2" />
            <path d="M110 24 V44 M110 176 V196 M24 110 H44 M176 110 H196" stroke="#082A4E" strokeWidth="1.5" />
          </svg>
        </div>

        {/* 3D Printing SLA Layer Slices — Bottom Left */}
        <svg
          viewBox="0 0 320 140"
          fill="none"
          className="ddl-layer-pulse absolute -left-8 bottom-12 w-[260px] opacity-[0.25] lg:w-[330px]"
        >
          {[0, 14, 28, 42, 56, 70, 84].map((offset, idx) => (
            <path
              key={offset}
              d={`M16 ${122 - offset} C82 ${108 - offset}, 164 ${132 - offset}, 296 ${114 - offset}`}
              stroke={idx % 2 === 0 ? '#1F8286' : '#082A4E'}
              strokeWidth={idx === 0 || idx === 6 ? '1.5' : '1'}
              strokeLinecap="round"
            />
          ))}
        </svg>

        {/* Diagonal CNC calibration light sweep */}
        <div className="ddl-canvas-sweep absolute -inset-y-20 w-[34%] bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      </div>
    );
  }

  // variant === 'contact'
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-[#E5EEF5] via-[#E8F2F4] to-[#D8E7EE]"
    >
      <div className="ddl-orb-1 absolute -left-24 top-12 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(59,176,181,0.28)_0%,transparent_72%)] blur-[78px]" />
      <div className="ddl-orb-3 absolute -right-16 bottom-12 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(8,42,78,0.18)_0%,transparent_72%)] blur-[82px]" />

      {/* Expanding Digital Impression / STL Transmission Signal Rings — Behind Coordinates */}
      <div className="pointer-events-none absolute left-[12%] top-[24%] hidden h-[280px] w-[280px] items-center justify-center lg:flex">
        <div className="ddl-radar-pulse absolute h-[180px] w-[180px] rounded-full border border-[#1F8286]/30" />
        <div className="ddl-radar-pulse-delayed absolute h-[180px] w-[180px] rounded-full border border-[#082A4E]/22" />
        <div className="h-[110px] w-[110px] rounded-full border border-dashed border-[#1F8286]/28" />
      </div>

      {/* Delicate Mandibular & Maxillary Occlusal Flow Curve — Upper Right */}
      <svg
        viewBox="0 0 600 180"
        fill="none"
        className="ddl-drift-horizontal absolute -right-12 top-6 w-[420px] max-w-[65vw] opacity-[0.18] lg:w-[540px]"
      >
        <path
          d="M20 96 C120 26, 220 156, 340 82 C440 20, 520 112, 584 64"
          stroke="#1F8286"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M20 118 C126 52, 226 172, 346 102 C446 42, 524 134, 588 88"
          stroke="#082A4E"
          strokeWidth="1.15"
          strokeDasharray="5 6"
        />
        {[122, 228, 340, 452].map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={i % 2 === 0 ? 78 : 112}
            r="4.5"
            fill="rgba(255,255,255,0.6)"
            stroke="#1F8286"
            strokeWidth="1.3"
          />
        ))}
      </svg>

      {/* Minimal Stylized Tooth Crown Silhouette — Bottom Right */}
      <svg
        viewBox="0 0 160 180"
        fill="none"
        className="ddl-float-reverse absolute bottom-8 right-[4%] hidden w-[124px] opacity-[0.14] md:block lg:w-[148px]"
      >
        <path
          d="M48 34 C30 34, 18 52, 22 76 C26 98, 36 112, 42 132 C48 150, 48 166, 58 168 C66 170, 72 150, 80 130 C88 150, 94 170, 102 168 C112 166, 112 150, 118 132 C124 112, 134 98, 138 76 C142 52, 130 34, 112 34 C98 34, 90 42, 80 42 C70 42, 62 34, 48 34 Z"
          stroke="#082A4E"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M48 64 C62 74, 72 70, 80 74 C88 70, 98 74, 112 64"
          stroke="#1F8286"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
