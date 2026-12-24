import { Compass } from 'lucide-react'

export default function CampusGoBrand() {
  return (
    <a
      href="#accueil"
      aria-label="Campus Go, accueil de l'ISGG Bénin"
      className="inline-flex w-fit items-center gap-3 rounded-sm text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500"
    >
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-campus-teal-700"
      >
        <Compass size={22} strokeWidth={2.3} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-bold tracking-[0.08em]">
          CAMPUS <span className="text-campus-teal-500">GO</span>
        </span>
        <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-300">
          ISGG · Bénin
        </span>
      </span>
    </a>
  )
}
