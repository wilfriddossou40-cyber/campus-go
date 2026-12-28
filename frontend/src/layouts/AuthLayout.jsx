import { ArrowLeft } from 'lucide-react'
import CampusGoBrand from '@/components/common/CampusGoBrand.jsx'
import Link from '@/routes/Link.jsx'
import imageCampus from '../../../maquette/public/acceuilp.png'

const contenus = {
  inscription: {
    titre: (
      <>
        Votre prochaine expérience{' '}
        <span className="text-campus-teal-400">commence ici.</span>
      </>
    ),
    description:
      "Créez votre compte étudiant et accédez aux sorties académiques de l'ISGG.",
  },
  connexion: {
    titre: (
      <>
        Heureux de vous{' '}
        <span className="text-campus-teal-400">retrouver.</span>
      </>
    ),
    description:
      'Retrouvez vos sorties académiques, vos réservations et vos prochaines expériences sur le campus.',
  },
}

export default function AuthLayout({ variant = 'inscription', children }) {
  const contenu = contenus[variant] ?? contenus.inscription

  return (
    <div className="flex min-h-svh w-full overflow-x-hidden bg-campus-slate-50 lg:grid lg:min-h-screen lg:grid-cols-2">
      <aside className="relative hidden min-h-screen overflow-hidden bg-campus-navy-950 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <img
          src={imageCampus}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-campus-navy-950/75"
        />

        <div className="relative z-10">
          <CampusGoBrand href="/" />
        </div>

        <div className="relative z-10 max-w-[480px] pb-4">
          <h2 className="text-[clamp(2rem,3.25vw,2.85rem)] font-bold leading-[1.08] tracking-[-0.04em] text-white">
            {contenu.titre}
          </h2>
          <p className="mt-5 max-w-[430px] text-[15px] leading-7 text-slate-200">
            {contenu.description}
          </p>
          <div className="mt-6 border-t border-white/20 pt-5">
            <p className="text-[10px] font-semibold uppercase leading-4 tracking-[0.08em] text-campus-teal-400">
              ISGG — INSTITUT SUPÉRIEUR DE GÉNIE CIVIL ET DE GESTION.
            </p>
          </div>
        </div>
      </aside>

      <section className="flex min-h-svh min-w-0 flex-1 flex-col bg-campus-slate-50 lg:min-h-screen">
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 pb-2 pt-5 sm:px-8 lg:justify-end lg:px-10 lg:pt-8">
          <div className="lg:hidden">
            <CampusGoBrand href="/" variant="light" />
          </div>
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-campus-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-campus-navy-950 shadow-[0_4px_14px_rgba(16,38,63,0.06)] transition-colors hover:border-campus-teal-500 hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            <span>Retour à l&apos;accueil</span>
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 pb-10 pt-4 sm:px-8 lg:px-10 lg:py-8">
          {children}
        </main>
      </section>
    </div>
  )
}
