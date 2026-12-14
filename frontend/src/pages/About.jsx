import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lightbulb, Wrench, Compass, ArrowRight, Github } from 'lucide-react';
import UnifiedNavbar from '../components/layout/Navbars';
import Footer from '../components/layout/Footer';
import BuiltBy from '../components/sections/BuiltBy';
import UnderTheHood from '../components/sections/UnderTheHood';
import { DEVELOPER } from '../config/developer';

const story = [
  {
    icon: Lightbulb,
    title: 'The problem',
    body:
      'Early-stage African founders often raise from whoever they already know. Darb explores what it looks like when anyone who believes in a startup can back it, and can see the milestones their money is meant to unlock.',
  },
  {
    icon: Wrench,
    title: 'What I built',
    body:
      'A working crowdfunding flow: founder and investor accounts, a rich campaign editor with autosaved drafts, media uploads, an admin review queue, and investments verified through Paystack in test mode.',
  },
  {
    icon: Compass,
    title: 'What it shows',
    body:
      'Product thinking, UI/motion craft, and the unglamorous parts: auth, validation, sanitization, schema migrations, and deploying a split frontend/backend to Vercel.',
  },
];

// Edit freely: these are things you plan to build, not claims.
const roadmap = [
  'Escrow-style milestone disbursements',
  'Identity checks through a KYC provider instead of raw form fields',
  'Founder ↔ investor messaging',
  'End-to-end tests with Playwright',
];

const About = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <UnifiedNavbar variant="default" />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gray-950">
        <div className="pointer-events-none absolute -top-32 right-0 h-[420px] w-[420px] rounded-full bg-primary-500/20 blur-[120px]" />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-primary-400">About the project</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
            Designed by {DEVELOPER.name}.{' '}
            <span className="bg-gradient-to-r from-primary-400 via-secondary-400 to-tertiary-300 bg-clip-text text-transparent">
              A whole platform.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-300">
            Darb Network is a concept crowdfunding platform for African startups, designed and engineered
            by {DEVELOPER.name}. It is a portfolio project, not a licensed financial service, and no
            real money is handled.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/campaigns"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-3 font-semibold text-white transition hover:bg-primary-700"
            >
              Try the demo <ArrowRight className="h-4 w-4" />
            </Link>
            {DEVELOPER.links.repo && (
              <a
                href={DEVELOPER.links.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-6 py-3 font-semibold text-white transition hover:bg-white/5"
              >
                <Github className="h-4 w-4" /> View source
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {story.map(({ icon: Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.1 }}
              className="rounded-2xl border border-gray-100 bg-gray-50 p-7"
            >
              <Icon className="mb-4 h-8 w-8 text-primary-600" />
              <h2 className="mb-2 text-xl font-bold text-gray-900">{title}</h2>
              <p className="leading-relaxed text-gray-600">{body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <UnderTheHood />

      {/* Roadmap */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-[0.25em] text-primary-600">Next up</span>
        <h2 className="mt-2 text-3xl font-bold text-gray-900">What I'd build next</h2>
        <ul className="mt-8 space-y-3">
          {roadmap.map((item, i) => (
            <li key={item} className="flex items-center gap-4 rounded-xl border border-gray-100 p-4">
              <span className="font-mono text-sm font-bold text-primary-600">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-gray-700">{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <BuiltBy variant="light" />
      <Footer />
    </div>
  );
};

export default About;