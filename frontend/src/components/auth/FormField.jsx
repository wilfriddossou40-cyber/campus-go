export default function FormField({
  id,
  label,
  error,
  labelAction,
  rightAdornment,
  className = '',
  type = 'text',
  ...inputProps
}) {
  const idErreur = `${id}-erreur`

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex min-h-5 items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="text-[13px] font-semibold leading-5 text-campus-navy-950"
        >
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? idErreur : undefined}
          className={`h-11 w-full rounded-lg border px-3.5 text-sm text-campus-navy-950 outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate-400 focus:bg-white focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
            error
              ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
              : 'border-campus-slate-200 bg-[#eef2f6] focus:border-campus-teal-500 focus:ring-campus-teal-500/20'
          } ${rightAdornment ? 'pr-11' : ''}`}
          {...inputProps}
        />
        {rightAdornment ? (
          <div className="absolute inset-y-0 right-1.5 flex items-center">
            {rightAdornment}
          </div>
        ) : null}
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
