const paths = {
  external: 'M5 19 19 5M6 5h13v13',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  down: 'M12 3v17m-7-7 7 7 7-7',
  automation: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  websites: 'M3 4h18v16H3zM3 9h18M6 6.5h.2m2.8 0h.2',
  email: 'M2 5h20v14H2zM2 6l10 7L22 6',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  play: 'M6 4v16l13-8Z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  muted: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
}

export default function HomeIcon({ name }) {
  return (
    <svg className="home-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
