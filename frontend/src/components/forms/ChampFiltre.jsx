export const CLASSES_CHAMP_FILTRE =
  'h-11 w-full rounded-lg border border-campus-slate-200 bg-[#eef2f6] px-3.5 text-sm text-campus-navy-950 outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate-400 focus:border-campus-teal-500 focus:bg-white focus:ring-2 focus:ring-campus-teal-500/20 motion-reduce:transition-none'

export default function ChampFiltre({ id, label, children, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label
        htmlFor={id}
        className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-campus-navy-950"
      >
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}
