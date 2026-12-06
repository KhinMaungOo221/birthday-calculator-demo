import type { Fill, Shape } from '../../lib/people'

const PATHS: Record<Exclude<Shape, 'circle'>, string> = {
  square: 'M-6 -6 H6 V6 H-6 Z',
  diamond: 'M0 -8 L8 0 L0 8 L-8 0 Z',
  star: 'M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6 Z'
}

export function NodeShape({ shape, className }: { shape: Shape; className?: string }) {
  if (shape === 'circle') return <circle r={6.5} className={className} />
  return <path d={PATHS[shape]} className={className} />
}

/** Tiny inline glyph for legends. */
export function ShapeGlyph({ shape, fill }: { shape: Shape; fill: Fill }) {
  return (
    <svg width="16" height="16" viewBox="-11 -11 22 22" aria-hidden className={`glyph fill-${fill}`}>
      <NodeShape shape={shape} className="node__shape" />
      <circle r={2.5} className="node__core" />
    </svg>
  )
}
