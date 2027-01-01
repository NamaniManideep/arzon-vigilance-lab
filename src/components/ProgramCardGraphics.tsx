import task12WeekImg from '../assets/images/pv_icsr_anatomy_xray_1798830381682.jpg';
import project1LitImg from '../assets/images/pv_literature_signal_xray_1798830381442.jpg';
import project2OpsImg from '../assets/images/pv_ops_sla_audit_xray_1798830382765.jpg';

/**
 * Domain-specific dark X-ray / telemetry artwork for the 12-Week Task,
 * Project 01 (Literature Screening), and Project 02 (PV Ops & Quality).
 * Anchored right over a matching obsidian backdrop so the focal illustration
 * breathes cleanly with zero top/bottom clipping at any card width.
 */
export function Task12WeekGraphic({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#020608] border-b border-white/[0.08] ${
        compact ? 'h-44' : 'h-52'
      }`}
    >
      <img
        src={task12WeekImg}
        alt="Translucent X-ray anatomical illustration highlighting heart, liver, and vascular adverse-event safety nodes"
        referrerPolicy="no-referrer"
        className="absolute right-0 top-1/2 -translate-y-1/2 h-[108%] w-auto max-w-none transition-transform duration-300 group-hover:scale-[1.04]"
      />
      {/* Seamless left & bottom fade into the dark card body */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060A0E] via-transparent to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16191F]/80 via-transparent to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}

export function Project1LitGraphic({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#02060A] border-b border-white/[0.08] ${
        compact ? 'h-44' : 'h-52'
      }`}
    >
      <img
        src={project1LitImg}
        alt="Fanned translucent medical journal slides scanned by a blue optical beam revealing a green drug safety signal spike"
        referrerPolicy="no-referrer"
        className="absolute right-0 top-1/2 -translate-y-1/2 h-[108%] w-auto max-w-none transition-transform duration-300 group-hover:scale-[1.04]"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060A0E] via-transparent to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16191F]/80 via-transparent to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}

export function Project2OpsGraphic({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#020609] border-b border-white/[0.08] ${
        compact ? 'h-44' : 'h-52'
      }`}
    >
      <img
        src={project2OpsImg}
        alt="Radial SLA timing dial framing paired translucent data plates linked by emerald-to-blue reconciliation lines"
        referrerPolicy="no-referrer"
        className="absolute right-0 top-1/2 -translate-y-1/2 h-[108%] w-auto max-w-none transition-transform duration-300 group-hover:scale-[1.04]"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060A0E] via-transparent to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16191F]/80 via-transparent to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}
