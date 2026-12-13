import type { SVGProps } from 'react'

const paths: Record<string, React.ReactNode> = {
  play: <path d="M7 4v16l13-8z" fill="currentColor"/>,
  pause: <path d="M8 5v14m8-14v14" strokeWidth="4"/>,
  prev: <><path d="M6 4v16"/><path d="m19 5-11 7 11 7z" fill="currentColor"/></>,
  next: <><path d="M18 4v16"/><path d="m5 5 11 7-11 7z" fill="currentColor"/></>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5"/></>,
  folder: <path d="M3 6h7l2 3h9v10H3zM3 9h9"/>,
  download: <path d="M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4"/>,
  external: <path d="M13 4h7v7m0-7-9 9m7 1v6H4V6h6"/>,
  lock: <><rect x="5" y="10" width="14" height="10"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/></>,
  disc: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="m6 11 2-4m9 10 2-4"/></>,
  file: <><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12l-2 2 2 2m6-4 2 2-2 2"/></>,
  github: <path fill="currentColor" stroke="none" d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.12.68-3.78-1.33-3.78-1.33-.5-1.3-1.24-1.64-1.24-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.64 1.22 3.28.94.1-.73.39-1.22.71-1.5-2.49-.29-5.1-1.25-5.1-5.55 0-1.23.43-2.23 1.16-3.02-.12-.28-.5-1.43.1-2.98 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.07-1.15 3.07-1.15.62 1.55.23 2.7.11 2.98.72.79 1.16 1.8 1.16 3.02 0 4.31-2.62 5.26-5.12 5.53.4.36.76 1.03.76 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8z"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  back: <path d="m12 5-7 7 7 7m-7-7h15"/>,
  replay: <path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>,
  help: <><path d="M9 8a3 3 0 1 1 4 3c-1 .5-1 1-1 3"/><path d="M12 17v2"/></>,
}
export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="miter" aria-hidden="true" {...props}>{paths[name]}</svg>
}

export function DiscArt({ playback = false }: { playback?: boolean }) {
  return <svg className="disc-art" viewBox="0 0 590 420" preserveAspectRatio={playback ? 'xMaxYMid meet' : 'xMidYMid slice'} aria-hidden="true">
    <defs>
      <pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#90b9ff" strokeOpacity=".24"/></pattern>
      <pattern id="scan" width="3" height="4" patternUnits="userSpaceOnUse"><path d="M0 0h3" stroke="#06164a" strokeOpacity=".37"/></pattern>
      <linearGradient id="platter" x1="0%" y1="100%" x2="95%" y2="0%"><stop stopColor="#0d2074"/><stop offset=".19" stopColor="#346ee4"/><stop offset=".31" stopColor="#c5e1fc"/><stop offset=".40" stopColor="#396bd4"/><stop offset=".53" stopColor="#142a8b"/><stop offset=".72" stopColor="#7eaafe"/><stop offset=".82" stopColor="#e0edff"/><stop offset="1" stopColor="#4a78e2"/></linearGradient>
      <linearGradient id="shine"><stop stopColor="#cde3ff" stopOpacity=".05"/><stop offset=".48" stopColor="#f2fcff" stopOpacity=".9"/><stop offset="1" stopColor="#a8dfff" stopOpacity=".05"/></linearGradient>
      <radialGradient id="aura"><stop stopColor="#3779ff"/><stop offset="1" stopColor="#3779ff" stopOpacity="0"/></radialGradient>
      <mask id="hole"><rect width="590" height="420" fill="white"/><circle cx="362" cy="234" r="29" fill="black"/></mask>
    </defs>
    <rect width="590" height="420" fill="url(#grid)"/>
    <ellipse cx="388" cy="244" rx="305" ry="211" fill="url(#aura)" opacity=".55"/>
    <g fill="none" stroke="#86b9ff" strokeWidth=".8" opacity=".8">
      <path d="M-25 371 622 159M-68 347 617 142M5 410 657 232M-20 312 655 213M44 106H545V349H44Z" opacity=".48"/>
      <ellipse cx="365" cy="247" rx="275" ry="103" transform="rotate(-19 365 247)"/>
      <ellipse cx="367" cy="247" rx="288" ry="114" transform="rotate(-19 367 247)" strokeDasharray="2 7"/>
    </g>
    <g transform="translate(-8 27) translate(362 234) rotate(-22) scale(1.05 .72) translate(-362 -234)">
      <g mask="url(#hole)">
        <circle cx="362" cy="241" r="170" fill="#060d41" stroke="#2d51a5" strokeWidth="4"/>
        <circle cx="362" cy="234" r="170" fill="url(#platter)" stroke="#d3eaff" strokeWidth="2"/>
        <path d="m362 234 164-62 4 50zM362 234 208 307l-12-47zM362 234 283 82l67-18zM362 234l85 146-77 22z" fill="url(#shine)"/>
        <path d="M362 234 461 95l38 26zM362 234 242 352l-31-47z" fill="#a5d6ff" opacity=".55"/>
        {Array.from({ length: 33 }, (_, i) => <circle key={i} cx="362" cy="234" r={45 + i * 3.6} fill="none" stroke={i % 5 === 0 ? '#deeeff' : '#102d88'} strokeWidth={i % 5 === 0 ? .9 : .65} opacity={i % 5 === 0 ? .73 : .48}/>)}
        <circle cx="362" cy="234" r="51" fill="#5378c5" fillOpacity=".76" stroke="#e1efff" strokeWidth="2"/>
        <circle cx="362" cy="234" r="40" fill="none" stroke="#bce3ff" strokeWidth="3" opacity=".86"/>
        <circle cx="362" cy="234" r="31" fill="none" stroke="#111a61" strokeWidth="4"/>
      </g>
    </g>
    <path d="M27 342c98 25 392-32 548-145" fill="none" stroke="#d4eefe" strokeWidth="1.1" opacity=".7"/>
    <path d="M22 342h12m-6-6v12m503-195h14m-7-7v14M100 306h10m-5-5v10" stroke="#daefff"/>
    <rect width="590" height="420" fill="url(#scan)" opacity=".55"/>
    <g fill="#bed6ff" fontSize="8" fontFamily="monospace" letterSpacing="2">
      <text x="26" y="27">RPL / OPTICAL MEDIA</text><text x="564" y="27" textAnchor="end">01:00:00</text>
      <text x="27" y="390">FIG 01 — REPLAY DISC</text><text x="564" y="390" textAnchor="end">◫ 33 SHL</text>
    </g>
  </svg>
}

export function TinySignal({ className }: { className?: string }) {
  return <span aria-hidden="true" className={'tiny-signal ' + (className ?? '')}>{[4, 9, 6, 12, 16, 10, 6, 13, 8, 4].map((h, i) => <i key={i} style={{ height: h }}/>)}</span>
}
