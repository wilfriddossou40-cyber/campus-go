import { ArrowRight, LoaderCircle } from 'lucide-react'

export default function SubmitButton({
  enCours,
  children,
  libelleEnCours,
  className = '',
}) {
  return (
    <button
      type="submit"
      disabled={enCours}
      aria-busy={enCours}
      className={`inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none ${className}`}
    >
      {enCours ? (
        <>
          <LoaderCircle
            aria-hidden="true"
            size={18}
            className="animate-spin motion-reduce:animate-none"
          />
          <span>{libelleEnCours}</span>
        </>
      ) : (
        <>
          <span>{children}</span>
          <ArrowRight aria-hidden="true" size={18} />
        </>
      )}
    </button>
  )
}
