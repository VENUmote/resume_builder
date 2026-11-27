import { useId } from "react";

export default function NarsawaLogo({ compact = false, monochrome = false }: { compact?: boolean; monochrome?: boolean }) {
  const gradientId = `narsawa-gradient-${useId().replace(/:/g, "")}`;
  const stroke = monochrome ? "#E2E8F0" : `url(#${gradientId})`;

  return (
    <span className="narsawa-logo" aria-label="NARSAWA AI Resume Builder">
      <svg className="narsawa-logo-mark" viewBox="0 0 96 76" role="img" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="8" y1="68" x2="88" y2="10" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3B82F6" />
            <stop offset=".48" stopColor="#22D3EE" />
            <stop offset="1" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <path d="M20 58V18l56 40V18" fill="none" stroke={stroke} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="narsawa-logo-path" />
        <path d="M30 58V29l37 27V18" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="narsawa-logo-trail" />
        <path d="m35 33 27 19" fill="none" stroke={monochrome ? "#E2E8F0" : "#E0F2FE"} strokeWidth="2" strokeLinecap="round" opacity=".9" />
        <circle cx="78" cy="15" r="3" fill={monochrome ? "#E2E8F0" : "#67E8F9"} className="narsawa-logo-star" />
      </svg>
      {!compact && <span className="narsawa-logo-wordmark">NARSAWA <span>AI RESUME BUILDER</span></span>}
    </span>
  );
}
