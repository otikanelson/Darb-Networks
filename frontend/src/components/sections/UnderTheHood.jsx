import { motion } from 'framer-motion';
import {
  Monitor, KeyRound, Server, Database, ImageIcon, CreditCard,
  Save, ShieldCheck, Lock,
  Github, ArrowUpRight, Terminal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DEVELOPER } from '../../config/developer';

const pipeline = [
  { icon: Monitor, label: 'Client', detail: 'React 18 · Vite · Tailwind · Framer Motion' },
  { icon: KeyRound, label: 'Auth', detail: 'Firebase ID tokens, verified server-side' },
  { icon: Server, label: 'API', detail: 'Express on Vercel' },
  { icon: Database, label: 'Data', detail: 'Sequelize → MySQL' },
];

const sidecars = [
  { icon: ImageIcon, label: 'Cloudinary', detail: 'media' },
  { icon: CreditCard, label: 'Paystack', detail: 'test mode' },
];

const highlights = [
  {
    icon: Save,
    title: 'Drafts autosave',
    body: 'Campaign editor saves locally and restores on return.',
  },
  {
    icon: ShieldCheck,
    title: 'Security in depth',
    body: 'Rich text sanitized twice. Payments verified on the server.',
  },
  {
    icon: Lock,
    title: 'Stateless auth',
    body: 'Firebase ID tokens verified on every request. No sessions.',
  },
];

const fade = (i = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.45, delay: i * 0.07 },
});

const UnderTheHood = () => (
  <section className="relative isolate overflow-hidden bg-slate-950 py-20 sm:py-24" id="under-the-hood">
    <div className="pointer-events-none absolute -top-40 left-1/3 h-[420px] w-[420px] rounded-full bg-primary-500/10 blur-[120px]" />

    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div {...fade()} className="mb-16 max-w-2xl">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-primary-400">
          Under the hood
        </span>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-50 sm:text-4xl">
          A real full-stack build,{' '}
          <span className="bg-gradient-to-r from-primary-400 to-secondary-400 bg-clip-text text-transparent">
            not a template.
          </span>
        </h2>
        <p className="mt-5 text-base leading-relaxed text-slate-400">
          Built end-to-end by {DEVELOPER.name}. Auth, database, media, and payments all really work. Test mode only.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        {/* Left: Architecture */}
        <div>
          <motion.p {...fade()} className="mb-6 font-mono text-[11px] uppercase tracking-widest text-slate-500">
            Request path
          </motion.p>

          <ol className="relative space-y-3 pl-6">
            <span className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-primary-500/60 via-secondary-500/40 to-transparent" />
            {pipeline.map(({ icon: Icon, label, detail }, i) => (
              <motion.li key={label} {...fade(i)} className="relative">
                <span className="absolute -left-6 top-4 h-3.5 w-3.5 rounded-full border-2 border-primary-400 bg-slate-950" />
                <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 transition-colors hover:bg-white/[0.06]">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-primary-500/30 bg-primary-500/10 text-primary-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold uppercase tracking-wider text-slate-50">{label}</div>
                    <div className="text-xs text-slate-400 truncate">{detail}</div>
                  </div>
                </div>
              </motion.li>
            ))}
          </ol>

          <motion.div {...fade(4)} className="mt-6 grid grid-cols-2 gap-3 pl-6">
            {sidecars.map(({ icon: Icon, label, detail }) => (
              <div key={label} className="flex items-center gap-2 rounded-lg border border-dashed border-white/10 p-2.5">
                <Icon className="h-4 w-4 text-secondary-400 flex-shrink-0" />
                <div className="text-xs min-w-0">
                  <div className="font-semibold text-slate-200">{label}</div>
                  <div className="text-slate-500 truncate">{detail}</div>
                </div>
              </div>
            ))}
          </motion.div>

          {/* Terminal */}
          <motion.div {...fade(5)} className="mt-8 overflow-hidden rounded-lg border border-white/10 bg-black/60">
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
              <Terminal className="h-3 w-3 text-slate-500" />
              <span className="font-mono text-[10px] text-slate-500">~/darb</span>
            </div>
            <pre className="overflow-x-auto px-3 py-3 font-mono text-[11px] leading-5 text-slate-300">
{`$ git clone ${DEVELOPER.links.repo?.replace('https://', '') || 'repo'}
$ cd frontend && npm i && npm run dev`}
              <span className="ml-1 inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-primary-400" />
            </pre>
          </motion.div>
        </div>

        {/* Right: Highlights */}
        <div>
          <motion.p {...fade()} className="mb-6 font-mono text-[11px] uppercase tracking-widest text-slate-500">
            Key features
          </motion.p>
          <div className="space-y-4">
            {highlights.map(({ icon: Icon, title, body }, i) => (
              <motion.div
                key={title}
                {...fade(i)}
                className="group rounded-lg border border-white/10 bg-white/[0.02] p-4 transition-all hover:border-primary-500/30 hover:bg-white/[0.05]"
              >
                <div className="flex gap-3">
                  <Icon className="h-5 w-5 text-primary-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-50">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{body}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div {...fade(3)} className="mt-8 flex flex-wrap gap-3">
            {DEVELOPER.links.repo && (
              <a
                href={DEVELOPER.links.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
              >
                <Github className="h-4 w-4" /> Source
              </a>
            )}
            <Link
              to="/about"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/5"
            >
              Developer <ArrowUpRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  </section>
);

export default UnderTheHood;
