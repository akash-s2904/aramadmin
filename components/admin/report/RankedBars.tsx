// Ranked horizontal bars, one hue, largest first, value at the tip.

interface Props {
  rows: { name: string; value: number }[]
  emptyText: string
}

const SERIES = '#2a78d6'

export function RankedBars({ rows, emptyText }: Props) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-[#8A93A8]">{emptyText}</p>
  }

  const max = Math.max(...rows.map((r) => r.value))

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const pct = max > 0 ? (row.value / max) * 100 : 0
        return (
          <li key={row.name} title={`${row.name}: ${row.value}`}>
            <p className="mb-1 text-sm text-[#4B5570] truncate">{row.name}</p>
            <div className="flex items-center gap-2">
              {/* Bars use up to 85% of the row so the value always fits at the tip. */}
              <div
                className="h-2.5 rounded-r-[4px] shrink-0"
                style={{ width: `${Math.max(pct * 0.85, 1.5)}%`, background: SERIES }}
              />
              <span className="text-sm font-semibold tabular-nums text-[#0D1526]">{row.value}</span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
