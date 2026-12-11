interface BrandCrestProps {
  className?: string;
}

export function BrandCrest({ className = 'h-16 w-16' }: BrandCrestProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="OutLawZ Automation emblem"
    >
      <defs>
        <linearGradient id="outlawzGold" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0D28C" />
          <stop offset="50%" stopColor="#D4A857" />
          <stop offset="100%" stopColor="#9A712C" />
        </linearGradient>
        <linearGradient id="outlawzCrimson" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7F1D1D" />
          <stop offset="100%" stopColor="#2A0A0D" />
        </linearGradient>
      </defs>

      {/* Outer metallic circuit ring */}
      <circle cx="60" cy="60" r="55" fill="#0E0C0D" stroke="url(#outlawzGold)" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="47" fill="url(#outlawzCrimson)" stroke="url(#outlawzGold)" strokeWidth="1.2" strokeOpacity="0.65" />
      <circle cx="60" cy="60" r="35" fill="#0B0A0B" stroke="url(#outlawzGold)" strokeWidth="1.5" />

      {/* Circuit trace nodes */}
      <path d="M60 5V13M60 107V115M5 60H13M107 60H115" stroke="url(#outlawzGold)" strokeWidth="2" strokeLinecap="round" />
      <path d="M26 26L33 33M87 87L94 94M94 26L87 33M33 87L26 94" stroke="url(#outlawzGold)" strokeWidth="1.2" strokeOpacity="0.7" strokeLinecap="round" />
      <circle cx="60" cy="13" r="2.2" fill="#E5C17B" />
      <circle cx="60" cy="107" r="2.2" fill="#E5C17B" />
      <circle cx="13" cy="60" r="2.2" fill="#E5C17B" />
      <circle cx="107" cy="60" r="2.2" fill="#E5C17B" />

      {/* Stylized OLZ monogram */}
      <text
        x="60"
        y="64"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="url(#outlawzGold)"
        fontFamily="Outfit, sans-serif"
        fontWeight="700"
        fontSize="24"
        letterSpacing="-0.5"
      >
        OLZ
      </text>
    </svg>
  );
}
