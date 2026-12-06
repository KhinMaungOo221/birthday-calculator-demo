import { formatYMD } from '@shared/date'
import { countdownLabel, type PersonView } from '../../lib/people'

interface Props {
  person: PersonView
  x: number
  y: number
  width: number
}

export function GraphTooltip({ person, x, y, width }: Props) {
  const { age, next } = person
  const below = y < 150
  const align = x < 130 ? 'start' : x > width - 130 ? 'end' : 'center'
  return (
    <div
      className={`graph-tooltip is-${below ? 'below' : 'above'} align-${align}`}
      style={{ left: x, top: y }}
      role="tooltip"
      id="graph-tooltip"
    >
      <p className="graph-tooltip__name">{person.name}</p>
      <p className="mono graph-tooltip__date">{person.birthdate}</p>
      <div className="graph-tooltip__age">
        <span className="mono graph-tooltip__years">{age.years}</span>
        <span className="mono">
          y {age.months}m {age.days}d
        </span>
      </div>
      <p className="graph-tooltip__next">
        {next.daysUntil === 0 ? (
          <>Birthday is today, turning {next.turning}</>
        ) : (
          <>
            Next birthday <span className="mono">{countdownLabel(next.daysUntil)}</span>
            <br />
            <span className="mono">{formatYMD(next.date)}</span> · turning {next.turning}
          </>
        )}
      </p>
    </div>
  )
}
