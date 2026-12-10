import React from 'react';

export const BhuNexaLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 128 128"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="128" height="128" rx="24" fill="#071C35" />
        <rect x="20" y="18" width="88" height="5" rx="2.5" fill="#F59E0B" />
        <rect x="20" y="105" width="88" height="5" rx="2.5" fill="#059669" />
        <path
          d="M28 53L64 35L100 53L64 71L28 53Z"
          stroke="#E2E8F0"
          strokeWidth="4.5"
          strokeLinejoin="round"
          fill="#123B65"
        />
        <path
          d="M28 71L64 89L100 71"
          stroke="#059669"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="64" cy="53" r="7" fill="#FFFFFF" stroke="#071C35" strokeWidth="2.5" />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight text-[#071C35] dark:text-white">
        BHU-NEXA
      </span>
    </span>
  );
};
