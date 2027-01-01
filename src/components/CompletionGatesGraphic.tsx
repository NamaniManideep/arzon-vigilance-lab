import { AlertCircle, Check } from 'lucide-react';

export interface CompletionGateItem {
  id: string;
  label: string;
  target: string;
  valueLabel: string;
  ratio: number; // 0..1 progress toward target
  met: boolean;
  alert?: boolean;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function CompletionGatesGraphic({ gates }: { gates: CompletionGateItem[] }) {
  const metCount = gates.filter((g) => g.met).length;
  const totalCount = gates.length;

  // Segmented radial ring geometry (5 equal sectors with clean gaps starting at 12 o'clock)
  const cx = 42;
  const cy = 42;
  const radius = 34;
  const sectorSpan = 360 / Math.max(1, totalCount);
  const gapDeg = 12;
  const arcSpan = sectorSpan - gapDeg;

  return (
    <div className="flex flex-col gap-5">
      {/* Header + 5-Segment Sign-Off Donut Graphic */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-[#F3F6FA] leading-tight">Completion Criteria</h2>
          <p className="text-xs text-[#A3ADBC] mt-1 tabular-nums">
            {metCount} of {totalCount} gates met · Final sign-off readiness
          </p>
        </div>

        <svg
          viewBox="0 0 84 84"
          className="w-[74px] h-[74px] shrink-0"
          role="img"
          aria-label={`${metCount} of ${totalCount} completion criteria met`}
        >
          {gates.map((gate, idx) => {
            const startDeg = -90 + idx * sectorSpan + gapDeg / 2;
            const endDeg = startDeg + arcSpan;
            const clamped = Math.max(0, Math.min(1, gate.ratio));
            const fillEndDeg = startDeg + arcSpan * clamped;
            const strokeColor = gate.met ? '#34D399' : gate.alert ? '#FB7185' : '#38BDF8';

            return (
              <g key={gate.id}>
                <path
                  d={describeArc(cx, cy, radius, startDeg, endDeg)}
                  fill="none"
                  stroke="#232C3A"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                {clamped > 0 && (
                  <path
                    d={describeArc(cx, cy, radius, startDeg, Math.max(startDeg + 0.5, fillEndDeg))}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
          <text
            x={cx}
            y={cy - 1}
            textAnchor="middle"
            fill="#F3F6FA"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontSize="16"
            fontWeight="700"
          >
            {metCount}/{totalCount}
          </text>
          <text
            x={cx}
            y={cy + 13}
            textAnchor="middle"
            fill="#8D99AE"
            fontFamily="system-ui, sans-serif"
            fontSize="9"
            fontWeight="500"
          >
            gates
          </text>
        </svg>
      </div>

      {/* 5 Precision Gate Meters (hairline-separated, zero nested card boxes) */}
      <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {gates.map((gate, idx) => {
          const clamped = Math.max(0, Math.min(1, gate.ratio));
          const barW = Math.round(clamped * 200);
          const barColor = gate.met ? '#34D399' : gate.alert ? '#FB7185' : '#38BDF8';

          return (
            <div key={gate.id} className="py-3 flex items-start gap-3">
              {/* Geometric Status Node */}
              <div
                className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-mono font-semibold tabular-nums ${
                  gate.met
                    ? 'bg-[#34D399]/18 text-[#34D399] border border-[#34D399]/45'
                    : gate.alert
                    ? 'bg-[#FB7185]/18 text-[#FB7185] border border-[#FB7185]/45'
                    : clamped > 0
                    ? 'bg-[#38BDF8]/14 text-[#38BDF8] border border-[#38BDF8]/35'
                    : 'bg-[#0F1319] text-[#7A8597] border border-[#2A3342]'
                }`}
                aria-hidden="true"
              >
                {gate.met ? (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                ) : gate.alert ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : (
                  idx + 1
                )}
              </div>

              {/* Gate Details + Inline SVG Meter */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`text-sm font-medium leading-snug truncate ${gate.met ? 'text-[#F3F6FA]' : 'text-[#CBD5E1]'}`}>
                    {gate.label}
                  </p>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      gate.met
                        ? 'text-[#34D399] font-semibold'
                        : gate.alert
                        ? 'text-[#FB7185] font-semibold'
                        : 'text-[#A3ADBC]'
                    }`}
                  >
                    {gate.met ? 'Met' : gate.valueLabel}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2.5">
                  <svg
                    viewBox="0 0 200 5"
                    preserveAspectRatio="none"
                    className="flex-1 h-[5px] rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(clamped * 100)}
                    aria-label={`${gate.label} progress`}
                  >
                    <rect x="0" y="0" width="200" height="5" rx="2.5" fill="#0F1114" />
                    {barW > 0 && (
                      <rect x="0" y="0" width={barW} height="5" rx="2.5" fill={barColor} />
                    )}
                  </svg>
                  <span className="text-[11px] text-[#7A8597] whitespace-nowrap shrink-0 tabular-nums">
                    {gate.target}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
