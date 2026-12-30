const paintings = [
  { src: '/hills.webp', position: 'center' },
  { src: '/rail.webp', position: '50% 31%' },
  { src: '/coast.webp', position: '50% 16%' },
  { src: '/valley.webp', position: '50% 14%' },
]

export function paintingForMonth(offset: number) {
  return paintings[((offset % paintings.length) + paintings.length) % paintings.length]
}
