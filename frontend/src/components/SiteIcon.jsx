const drawings = {
  bus: <>
    <path d="M8 6h8a4 4 0 0 1 4 4v9H4v-9a4 4 0 0 1 4-4Z"/>
    <path d="M4 13h16M4 17h16M7 19v2m10-2v2M7 10h.01M17 10h.01"/>
    <path d="M8 3h8"/>
  </>,
  "arrow-right": <path d="M5 12h14m-6-6 6 6-6 6"/>,
  "arrow-up-right": <path d="M7 17 17 7M8 7h9v9"/>,
  "map-pin": <>
    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/>
    <circle cx="12" cy="10" r="2.5"/>
  </>,
  calendar: <>
    <rect x="3" y="5" width="18" height="16" rx="2"/>
    <path d="M7 3v4m10-4v4M3 10h18"/>
  </>,
  users: <>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
  </>,
  armchair: <>
    <path d="M5 10V7a3 3 0 0 1 6 0v3m2 0V7a3 3 0 0 1 6 0v3"/>
    <path d="M4 10a2 2 0 0 0-2 2v4a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-4a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-2-2ZM6 19v2m12-2v2"/>
  </>,
  wifi: <>
    <path d="M2 8.8a15 15 0 0 1 20 0M5 12.3a10.5 10.5 0 0 1 14 0M8.5 15.7a5.3 5.3 0 0 1 7 0"/>
    <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>
  </>,
  plug: <>
    <path d="M8 3v6m8-6v6M7 9h10v4a5 5 0 0 1-10 0V9Zm5 9v4"/>
  </>,
  headphones: <>
    <path d="M3 14v-3a9 9 0 0 1 18 0v3M3 14h4v7H5a2 2 0 0 1-2-2v-5Zm14 0h4v5a2 2 0 0 1-2 2h-2v-7Z"/>
  </>,
  ticket: <>
    <path d="M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V7Z"/>
    <path d="M13 7v2m0 4v2m0 2v2"/>
  </>,
  search: <>
    <circle cx="10.8" cy="10.8" r="7"/>
    <path d="m16 16 5 5"/>
  </>,
  "shield-check": <>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
    <path d="m9 12 2 2 4-4"/>
  </>,
  "credit-card": <>
    <rect x="2" y="5" width="20" height="14" rx="2"/>
    <path d="M2 10h20M6 15h4"/>
  </>,
  route: <>
    <circle cx="6" cy="18" r="2"/>
    <circle cx="18" cy="6" r="2"/>
    <path d="M8 18h7a4 4 0 0 0 0-8h-6a4 4 0 0 1 0-8h7"/>
  </>,
  clock: <>
    <circle cx="12" cy="12" r="9"/>
    <path d="M12 7v5l3 2"/>
  </>,
  "arrow-left-right": <>
    <path d="M8 3 4 7l4 4M4 7h16m-4 14 4-4-4-4m4 4H4"/>
  </>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
  x: <path d="M5 5 19 19M19 5 5 19"/>,
  user: <>
    <circle cx="12" cy="8" r="4"/>
    <path d="M4 21a8 8 0 0 1 16 0"/>
  </>,
  settings: <>
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l-2 2a1.7 1.7 0 0 0-1.9-.3l-1.1.5-.4 1.9h-2.8l-.4-1.9-1.1-.5a1.7 1.7 0 0 0-1.9.3l-2-2a1.7 1.7 0 0 0 .3-1.9l-.5-1.1L3 13.5v-2.8l1.9-.4.5-1.1a1.7 1.7 0 0 0-.3-1.9l2-2a1.7 1.7 0 0 0 1.9.3l1.1-.5.4-1.9h2.8l.4 1.9 1.1.5a1.7 1.7 0 0 0 1.9-.3l2 2a1.7 1.7 0 0 0-.3 1.9l.5 1.1 1.9.4v2.8l-1.9.4-.5 1.1Z" transform="translate(0.5 0)"/>
  </>,
  "layout-dashboard": <>
    <rect x="3" y="3" width="7" height="7" rx="1"/>
    <rect x="14" y="3" width="7" height="7" rx="1"/>
    <rect x="3" y="14" width="7" height="7" rx="1"/>
    <rect x="14" y="14" width="7" height="7" rx="1"/>
  </>,
  "log-out": <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9"/>,
  "alert-circle": <>
    <circle cx="12" cy="12" r="9"/>
    <path d="M12 7v6m0 4h.01"/>
  </>,
  "check-circle": <>
    <circle cx="12" cy="12" r="9"/>
    <path d="m8 12 3 3 5-6"/>
  </>,
  "chevron-right": <path d="m9 5 7 7-7 7"/>,
  navigation: <path d="m3 11 19-9-9 19-2-8-8-2Z"/>,
  luggage: <>
    <rect x="5" y="7" width="14" height="14" rx="2"/>
    <path d="M9 7V5a3 3 0 0 1 6 0v2m-6 4v6m6-6v6M8 21v1m8-1v1"/>
  </>,
  "chevron-down": <path d="m6 9 6 6 6-6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
};

export default function SiteIcon({
  name,
  size = 20,
  className = "",
  strokeWidth = 1.8,
  ...props
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {drawings[name] || drawings["check-circle"]}
    </svg>
  );
}
