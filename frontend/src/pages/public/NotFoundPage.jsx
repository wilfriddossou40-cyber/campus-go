import { ArrowLeft } from 'lucide-react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import Link from '@/routes/Link.jsx'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col bg-campus-slate-50 text-campus-navy-950">
      <header className="bg-campus-navy-950 text-white">
        <div className="mx-auto flex min-h-[76px] max-w-6xl items-center px-5 sm:px-8">
          <CampusGoBrand href="/" />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-16 text-center">
        <div className="w-full max-w-md rounded-2xl border border-campus-slate-200 bg-white p-8 shadow-[0_16px_40px_rgba(16,38,63,0.06)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-campus-teal-700">
            Erreur 404
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.04em] text-campus-navy-950">
            Page introuvable
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            La page que vous recherchez n&apos;existe pas ou a été déplacée.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-campus-teal-500 px-5 text-sm font-bold text-campus-navy-950 transition-colors hover:bg-campus-teal-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    </div>
  )
}
