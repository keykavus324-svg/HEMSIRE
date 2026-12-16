import React from 'react';

/**
 * T.C. Fırat Üniversitesi Sağlık Bilimleri Fakültesi vektörel SVG rozeti.
 * Bordo (#8B1D24) kalkan, lacivert (#162A45) zemin, tıbbi turkuaz (#0D9488) vurgular.
 */
export default function Logo({ size = 52, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Fırat Üniversitesi Sağlık Bilimleri Fakültesi Amblemi"
    >
      {/* Kalkan gövdesi */}
      <path
        d="M48 4 L88 16 V48 C88 72 70 87 48 94 C26 87 8 72 8 48 V16 Z"
        fill="#162A45"
        stroke="#8B1D24"
        strokeWidth="4"
      />
      {/* Bordo iç kalkan */}
      <path
        d="M48 12 L80 21 V47 C80 66 66 78 48 84 C30 78 16 66 16 47 V21 Z"
        fill="#8B1D24"
      />
      {/* Defne dalı sol */}
      <path
        d="M24 66 C22 56 24 46 30 38"
        stroke="#0D9488"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      {[40, 47, 54, 61].map((y, i) => (
        <ellipse key={`l${i}`} cx={22 - i * 0.8} cy={y} rx="4.2" ry="2.2" fill="#0D9488" transform={`rotate(${-25 - i * 6} 24 ${y})`} />
      ))}
      {/* Defne dalı sağ */}
      <path
        d="M72 66 C74 56 72 46 66 38"
        stroke="#0D9488"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      {[40, 47, 54, 61].map((y, i) => (
        <ellipse key={`r${i}`} cx={74 + i * 0.8} cy={y} rx="4.2" ry="2.2" fill="#0D9488" transform={`rotate(${25 + i * 6} 72 ${y})`} />
      ))}
      {/* Tıbbi haç */}
      <rect x="42" y="30" width="12" height="34" rx="3" fill="#F8FAFC" />
      <rect x="32" y="40" width="32" height="12" rx="3" fill="#F8FAFC" />
      {/* Kalp çizgisi (hasta bakım nabzı) */}
      <path
        d="M30 72 H40 L44 66 L50 78 L55 70 L59 72 H66"
        stroke="#F8FAFC"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Yıldız (üniversite) */}
      <path
        d="M48 18 L50.2 22.8 L55.4 23.4 L51.6 26.9 L52.7 32 L48 29.3 L43.3 32 L44.4 26.9 L40.6 23.4 L45.8 22.8 Z"
        fill="#F8FAFC"
      />
    </svg>
  );
}
