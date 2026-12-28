import {
  ArrowDown,
  ArrowRight,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import PublicFooter from '@/components/navigation/PublicFooter.jsx'
import PublicNavbar from '@/components/navigation/PublicNavbar.jsx'
import OutingTeaserCard from '@/components/public/OutingTeaserCard.jsx'
import { homeDemoOutings } from '@/pages/public/homeDemoData.js'
import Link from '@/routes/Link.jsx'
import heroImage from '../../../../maquette/public/acceuilp.png'

const hiddenReveal = { opacity: 0, y: 18 }
const visibleReveal = { opacity: 1, y: 0 }
const revealTransition = {
  duration: 0.52,
  ease: [0.22, 1, 0.36, 1],
}
const sectionHeadingClasses =
  'text-[clamp(2rem,3.5vw,2.75rem)] font-semibold leading-[1.04] tracking-[-0.05em] text-campus-navy-950'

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
    title: 'Découvrez une sortie',
    description:
      'Parcourez les visites, immersions et conférences proposées par le campus.',
  },
  {
    number: '2',
    title: 'Consultez les informations',
    description:
      'Vérifiez le programme, les horaires, le lieu et les conditions de participation.',
  },
  {
    number: '3',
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
      className="relative isolate flex min-h-[640px] items-center overflow-hidden bg-campus-navy-950 text-white md:min-h-[660px] lg:min-h-[700px]"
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
        className="absolute inset-0 -z-10 bg-linear-to-r from-campus-navy-950/95 via-campus-navy-950/80 to-campus-navy-950/15 after:absolute after:inset-0 after:bg-linear-to-t after:from-campus-navy-950/55 after:via-transparent after:to-campus-navy-950/10"
      />

      <div className="mx-auto flex w-full max-w-7xl items-center px-5 pb-24 pt-16 sm:px-8 md:py-20 lg:px-12">
        <motion.div
          className="max-w-[680px]"
          variants={heroContentVariants}
          initial={shouldReduceMotion ? false : 'hidden'}
          animate={shouldReduceMotion ? undefined : 'visible'}
        >
          <motion.p
            variants={heroItemVariants}
            className="mb-6 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-100"
          >
            <span
              aria-hidden="true"
              className="h-px w-8 bg-campus-teal-500"
            />
            ISGG · Expériences académiques
          </motion.p>
          <motion.h1
            id="home-title"
            variants={heroItemVariants}
            className="max-w-[680px] text-[clamp(3rem,6vw,5rem)] font-semibold leading-[0.99] tracking-[-0.06em] text-white"
          >
            Explorez plus.{' '}
            <span className="mt-1 block text-campus-teal-500">
              Vivez autrement.
            </span>
          </motion.h1>
          <motion.p
            variants={heroItemVariants}
            className="mt-7 max-w-[510px] text-base leading-7 text-slate-100 sm:text-lg sm:leading-8"
          >
            Visites, immersions et voyages d’étude conçus avec l’ISGG pour
            relier vos apprentissages aux réalités du Bénin.
          </motion.p>

          <motion.div
            variants={heroItemVariants}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <a
              href="#sorties"
              className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-campus-teal-500 px-6 text-sm font-semibold text-campus-navy-950 transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-campus-teal-50 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none"
            >
              Découvrir les sorties
              <ArrowRight
                aria-hidden="true"
                size={17}
                className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
              />
            </a>
            <a
              href="#fonctionnement"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/50 px-6 text-sm font-semibold text-white transition-[background-color,border-color] hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500 motion-reduce:transition-none"
            >
              Comment ça marche
              <ArrowDown aria-hidden="true" size={16} />
            </a>
          </motion.div>
        </motion.div>
      </div>

      <div className="absolute inset-x-0 bottom-0">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between border-t border-white/20 py-5 text-[11px] font-medium tracking-wide text-slate-200">
            <a
              href="#sorties"
              className="group inline-flex items-center gap-2 rounded-sm uppercase tracking-[0.12em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-500"
            >
              <ArrowDown
                aria-hidden="true"
                size={14}
                className="transition-transform group-hover:translate-y-1 motion-reduce:transform-none motion-reduce:transition-none"
              />
              Découvrir l’agenda
            </a>
            <span className="hidden sm:inline">Campus ISGG · Bénin</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function UpcomingOutingsSection() {
  return (
    <section
      id="sorties"
      aria-labelledby="outings-title"
      className="scroll-mt-6 bg-campus-slate-50 py-[clamp(40px,6vw,64px)]"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <ScrollReveal className="border-b border-campus-slate-200 pb-6 sm:pb-7">
          <div className="max-w-3xl">
            <h2
              id="outings-title"
              className={sectionHeadingClasses}
            >
              Nos prochaines expériences
            </h2>
            <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-6">
              <p className="max-w-xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                Des visites, conférences et voyages d’étude pour découvrir le
                monde professionnel autrement.
              </p>
              <Link
                to="/sorties"
                className="group inline-flex min-h-12 w-fit items-center gap-4 text-sm font-semibold text-campus-navy-950 transition-colors hover:text-campus-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus-teal-700 motion-reduce:transition-none"
              >
                <span>Toutes les sorties</span>
                <span className="grid size-10 place-items-center rounded-full bg-campus-teal-500 text-campus-navy-950 transition-[background-color,transform] group-hover:translate-x-1 group-hover:bg-campus-teal-400 motion-reduce:transform-none motion-reduce:transition-none">
                  <ArrowRight aria-hidden="true" size={17} />
                </span>
              </Link>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-6 grid auto-rows-fr items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {homeDemoOutings.map((outing, index) => (
            <ScrollReveal
              key={outing.slug}
              delay={index * 0.07}
              className={`h-full ${
                index === 2
                  ? 'sm:col-span-2 sm:w-[calc(50%-0.625rem)] sm:justify-self-center lg:col-span-1 lg:w-full lg:justify-self-stretch'
                  : ''
              }`}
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
      className="scroll-mt-6 bg-campus-slate-50"
    >
      <div aria-hidden="true" className="h-px w-full bg-slate-300" />
      <div className="mx-auto max-w-7xl px-5 py-[clamp(40px,6vw,64px)] sm:px-8 lg:px-12">
        <ScrollReveal className="max-w-3xl">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-campus-teal-700">
              <span aria-hidden="true" className="h-px w-7 bg-campus-teal-500" />
              Parcours étudiant
            </p>
            <h2
              id="how-it-works-title"
              className={`mt-3 ${sectionHeadingClasses}`}
            >
              Du cours au terrain, simplement.
            </h2>
          </div>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
            Trois étapes pour choisir une expérience et préparer votre
            participation.
          </p>
        </ScrollReveal>

        <div className="relative mt-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16.6667%] right-[16.6667%] top-7 hidden h-px bg-campus-slate-200 md:block"
          />
          <ol className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0">
            {studentSteps.map((step, index) => (
              <motion.li
                key={step.number}
                initial={shouldReduceMotion ? false : hiddenReveal}
                whileInView={shouldReduceMotion ? undefined : visibleReveal}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...revealTransition, delay: index * 0.08 }}
                className="flex flex-col items-center px-4 text-center"
              >
                <span className="relative z-10 grid size-14 place-items-center rounded-full border border-campus-slate-200 bg-white text-xl font-semibold text-campus-navy-950">
                  {step.number}
                </span>
                <h3 className="mt-5 text-lg font-semibold text-campus-navy-950">
                  {step.title}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-600">
                  {step.description}
                </p>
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
    <div className="min-h-screen bg-white text-campus-navy-950">
      <PublicNavbar />
      <main>
        <HeroSection />
        <UpcomingOutingsSection />
        <HowItWorksSection />
      </main>
      <PublicFooter />
    </div>
  )
}
