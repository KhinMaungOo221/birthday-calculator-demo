import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { scaleLinear, scaleTime } from 'd3-scale'
import { Cake } from 'lucide-react'
import { formatYMD } from '@shared/date'
import { useElementSize } from '../../hooks/useElementSize'
import { fillForDecade, shapeForDecade, type PersonView } from '../../lib/people'
import { GraphTooltip } from './GraphTooltip'
import { NodeShape, ShapeGlyph } from './NodeShape'

interface Props {
  people: PersonView[]
  externalActiveId: string | null
  onSelect(id: string): void
}

const MARGIN = { top: 30, right: 32, bottom: 62, left: 62 }
const MILESTONES = [18, 21, 30, 40, 50, 65, 80, 100]
const YEAR_MS = 365.25 * 86_400_000
const spring = { type: 'spring', stiffness: 170, damping: 20, mass: 0.9 } as const

const tickLabel = (d: Date) => formatYMD({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() })

export function AgeGraph({ people, externalActiveId, onSelect }: Props) {
  const reduce = useReducedMotion()
  const [wrapRef, { width, height }] = useElementSize<HTMLDivElement>()
  const [hoverId, setHoverId] = useState<string | null>(null)
  const nodeRefs = useRef(new Map<string, SVGGElement>())

  const sorted = useMemo(
    () => [...people].sort((a, b) => a.birthDate.getTime() - b.birthDate.getTime() || a.name.localeCompare(b.name)),
    [people]
  )

  const geo = useMemo(() => {
    if (!width || !height || sorted.length === 0) return null
    const times = sorted.map((p) => p.birthDate.getTime())
    const min = Math.min(...times)
    const max = Math.max(...times)
    const pad = Math.max((max - min) * 0.07, YEAR_MS)
    const x = scaleTime()
      .domain([new Date(min - pad), new Date(max + pad)])
      .range([MARGIN.left, width - MARGIN.right])
    const maxAge = Math.max(...sorted.map((p) => p.exactAge))
    const yMax = Math.max(20, Math.ceil((maxAge + 4) / 10) * 10)
    const y = scaleLinear().domain([0, yMax]).range([height - MARGIN.bottom, MARGIN.top])
    const innerW = width - MARGIN.left - MARGIN.right
    const barW = Math.max(4, Math.min(12, (innerW / sorted.length) * 0.3))
    const nodes = sorted.map((p) => ({ p, cx: x(p.birthDate), cy: y(p.exactAge) }))
    return {
      x,
      y,
      yMax,
      barW,
      baseline: y(0),
      nodes,
      xTicks: x.ticks(Math.max(2, Math.floor(innerW / 150))),
      yTicks: y.ticks(Math.min(6, yMax / 5)),
      milestones: MILESTONES.filter((m) => m <= yMax)
    }
  }, [sorted, width, height])

  const activeId = hoverId ?? externalActiveId
  const active = geo?.nodes.find((n) => n.p.id === activeId)

  const decades = useMemo(() => [...new Set(people.map((p) => p.decade))].sort((a, b) => a - b), [people])

  const focusNeighbor = (e: KeyboardEvent, index: number) => {
    const keys: Record<string, number> = { ArrowRight: index + 1, ArrowUp: index + 1, ArrowLeft: index - 1, ArrowDown: index - 1, Home: 0, End: sorted.length - 1 }
    if (!(e.key in keys)) return
    e.preventDefault()
    const target = sorted[Math.max(0, Math.min(sorted.length - 1, keys[e.key]))]
    nodeRefs.current.get(target.id)?.focus()
  }

  const constellation = geo?.nodes.map((n, i) => `${i ? 'L' : 'M'}${n.cx.toFixed(1)} ${n.cy.toFixed(1)}`).join(' ')

  return (
    <section className="graph card card--graph" aria-labelledby="graph-heading">
      <header className="graph__header">
        <div>
          <h2 id="graph-heading" className="section-title">
            Age constellation
          </h2>
          <p className="graph__sub">Each mark is a birthday. Its height is today's age.</p>
        </div>
        {decades.length > 0 && (
          <ul className="legend" aria-label="Decades">
            {decades.map((d) => (
              <li key={d}>
                <ShapeGlyph shape={shapeForDecade(d)} fill={fillForDecade(d)} />
                <span className="mono">{d * 10}s</span>
              </li>
            ))}
          </ul>
        )}
      </header>

      <div className="graph__stage" ref={wrapRef}>
        {people.length === 0 && (
          <div className="graph__empty">
            <Cake size={36} aria-hidden strokeWidth={1.5} />
            <p>Add your first birthday</p>
          </div>
        )}

        {geo && (
          <svg
            className="graph__svg"
            width={width}
            height={height}
            role="group"
            aria-label={`Age graph of ${people.length} birthdays. Use arrow keys to move between birthdays.`}
          >
            <defs>
              <linearGradient id="bar-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" className="bar-stop" stopOpacity="1" />
                <stop offset="100%" className="bar-stop" stopOpacity="0.15" />
              </linearGradient>
            </defs>

            {/* Gridlines + Y axis */}
            <g className="axis axis--y">
              {geo.yTicks.map((t) => (
                <g key={t} transform={`translate(0 ${geo.y(t)})`}>
                  <line x1={MARGIN.left} x2={width - MARGIN.right} className="gridline" />
                  <text x={MARGIN.left - 12} dy="0.32em" textAnchor="end" className="tick mono">
                    {t}
                  </text>
                </g>
              ))}
              <text
                className="axis-label"
                transform={`translate(18 ${(MARGIN.top + geo.baseline) / 2}) rotate(-90)`}
                textAnchor="middle"
              >
                Age (years)
              </text>
            </g>

            {/* Milestones */}
            <g className="milestones">
              {geo.milestones.map((m) => (
                <g key={m} transform={`translate(0 ${geo.y(m)})`}>
                  <line x1={MARGIN.left} x2={width - MARGIN.right} className="milestone" />
                  <text x={width - MARGIN.right - 4} y={-5} textAnchor="end" className="milestone-label mono">
                    {m}
                  </text>
                </g>
              ))}
            </g>

            {/* X axis */}
            <g className="axis axis--x" transform={`translate(0 ${geo.baseline})`}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} className="axis-line" />
              {geo.xTicks.map((t) => (
                <g key={t.getTime()} transform={`translate(${geo.x(t)} 0)`}>
                  <line y2={6} className="tick-mark" />
                  <text y={22} textAnchor="middle" className="tick mono">
                    {tickLabel(t)}
                  </text>
                </g>
              ))}
              <text x={(MARGIN.left + width - MARGIN.right) / 2} y={48} textAnchor="middle" className="axis-label">
                Birthdate (YYYY/MM/DD)
              </text>
            </g>

            {/* Constellation thread */}
            {constellation && geo.nodes.length > 1 && (
              <motion.path
                key={sorted.map((p) => p.id).join()}
                d={constellation}
                className="constellation"
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: reduce ? 0 : 1.1, ease: 'easeOut' }}
              />
            )}

            {/* Bars */}
            <g className="bars">
              <AnimatePresence>
                {geo.nodes.map(({ p, cx, cy }) => {
                  const h = Math.max(0, geo.baseline - cy)
                  const common = {
                    // attrX/attrY animate the SVG x/y attributes (plain x/y would be CSS transforms).
                    initial: reduce ? false : { attrY: geo.baseline, height: 0, attrX: cx - geo.barW / 2 },
                    animate: { attrY: cy, height: h, attrX: cx - geo.barW / 2 },
                    exit: reduce ? { opacity: 0 } : { attrY: geo.baseline, height: 0, opacity: 0, transition: { duration: 0.22 } },
                    transition: reduce ? { duration: 0 } : spring,
                    width: geo.barW,
                    rx: geo.barW / 2
                  } as const
                  return (
                    <g key={p.id} className={`bar${activeId === p.id ? ' is-active' : ''}`}>
                      <motion.rect {...common} fill="url(#bar-fade)" />
                    </g>
                  )
                })}
              </AnimatePresence>
            </g>

            {/* Star nodes */}
            <g className="nodes">
              <AnimatePresence>
                {geo.nodes.map(({ p, cx, cy }, i) => (
                  <motion.g
                    key={p.id}
                    ref={(el: SVGGElement | null) => {
                      if (el) nodeRefs.current.set(p.id, el)
                      else nodeRefs.current.delete(p.id)
                    }}
                    className={`node fill-${p.fill}${activeId === p.id ? ' is-active' : ''}${p.next.daysUntil <= 14 ? ' is-soon' : ''}`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.name}, born ${p.birthdate}, ${p.age.years} years ${p.age.months} months ${p.age.days} days old, next birthday in ${p.next.daysUntil} days`}
                    aria-describedby={activeId === p.id ? 'graph-tooltip' : undefined}
                    initial={reduce ? false : { x: cx, y: geo.baseline, scale: 0, opacity: 0 }}
                    animate={{ x: cx, y: cy, scale: 1, opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { scale: 0, opacity: 0, transition: { duration: 0.18 } }}
                    transition={reduce ? { duration: 0 } : spring}
                    onMouseEnter={() => setHoverId(p.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(p.id)}
                    onBlur={() => setHoverId(null)}
                    onClick={() => onSelect(p.id)}
                    onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelect(p.id)
                      } else focusNeighbor(e, i)
                    }}
                  >
                    <circle r={18} className="node__hit" />
                    {p.next.daysUntil <= 14 && <circle r={13} className="node__halo" />}
                    <NodeShape shape={p.shape} className="node__shape" />
                    <circle r={2} className="node__core" />
                    <circle r={15} className="node__focus" />
                  </motion.g>
                ))}
              </AnimatePresence>
            </g>
          </svg>
        )}

        {active && geo && <GraphTooltip person={active.p} x={active.cx} y={active.cy} width={width} />}
      </div>
    </section>
  )
}
