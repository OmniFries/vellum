// A small canvas-drawn noise tile. Unlike an SVG filter it survives html-to-image
// export unchanged, so the exported card matches the preview.
const cache = {}

export function grainTile(dark) {
  const key = dark ? 'dark' : 'light'
  if (cache[key]) return cache[key]
  const size = 180
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const [r, g, b] = dark ? [218, 224, 240] : [42, 31, 20]
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r
    img.data[i + 1] = g
    img.data[i + 2] = b
    img.data[i + 3] = Math.random() < 0.5 ? 0 : Math.random() * 120
  }
  ctx.putImageData(img, 0, 0)
  return (cache[key] = `url(${c.toDataURL('image/png')})`)
}
