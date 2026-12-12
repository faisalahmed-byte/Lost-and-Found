function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const DEMO_IMAGES = {
  airpodsLost: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <defs>
        <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#EEF2FF"/>
          <stop offset="100%" stop-color="#E0E7FF"/>
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#bg1)"/>
      <circle cx="200" cy="150" r="95" fill="#C7D2FE" opacity="0.45"/>
      <rect x="135" y="92" width="130" height="116" rx="28" fill="#5C4033" stroke="#3E2723" stroke-width="4"/>
      <rect x="145" y="102" width="110" height="96" rx="22" fill="#7B5443"/>
      <line x1="145" y1="138" x2="255" y2="138" stroke="#3E2723" stroke-width="3"/>
      <circle cx="200" cy="166" r="5" fill="#34D399"/>
      <circle cx="268" cy="112" r="14" fill="none" stroke="#94A3B8" stroke-width="5"/>
    </svg>
  `),
  airpodsFound: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <defs>
        <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#EFF6FF"/>
          <stop offset="100%" stop-color="#DBEAFE"/>
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#bg2)"/>
      <rect x="128" y="88" width="144" height="124" rx="30" fill="#6D4C3D" stroke="#4A3228" stroke-width="4"/>
      <rect x="138" y="98" width="124" height="104" rx="24" fill="#875F4D"/>
      <line x1="138" y1="136" x2="262" y2="136" stroke="#4A3228" stroke-width="3"/>
      <circle cx="200" cy="166" r="4.5" fill="#10B981"/>
      <path d="M272 108 L292 94" stroke="#64748B" stroke-width="5" stroke-linecap="round"/>
    </svg>
  `),
  walletLost: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#F1F5F9"/>
      <rect x="105" y="95" width="190" height="115" rx="14" fill="#1E293B"/>
      <rect x="115" y="105" width="170" height="95" rx="10" fill="#334155" stroke="#475569" stroke-width="2" stroke-dasharray="6 4"/>
      <rect x="235" y="135" width="60" height="34" rx="6" fill="#0F172A"/>
      <circle cx="255" cy="152" r="6" fill="#94A3B8"/>
    </svg>
  `),
  walletFound: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#EEF2FF"/>
      <rect x="108" y="92" width="184" height="118" rx="14" fill="#0F172A"/>
      <rect x="118" y="102" width="164" height="98" rx="10" fill="#1E293B" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4"/>
      <rect x="130" y="76" width="54" height="24" rx="4" fill="#3B82F6"/>
      <rect x="195" y="80" width="54" height="20" rx="4" fill="#10B981"/>
    </svg>
  `),
  backpackLost: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#F0F9FF"/>
      <path d="M165 78 C165 55, 235 55, 235 78" fill="none" stroke="#1E3A8A" stroke-width="10" stroke-linecap="round"/>
      <rect x="130" y="78" width="140" height="162" rx="34" fill="#1E40AF"/>
      <rect x="148" y="142" width="104" height="72" rx="16" fill="#1D4ED8" stroke="#60A5FA" stroke-width="2"/>
      <line x1="162" y1="162" x2="238" y2="162" stroke="#BFDBFE" stroke-width="4" stroke-linecap="round"/>
    </svg>
  `),
  backpackFound: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#EEF2FF"/>
      <path d="M168 76 C168 54, 232 54, 232 76" fill="none" stroke="#1E3A8A" stroke-width="9" stroke-linecap="round"/>
      <rect x="132" y="76" width="136" height="164" rx="32" fill="#1E3A8A"/>
      <rect x="150" y="144" width="100" height="70" rx="14" fill="#2563EB"/>
      <circle cx="250" cy="196" r="11" fill="#F59E0B"/>
    </svg>
  `),
  keysLost: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#F8FAFC"/>
      <circle cx="170" cy="125" r="34" fill="none" stroke="#64748B" stroke-width="10"/>
      <rect x="195" y="120" width="95" height="14" rx="5" fill="#94A3B8"/>
      <rect x="255" y="134" width="12" height="16" rx="2" fill="#94A3B8"/>
      <rect x="275" y="134" width="12" height="22" rx="2" fill="#94A3B8"/>
      <rect x="125" y="160" width="54" height="54" rx="14" fill="#4F46E5"/>
      <circle cx="152" cy="187" r="9" fill="#EEF2FF"/>
    </svg>
  `),
  bottleFound: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#ECFEFF"/>
      <rect x="174" y="54" width="52" height="22" rx="6" fill="#0F172A"/>
      <rect x="164" y="76" width="72" height="168" rx="20" fill="#0EA5E9"/>
      <rect x="164" y="112" width="72" height="24" fill="#38BDF8" opacity="0.6"/>
      <circle cx="200" cy="175" r="14" fill="#FFFFFF" opacity="0.85"/>
    </svg>
  `),
  glassesLost: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#FAF5FF"/>
      <rect x="92" y="118" width="88" height="62" rx="16" fill="#1E293B" stroke="#0F172A" stroke-width="6"/>
      <rect x="220" y="118" width="88" height="62" rx="16" fill="#1E293B" stroke="#0F172A" stroke-width="6"/>
      <path d="M180 142 Q200 132 220 142" fill="none" stroke="#0F172A" stroke-width="7"/>
    </svg>
  `),
  idCardFound: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <rect width="400" height="300" fill="#EEF2FF"/>
      <rect x="95" y="82" width="210" height="136" rx="14" fill="#FFFFFF" stroke="#C7D2FE" stroke-width="3"/>
      <rect x="95" y="82" width="210" height="34" rx="14" fill="#4F46E5"/>
      <rect x="115" y="132" width="52" height="64" rx="8" fill="#E2E8F0"/>
      <circle cx="141" cy="154" r="12" fill="#94A3B8"/>
      <rect x="182" y="136" width="100" height="12" rx="4" fill="#CBD5E1"/>
      <rect x="182" y="160" width="76" height="10" rx="4" fill="#E2E8F0"/>
      <rect x="182" y="180" width="60" height="10" rx="4" fill="#E2E8F0"/>
    </svg>
  `),
};
