export default function FormTextarea({
  id,
  label,
  error,
  className = '',
  rows = 5,
  ...textareaProps
}) {
  const idErreur = `${id}-erreur`

  return (
    <div className={`min-w-0 ${className}`}>
      <label
        htmlFor={id}
        className="block text-[13px] font-semibold leading-5 text-campus-navy-950"
      >
        {label}
      </label>
      <div className="mt-1.5">
        <textarea
          id={id}
          rows={rows}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? idErreur : undefined}
          className={`w-full resize-y rounded-lg border px-3.5 py-3 text-sm leading-6 text-campus-navy-950 outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate-400 focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
            error
              ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
              : 'border-campus-slate-200 bg-[#eef2f6] focus:border-campus-teal-500 focus:ring-campus-teal-500/20'
          }`}
          {...textareaProps}
        />
      </div>
      {error ? (
        <p
          id={idErreur}
          className="mt-1.5 text-xs font-medium leading-5 text-red-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
