// One authored set: 16px grid, 1.5px stroke, round caps. No glyph or emoji stand-ins.
const paths = {
  spine: 'M4 2.5h8v11H4zM6.5 2.5v11M9 5.5h1.5',
  plus: 'M8 3.5v9M3.5 8h9',
  branch: 'M5 2.5v7.5M5 10a2 2 0 1 0 0 .01M11 4.5a2 2 0 1 0 0 .01M11 6.5c0 2.2-2.2 3-6 3.5',
  compare: 'M2.5 3.5h4.5v9H2.5zM9 3.5h4.5v9H9zM4 6.5h1.5M4 9h1.5M10.5 6.5H12M10.5 9H12',
  pencil: 'M10.5 3l2.5 2.5L6 12.5l-3 .5.5-3z',
  trash: 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5',
  close: 'M4 4l8 8M12 4l-8 8',
  check: 'M3.5 8.5l3 3 6-7',
  chevL: 'M10 3.5L5.5 8l4.5 4.5',
  chevR: 'M6 3.5L10.5 8 6 12.5',
  focus: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
  typewriter: 'M2.5 8h3M10.5 8h3M8 3.5v9M5.5 5.5h5',
  rhythm: 'M2 8h2l1.5-4 2.5 8 2-6 1.5 2H14',
  journey: 'M3 13c0-3 3-2 3-5s-3-2-3-5M9 3.5c3 0 3 3.5 0 4.5s-1 4.5 4 4.5',
  download: 'M8 2.5v7.5M5 7.5L8 10.5l3-3M3 13.5h10',
  palette: 'M8 2.5a5.5 5.5 0 1 0 0 11c1 0 1.5-.8 1.2-1.6-.4-1 .3-1.9 1.3-1.9H12a1.5 1.5 0 0 0 1.5-1.5C13.5 4.8 11 2.5 8 2.5zM5 8h.01M6.5 5.2h.01M9.5 5.2h.01',
  play: 'M5 3.5v9l7-4.5z',
  pause: 'M5.5 3.5v9M10.5 3.5v9',
  reset: 'M3 8a5 5 0 1 0 1.8-3.8M3 2.5v2.8h2.8',
  gear: 'M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4',
  bold: 'M5 3h3.2a2.3 2.3 0 0 1 0 4.6H5zM5 7.6h3.8a2.2 2.2 0 0 1 0 4.4H5zM5 3v9',
  italic: 'M7 3h4M5 13h4M9.5 3L6.5 13',
  heading: 'M3.5 3v10M12.5 3v10M3.5 8h9',
  quote: 'M3 11V8.5c0-2.2 1-3.6 3-4M8.5 11V8.5c0-2.2 1-3.6 3-4M3 11h3V8H3zM8.5 11h3V8h-3z',
  scene: 'M2.5 8h2.5M11 8h2.5M8 5.5L9.5 8 8 10.5 6.5 8z',
  note: 'M3 3h10v7.5H8L5 13v-2.5H3zM5.5 6h5M5.5 8h3',
  card: 'M2.5 3.5h11v9h-11zM5 6.5h3M5 8.5h6M5 10.5h2.5',
  unlink: 'M4 4l8 8',
  snapshot: 'M2.5 5h2l1-1.5h3L9.5 5h4v7.5h-11zM8 9.5a1.8 1.8 0 1 0 0 .01',
  restore: 'M3 8a5 5 0 1 1 1.6 3.7M3 12V8.2h3.8',
  merge: 'M4 2.5v3.5c0 2 2 2.5 4 3.5s4 1.5 4 3.5v0M12 2.5v3M4 13.5v-3',
  doc: 'M4 2.5h5.5L12 5v8.5H4zM9.5 2.5V5H12M6 8h4M6 10.5h4',
}

export function Icon({ name, size = 16, label, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      {...rest}
    >
      <path d={paths[name]} />
    </svg>
  )
}
