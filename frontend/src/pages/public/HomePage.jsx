import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Compass,
  LoaderCircle,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import PublicFooter from '@/components/navigation/PublicFooter.jsx'
import PublicNavbar from '@/components/navigation/PublicNavbar.jsx'
import OutingTeaserCard from '@/components/public/OutingTeaserCard.jsx'
import { api } from '@/lib/api.js'
import heroImage from '../../../../maquette/public/acceuilp.png'

const hiddenReveal = { opacity: 0, y: 18 }
const visibleReveal = { opacity: 1, y: 0 }
const revealTransition = {
  duration: 0.52,
  ease: [0.22, 1, 0.36, 1],
}

const heroContentVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.08 },
  },
}

const heroItemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.56, ease: [0.22, 1, 0.36, 1] },
  },
}

function ScrollReveal({ children, className, delay = 0 }) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={shouldReduceMotion ? false : hiddenReveal}
      whileInView={shouldReduceMotion ? undefined : visibleReveal}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ ...revealTransition, delay }}
    >
      {children}
    </motion.div>
  )
}

const studentSteps = [
  {
    number: '1',
    icon: Compass,
    title: 'Découvrez une sortie',
    description:
      'Parcourez les visites, immersions et conférences proposées par le campus.',
  },
  {
    number: '2',
    icon: CalendarDays,
    title: 'Consultez les informations',
    description:
      'Vérifiez le programme, les horaires, le lieu et les conditions de participation.',
  },
  {
    number: '3',
    icon: CircleCheck,
    title: 'Réservez votre place',
    description:
      'Confirmez votre demande en quelques étapes et retrouvez les informations utiles.',
  },
]

