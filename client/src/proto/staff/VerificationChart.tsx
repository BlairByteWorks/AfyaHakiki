import { useId, useState } from 'react'
import { BarChart3, TrendingUp } from 'lucide-react'
import { Card } from '../ui'
import { t as tr } from '../i18n'

export type DailyPoint = {
  key: string
  label: string
  fullDate: string
  ok: number
  warn: number
  invalid: number
  total: number
}

function niceCeiling(rawMax: number): { max: number; ticks: number[] } {
  const safe = Math.max(1, rawMax)
  const step =
    safe <= 4 ? 1 : safe <= 8 ? 2 : safe <= 20 ? 5 : safe <= 40 ? 10 : Math.pow(10, Math.floor(Math.log10(safe))) / 2
  const max = Math.max(4, Math.ceil(safe / step) * step)
  return {
    max,
    ticks: [0, Math.round(max * 0.25), Math.round(max * 0.5), Math.round(max * 0.75), max],
  }
}

/** Monotonic cubic spline (Fritsch-Carlson) so smooth trend lines never dip below 0 or overshoot. */
function buildMonotonePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`
  const n = pts.length
  const d: number[] = []
  const m: number[] = new Array(n).fill(0)
  for (let i = 0; i < n - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x || 1
    d.push((pts[i + 1].y - pts[i].y) / dx)
  }
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0
    else m[i] = (d[i - 1] + d[i]) / 2
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-6) {
      m[i] = 0
      m[i + 1] = 0
    } else {
      const a = m[i] / d[i]
      const b = m[i + 1] / d[i]
      const sq = a * a + b * b
      if (sq > 9) {
        const tau = 3 / Math.sqrt(sq)
        m[i] = tau * a * d[i]
        m[i + 1] = tau * b * d[i]
      }
    }
  }
  let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < n - 1; i++) {
    const dx = (pts[i + 1].x - pts[i].x) / 3
    const c1x = pts[i].x + dx
    const c1y = pts[i].y + m[i] * dx
    const c2x = pts[i + 1].x - dx
    const c2y = pts[i + 1].y - m[i + 1] * dx
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`
  }
  return path
}

