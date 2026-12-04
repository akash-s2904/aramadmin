// One whole (leads closed in the period) split into its outcomes.
// Tall segmented bar: 28px, 4px corners, 2px surface gaps, share printed
// inside only when the block is wide enough, legend lists every part.
// Colours are categorical slots 1–3, validated all-pairs on white.

interface Part {
  label: string
  value: number
  color: string
}

const MIN_LABEL_SHARE = 12 // % width needed to print the share inside a block

export function OutcomeBar({ parts }: { parts: Part[] }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0)

  if (total === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm font-medium text-[#0D1526]">Nothing closed in this period</p>
        <p className="mt-1 text-xs text-[#8A93A8]">Orders marked successful, cancelled or not interested will show here.</p>
      </div>
    )
  }

  const visible = parts.filter((p) => p.value > 0)
  const share = (v: number) => Math.round((v / total) * 100)

  return (
    <div>
      <p className="text-sm text-[#6E7891]">
        <span className="text-2xl font-semibold text-[#0D1526]">{total}</span> closed
      </p>

      <div
        className="mt-3 flex h-7 gap-[2px]"
        role="img"
        aria-label={visible.map((p) => `${p.label}: ${p.value} (${share(p.value)}%)`).join(', ')}
      >
        {visible.map((p) => {
          const pct = (p.value / total) * 100
          return (
            <div
              key={p.label}
              className="flex items-center rounded-[4px] px-2 min-w-[4px]"
              style={{ width: `${pct}%`, background: p.color }}
              title={`${p.label}: ${p.value} (${share(p.value)}%)`}
            >
              {pct >= MIN_LABEL_SHARE && (
                <span className="text-xs font-semibold text-white">{share(p.value)}%</span>
              )}
            </div>
          )
        })}
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2.5 text-sm">
            <span className="w-2.5 h-2.5 rounded-[3px] shrink-0" style={{ background: p.color }} aria-hidden="true" />
            <span className="flex-1 text-[#4B5570]">{p.label}</span>
            <span className="font-semibold tabular-nums text-[#0D1526]">{p.value}</span>
            <span className="w-10 text-right text-xs tabular-nums text-[#8A93A8]">{share(p.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