function HeroSection() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="home-title"
      data-navigation-section="accueil"
      className="relative isolate flex min-h-[640px] items-center overflow-hidden bg-campus-ink-950 text-white md:min-h-[660px] lg:min-h-[700px]"
    >
      <motion.img
        src={heroImage}
        alt="Étudiants de l’ISGG réunis près d’un autocar devant le campus."
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[59%_48%]"
        initial={shouldReduceMotion ? false : { scale: 1.035 }}
        animate={shouldReduceMotion ? undefined : { scale: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-r from-campus-ink-950/95 via-campus-ink-950/80 to-campus-ink-950/20 after:absolute after:inset-0 after:bg-linear-to-t after:from-campus-ink-950/60 after:via-transparent after:to-campus-ink-950/10"
      />

      <div className="mx-auto flex w-full max-w-7xl items-center px-5 pb-24 pt-16 sm:px-8 md:py-20 lg:px-12">
        <motion.div
          className="max-w-[680px]"
          variants={heroContentVariants}
          initial={shouldReduceMotion ? false : 'hidden'}
          animate={shouldReduceMotion ? undefined : 'visible'}
        >
          <motion.h1
            id="home-title"
            variants={heroItemVariants}
            className="cg-display max-w-[680px] text-white"
          >
            Explorez plus.{' '}
            <span className="mt-1 block text-campus-brand-500">
              Vivez autrement.
            </span>
          </motion.h1>
          <motion.p
            variants={heroItemVariants}
            className="mt-7 max-w-[510px] text-base leading-7 text-campus-sand-100 sm:text-lg sm:leading-8"
          >
            Visites, immersions et voyages d’étude conçus avec l’ISGG pour
            relier vos apprentissages aux réalités du Bénin.
          </motion.p>

          <motion.div
            variants={heroItemVariants}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <a
              href="/sorties"
              className="cg-btn cg-btn-primary cg-btn-lg group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Découvrir les sorties
              <ArrowRight
                aria-hidden="true"
                size={18}
                className="transition-transform group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
              />
            </a>
            <a
              href="#fonctionnement"
              className="cg-btn cg-btn-outline-light cg-btn-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Comment ça marche
              <ArrowDown aria-hidden="true" size={17} />
            </a>
          </motion.div>
        </motion.div>
      </div>

      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between gap-4 border-t border-white/20 py-5 text-[13px] font-medium tracking-wide text-campus-sand-200">
            <a
              href="#sorties"
              className="group inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold uppercase tracking-[0.12em] text-campus-sand-100 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <ArrowDown
                aria-hidden="true"
                size={15}
                className="transition-transform group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
              />
              Découvrir l’agenda
            </a>
            <span className="hidden text-campus-sand-300 sm:inline">
              Campus ISGG · Bénin
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

function UpcomingOutingsSection() {
  const [outings, setOutings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/sorties')
      .then((items) => { if (active) setOutings(items) })
      .catch((cause) => { if (active) setError(cause.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  const displayedOutings = [...outings]
    .sort((a, b) => a.dateSortie.localeCompare(b.dateSortie))

  return (
    <section
      id="sorties"
      aria-labelledby="outings-title"
      className="scroll-mt-6 bg-campus-sand-50 py-[clamp(40px,6vw,64px)]"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <ScrollReveal className="border-b border-campus-sand-200 pb-6 sm:pb-7">
          <div className="max-w-3xl">
            <h2
              id="outings-title"
              className="cg-h2"
            >
              Nos prochaines expériences
            </h2>
            <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-6">
              <p className="cg-lead max-w-xl">
                {loading
                  ? 'Chargement des sorties accessibles aux étudiants…'
                  : error
                    ? 'Les sorties accessibles aux étudiants ne sont pas disponibles pour le moment.'
                    : `${displayedOutings.length} sortie${displayedOutings.length === 1 ? '' : 's'} accessible${displayedOutings.length === 1 ? '' : 's'} aux étudiants.`}
              </p>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-6 grid auto-rows-fr items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {loading && (
            <p
              role="status"
              className="cg-card flex items-center gap-3 p-6 text-[15px] leading-6 text-campus-ink-700 sm:col-span-2 lg:col-span-3"
            >
              <LoaderCircle
                aria-hidden="true"
                size={18}
                className="shrink-0 animate-spin text-campus-brand-600 motion-reduce:animate-none"
              />
              Chargement des sorties publiées…
            </p>
          )}
          {!loading && error && (
            <p
              role="alert"
              className="flex items-start gap-3 rounded-[1.25rem] border border-red-200 bg-red-50 p-6 text-[15px] leading-6 text-red-800 sm:col-span-2 lg:col-span-3"
            >
              <CircleAlert
                aria-hidden="true"
                size={18}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </p>
          )}
          {!loading && !error && outings.length === 0 && (
            <p className="cg-card p-6 text-[15px] leading-6 text-campus-ink-600 sm:col-span-2 lg:col-span-3">
              Les sorties publiées par les organisateurs apparaîtront ici.
            </p>
          )}
          {!loading && !error && displayedOutings.map((outing, index) => (
            <ScrollReveal
              key={outing.id ?? outing.slug}
              delay={index * 0.07}
              className="h-full"
            >
              <OutingTeaserCard outing={outing} />
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function HowItWorksSection() {
  const shouldReduceMotion = useReducedMotion()

  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-it-works-title"
      className="scroll-mt-6 overflow-hidden bg-white"
    >
      <div aria-hidden="true" className="h-px w-full bg-campus-sand-200" />
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <ScrollReveal className="max-w-3xl">
          <h2 id="how-it-works-title" className="cg-h2">
            Votre sortie réservée{' '}
            <span className="block text-campus-brand-700">en trois étapes.</span>
          </h2>
          <p className="cg-lead mt-4 max-w-2xl">
            Trois étapes pour choisir une expérience et préparer votre participation.
          </p>
        </ScrollReveal>

        <div className="relative mt-12 sm:mt-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 left-8 top-10 w-px bg-campus-sand-300 md:bottom-auto md:left-[16.6667%] md:right-[16.6667%] md:top-10 md:h-px md:w-auto"
          />
          <ol className="relative grid grid-cols-1 gap-9 md:grid-cols-3 md:gap-5 lg:gap-8">
            {studentSteps.map((step, index) => (
              <motion.li
                key={step.number}
                initial={shouldReduceMotion ? false : hiddenReveal}
                whileInView={shouldReduceMotion ? undefined : visibleReveal}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...revealTransition, delay: index * 0.08 }}
                className="flex items-center gap-5 md:flex-col md:gap-0 md:px-3 md:text-center"
              >
                <div className="relative z-10 grid size-[72px] shrink-0 place-items-center rounded-full border border-campus-sand-200 bg-campus-sand-50 md:size-[82px]">
                  <span
                    className={
                      'grid size-12 place-items-center rounded-full shadow-sm md:size-14 ' +
                      (index === 0
                        ? 'bg-campus-brand-500 text-campus-ink-950'
                        : index === 1
                          ? 'bg-campus-ink-950 text-white'
                          : 'border-2 border-campus-ink-950 bg-white text-campus-ink-950')
                    }
                  >
                    <step.icon aria-hidden="true" size={22} strokeWidth={2.2} />
                  </span>
                  <span
                    className={
                      'absolute -right-0.5 -top-0.5 grid size-7 place-items-center rounded-full text-[13px] font-bold shadow-sm ' +
                      (index === 0
                        ? 'bg-campus-ink-950 text-white'
                        : index === 1
                          ? 'bg-campus-brand-500 text-campus-ink-950'
                          : 'border border-campus-ink-950 bg-white text-campus-ink-950')
                    }
                  >
                    {step.number}
                  </span>
                </div>
                <div className="md:mt-5 md:max-w-sm">
                  <h3 className="font-heading text-lg font-bold tracking-[-0.025em] text-campus-ink-950 sm:text-xl">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-6 text-campus-ink-700 sm:text-base sm:leading-7">
                    {step.description}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-campus-ink-950">
      <a href="#contenu" className="cg-skip-link">
        Aller au contenu principal
      </a>
      <PublicNavbar />
      <main id="contenu" tabIndex={-1}>
        <HeroSection />
        <UpcomingOutingsSection />
        <HowItWorksSection />
      </main>
      <PublicFooter />
    </div>
  )
}