export function VerificationChart({
  data,
  mode = 'trend',
  height = 228,
}: {
  data: DailyPoint[]
  mode?: 'trend' | 'bars'
  height?: number
}) {
  const uid = useId().replace(/:/g, '')
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const W = 560
  const H = height
  const padL = 34
  const padR = 14
  const padT = 16
  const padB = 28
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxRaw = Math.max(1, ...data.map((d) => (mode === 'bars' ? d.total : Math.max(d.total, d.ok, d.warn, d.invalid))))
  const { max, ticks } = niceCeiling(maxRaw)

  const n = Math.max(1, data.length)
  const slotW = plotW / n
  const xFor = (i: number) => (n === 1 ? padL + plotW / 2 : padL + slotW * (i + 0.5))
  const yFor = (v: number) => padT + plotH - (Math.max(0, v) / max) * plotH
  const baseY = padT + plotH

  const okPts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.ok) }))
  const warnPts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.warn) }))
  const invalidPts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.invalid) }))
  const totalPts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.total) }))

  const okLine = buildMonotonePath(okPts)
  const warnLine = buildMonotonePath(warnPts)
  const invalidLine = buildMonotonePath(invalidPts)
  const totalLine = buildMonotonePath(totalPts)

  const okArea =
    okPts.length > 0
      ? `${okLine} L ${okPts[okPts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} L ${okPts[0].x.toFixed(1)} ${baseY.toFixed(1)} Z`
      : ''

  const sumValid = data.reduce((acc, d) => acc + d.ok, 0)
  const sumWarn = data.reduce((acc, d) => acc + d.warn, 0)
  const sumInvalid = data.reduce((acc, d) => acc + d.invalid, 0)
  const grandTotal = sumValid + sumWarn + sumInvalid
  const pct = (v: number) => (grandTotal > 0 ? Math.round((v / grandTotal) * 100) : 0)

  const hovered = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null
  const hoveredX = hoverIdx !== null && data[hoverIdx] ? xFor(hoverIdx) : 0
  const labelStep = n > 10 ? 2 : 1
  const barW = Math.min(24, Math.max(10, slotW * 0.48))

  return (
    <div className="flex flex-1 flex-col justify-between">
      {/* Legend & hover hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3.5 text-[11.5px] font-medium text-[var(--fg-5D7380)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1D84DB]" />
            {tr('Verified')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E3A13B]" />
            {tr('Warning')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C2410C]" />
            {tr('Not verified')}
          </span>
        </div>
        <span className="text-[11px] text-[var(--fg-98AAB3)]">
          {grandTotal > 0 ? `${grandTotal} ${tr('total').toLowerCase()}` : tr('No activity')}
        </span>
      </div>

      {/* SVG Plot */}
      <div className="relative px-3 pb-2 pt-1" onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible select-none" role="img" aria-label={tr('Verification activity chart')}>
          <defs>
            <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D84DB" stopOpacity="0.24" />
              <stop offset="85%" stopColor="#1D84DB" stopOpacity="0.03" />
              <stop offset="100%" stopColor="#1D84DB" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-axis ticks */}
          {ticks.map((tick, idx) => {
            const y = yFor(tick)
            return (
              <g key={`${tick}-${idx}`}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--bd-EDF2F1)"
                  strokeWidth={idx === 0 ? 1.2 : 1}
                  strokeDasharray={idx === 0 ? undefined : '4 4'}
                />
                <text
                  x={padL - 7}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--fg-98AAB3)"
                  className="tabular-nums"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {mode === 'trend' ? (
            <>
              {okArea && <path d={okArea} fill={`url(#area-${uid})`} />}
              {invalidLine && (
                <path d={invalidLine} fill="none" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              )}
              {warnLine && (
                <path d={warnLine} fill="none" stroke="#E3A13B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              )}
              {okLine && (
                <path d={okLine} fill="none" stroke="#1D84DB" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              )}

              {/* Subtle data nodes on non-zero values */}
              {data.map((d, i) => (
                <g key={d.key}>
                  {d.ok > 0 && <circle cx={okPts[i].x} cy={okPts[i].y} r={hoverIdx === i ? 4.8 : 2.8} fill="#1D84DB" stroke="var(--surface)" strokeWidth="1.5" />}
                  {d.warn > 0 && <circle cx={warnPts[i].x} cy={warnPts[i].y} r={hoverIdx === i ? 4.2 : 2.5} fill="#E3A13B" stroke="var(--surface)" strokeWidth="1.3" />}
                  {d.invalid > 0 && <circle cx={invalidPts[i].x} cy={invalidPts[i].y} r={hoverIdx === i ? 4.2 : 2.5} fill="#C2410C" stroke="var(--surface)" strokeWidth="1.3" />}
                </g>
              ))}
            </>
          ) : (
            <>
              {/* Subtle dashed total trajectory behind sleek stacked bars */}
              {totalLine && (
                <path
                  d={totalLine}
                  fill="none"
                  stroke="#0B2545"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              )}
              {data.map((d, i) => {
                const cx = xFor(i)
                const bx = cx - barW / 2
                if (d.total === 0) {
                  return <rect key={d.key} x={bx} y={baseY - 2} width={barW} height={2} rx={1} fill="var(--bg-EAF1F2)" />
                }
                const totalH = Math.max(6, (d.total / max) * plotH)
                const okH = (d.ok / d.total) * totalH
                const warnH = (d.warn / d.total) * totalH
                const invH = Math.max(0, totalH - okH - warnH)
                const topY = baseY - totalH
                return (
                  <g key={d.key}>
                    <clipPath id={`clip-${uid}-${i}`}>
                      <rect x={bx} y={topY} width={barW} height={totalH} rx={5} />
                    </clipPath>
                    <g clipPath={`url(#clip-${uid}-${i})`}>
                      {d.ok > 0 && <rect x={bx} y={baseY - okH} width={barW} height={okH + 1} fill="#1D84DB" />}
                      {d.warn > 0 && <rect x={bx} y={baseY - okH - warnH} width={barW} height={warnH + 1} fill="#E3A13B" />}
                      {d.invalid > 0 && <rect x={bx} y={topY} width={barW} height={invH + 1} fill="#C2410C" />}
                    </g>
                    <text
                      x={cx}
                      y={topY - 5}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="var(--fg-5D7380)"
                      className="tabular-nums"
                    >
                      {d.total}
                    </text>
                  </g>
                )
              })}
            </>
          )}

          {/* Vertical Hover Indicator Line */}
          {hoverIdx !== null && (
            <line
              x1={hoveredX}
              y1={padT}
              x2={hoveredX}
              y2={baseY}
              stroke="#1D84DB"
              strokeOpacity="0.35"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
          )}

          {/* X-axis Labels */}
          {data.map((d, i) => {
            if (i % labelStep !== 0 && i !== n - 1) return null
            const active = hoverIdx === i
            return (
              <text
                key={d.key}
                x={xFor(i)}
                y={H - 8}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={active ? '700' : '500'}
                fill={active ? 'var(--fg-173B57)' : 'var(--fg-7C909B)'}
              >
                {d.label}
              </text>
            )
          })}

          {/* Invisible Interactive Hit Targets */}
          {data.map((d, i) => (
            <rect
              key={`hit-${d.key}`}
              x={padL + slotW * i}
              y={padT}
              width={slotW}
              height={plotH + padB}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onFocus={() => setHoverIdx(i)}
              tabIndex={0}
              aria-label={`${d.fullDate}: ${d.total}`}
            />
          ))}
        </svg>

        {/* Floating Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-[148px] rounded-[10px] border border-[var(--bd-CBD8DC)] bg-[var(--surface)] px-3 py-2 text-[11.5px] shadow-[0_10px_28px_-10px_rgba(11,37,69,0.28)]"
            style={{
              left: `clamp(12px, ${(hoveredX / W) * 100}%, calc(100% - 165px))`,
              transform: 'translateX(-15%)',
            }}
          >
            <div className="mb-1 flex items-center justify-between gap-3 border-b border-[var(--bd-EDF2F1)] pb-1 font-bold text-[var(--fg-173B57)]">
              <span>{hovered.fullDate}</span>
              <span className="font-[Lexend] tabular-nums">{hovered.total}</span>
            </div>
            <div className="grid gap-0.5 text-[11px]">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[var(--fg-5D7380)]">
                  <i className="h-1.5 w-1.5 rounded-full bg-[#1D84DB]" />
                  {tr('Verified')}
                </span>
                <span className="font-bold tabular-nums text-[var(--fg-0E6F69)]">{hovered.ok}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[var(--fg-5D7380)]">
                  <i className="h-1.5 w-1.5 rounded-full bg-[#E3A13B]" />
                  {tr('Warning')}
                </span>
                <span className="font-bold tabular-nums text-[var(--fg-93600F)]">{hovered.warn}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[var(--fg-5D7380)]">
                  <i className="h-1.5 w-1.5 rounded-full bg-[#C2410C]" />
                  {tr('Not verified')}
                </span>
                <span className="font-bold tabular-nums text-[var(--fg-A3340B)]">{hovered.invalid}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Metric Strip */}
      <div className="mt-auto grid grid-cols-3 border-t border-[var(--bd-EDF2F1)] text-center text-[12px]">
        {(
          [
            ['Verified', sumValid, 'text-[var(--fg-0E6F69)]', 'bg-[#1D84DB]'],
            ['Warning', sumWarn, 'text-[var(--fg-93600F)]', 'bg-[#E3A13B]'],
            ['Not verified', sumInvalid, 'text-[var(--fg-C2410C)]', 'bg-[#C2410C]'],
          ] as const
        ).map(([label, val, colorCls, barCls]) => (
          <div key={label} className="relative px-2 py-3.5">
            <span className={`mx-auto mb-1.5 block h-0.5 w-8 rounded-full ${barCls}`} />
            <div className={`font-[Lexend] text-[18px] font-extrabold tabular-nums ${colorCls}`}>{val}</div>
            <div className="text-[var(--fg-7C909B)]">
              {tr(label)} <span className="text-[11px] opacity-80">({pct(val)}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function VerificationChartCard({
  data,
  title,
  defaultMode = 'trend',
  className = '',
  height = 228,
}: {
  data: DailyPoint[]
  title: string
  defaultMode?: 'trend' | 'bars'
  className?: string
  height?: number
}) {
  const [mode, setMode] = useState<'trend' | 'bars'>(defaultMode)
  return (
    <Card
      className={`flex flex-col ${className}`}
      title={title}
      action={
        <div className="inline-flex rounded-[8px] bg-[var(--bg-EAF1F2)] p-0.5 text-[11.5px] font-semibold">
          <button
            type="button"
            onClick={() => setMode('trend')}
            className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 transition-colors ${
              mode === 'trend' ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-xs' : 'text-[var(--fg-5D7380)]'
            }`}
          >
            <TrendingUp size={13} />
            {tr('Trend')}
          </button>
          <button
            type="button"
            onClick={() => setMode('bars')}
            className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 transition-colors ${
              mode === 'bars' ? 'bg-[var(--surface)] text-[var(--fg-173B57)] shadow-xs' : 'text-[var(--fg-5D7380)]'
            }`}
          >
            <BarChart3 size={13} />
            {tr('Bars')}
          </button>
        </div>
      }
    >
      <VerificationChart data={data} mode={mode} height={height} />
    </Card>
  )
}
