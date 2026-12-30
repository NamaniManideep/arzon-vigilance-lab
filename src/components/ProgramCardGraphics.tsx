import task12WeekImg from '../assets/images/pv_task_12week_photo_1798578816687.jpg';
import project1LitImg from '../assets/images/pv_project1_lit_photo_1798578819583.jpg';
import project2OpsImg from '../assets/images/pv_project2_ops_photo_1798578819497.jpg';

/**
 * Clean editorial photographic headers for the 12-Week Task,
 * Project 01 (Literature Screening), and Project 02 (PV Ops & Quality).
 * Zero overlapping text over imagery; consistent aspect ratio & subtle bottom scrim.
 */
export function Task12WeekGraphic({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0D1117] border-b border-white/[0.08] ${
        compact ? 'h-40' : 'h-48'
      }`}
    >
      <img
        src={task12WeekImg}
        alt="Clinical pharmacist reviewing structured medical safety case files beside a laptop"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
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
      className={`relative w-full overflow-hidden bg-[#0D1117] border-b border-white/[0.08] ${
        compact ? 'h-40' : 'h-48'
      }`}
    >
      <img
        src={project1LitImg}
        alt="Open peer-reviewed medical research journals beside reading glasses and a laptop"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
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
      className={`relative w-full overflow-hidden bg-[#0D1117] border-b border-white/[0.08] ${
        compact ? 'h-40' : 'h-48'
      }`}
    >
      <img
        src={project2OpsImg}
        alt="Two pharmaceutical quality assurance professionals reviewing compliance checklists together"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16191F]/80 via-transparent to-transparent"
        aria-hidden="true"
      />
    </div>
  );
}
