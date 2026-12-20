/**
 * Wraps the entire application inside an authentic, airy Indian heritage
 * picture-frame — inspired by Rajputana cusped arch margins, antique brass
 * corner lotus medallions, and subtle Maharashtra Warli geometric runners.
 */

function CornerMedallion({ positionClass }) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none w-14 h-14 sm:w-20 sm:h-20 text-[#C89B3C] ${positionClass}`}
      aria-hidden="true"
    >
      {/* Outer double frame corner */}
      <path d="M2 86V14C2 7.4 7.4 2 14 2H86" stroke="currentColor" strokeWidth="2.2" />
      <path d="M9 80V18C9 13 13 9 18 9H80" stroke="#B44C2B" strokeWidth="1.2" strokeOpacity="0.85" />
      {/* Scalloped floral lotus corner fan */}
      <path
        d="M15 44C15 27.5 27.5 15 44 15C34 23 23 34 15 44Z"
        fill="#D4A24C"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path d="M16 16L38 38" stroke="currentColor" strokeWidth="1" strokeOpacity="0.7" />
      <circle cx="20" cy="20" r="4.5" fill="#B44C2B" stroke="#F4DFAD" strokeWidth="1.2" />
      {/* Delicate paisley beads */}
      <circle cx="34" cy="14" r="1.8" fill="currentColor" />
      <circle cx="14" cy="34" r="1.8" fill="currentColor" />
      <circle cx="48" cy="12" r="1.4" fill="#B44C2B" />
      <circle cx="12" cy="48" r="1.4" fill="#B44C2B" />
      <path
        d="M28 28C34 22 44 21 50 24C44 29 36 33 28 28Z"
        fill="#1B6B5A"
        fillOpacity="0.24"
        stroke="#1B6B5A"
        strokeWidth="0.9"
      />
      <path
        d="M28 28C22 34 21 44 24 50C29 44 33 36 28 28Z"
        fill="#1B6B5A"
        fillOpacity="0.24"
        stroke="#1B6B5A"
        strokeWidth="0.9"
      />
    </svg>
  );
}

export default function CultureFrame({ children }) {
  return (
    <div className="relative min-h-screen bg-[#2E1E15] sm:p-2.5 lg:p-3.5">
      {/* Subtle Warli terracotta top-edge runner */}
      <div className="relative min-h-[calc(100vh-1.75rem)] bg-[#F7F1E5] sm:rounded-[18px] overflow-x-clip border-2 border-[#C89B3C]/75 shadow-[0_0_0_1px_rgba(180,76,43,0.45),0_25px_70px_-15px_rgba(0,0,0,0.65)]">
        {/* Inner fine brass museum mat border */}
        <div className="pointer-events-none hidden sm:block absolute inset-2 rounded-[12px] border border-[#C89B3C]/40 z-30" />

        {/* Subtle vertical Warli runner bands on wide monitors to fill outer frame artistically */}
        <div
          className="pointer-events-none hidden 2xl:block fixed top-0 bottom-0 left-0 w-2.5 opacity-75 z-40"
          style={{
            backgroundColor: '#3B2317',
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='36' viewBox='0 0 10 36' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M5 2L9 10L1 10Z M5 14L9 22L1 22Z M5 26L1 18L9 18Z' fill='none' stroke='%23F4E7CE' stroke-width='0.8'/%3E%3Ccircle cx='5' cy='31' r='1.5' fill='%23D4A24C'/%3E%3C/svg%3E")`,
          }}
        />
        <div
          className="pointer-events-none hidden 2xl:block fixed top-0 bottom-0 right-0 w-2.5 opacity-75 z-40"
          style={{
            backgroundColor: '#3B2317',
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='36' viewBox='0 0 10 36' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M5 2L9 10L1 10Z M5 14L9 22L1 22Z M5 26L1 18L9 18Z' fill='none' stroke='%23F4E7CE' stroke-width='0.8'/%3E%3Ccircle cx='5' cy='31' r='1.5' fill='%23D4A24C'/%3E%3C/svg%3E")`,
          }}
        />

        {/* 4 Ornate Rajput/Lotus Corner Medallions anchoring every corner */}
        <CornerMedallion positionClass="hidden sm:block absolute top-1 left-1 z-50" />
        <CornerMedallion positionClass="hidden sm:block absolute top-1 right-1 z-50 -scale-x-100" />
        <CornerMedallion positionClass="hidden sm:block absolute bottom-1 left-1 z-50 -scale-y-100" />
        <CornerMedallion positionClass="hidden sm:block absolute bottom-1 right-1 z-50 -scale-x-100 -scale-y-100" />

        {/* Subtle parchment backdrop inside frame */}
        <div className="relative z-10 min-h-screen flex flex-col heritage-canvas-bg">
          {children}
        </div>
      </div>
    </div>
  );
}
