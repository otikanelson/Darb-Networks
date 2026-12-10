import { motion } from 'framer-motion';
import { Github, Linkedin, Twitter, Globe, FileText, Mail } from 'lucide-react';
import { DEVELOPER, initials } from '../../config/developer';

export const devLinks = () =>
  [
    { key: 'github', label: 'GitHub', icon: Github, href: DEVELOPER.links.github },
    { key: 'linkedin', label: 'LinkedIn', icon: Linkedin, href: DEVELOPER.links.linkedin },
    { key: 'portfolio', label: 'Portfolio', icon: Globe, href: DEVELOPER.links.portfolio },
    { key: 'twitter', label: 'X / Twitter', icon: Twitter, href: DEVELOPER.links.twitter },
    { key: 'resume', label: 'Résumé', icon: FileText, href: DEVELOPER.links.resume },
  ].filter((l) => l.href);

/**
 * Developer card. `variant="light"` for white pages, default is dark.
 */
const BuiltBy = ({ variant = 'dark' }) => {
  const dark = variant === 'dark';

  return (
    <section className={dark ? 'bg-gray-950 py-16' : 'bg-white py-16'}>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className={`relative overflow-hidden rounded-2xl border p-8 sm:p-10 ${
            dark ? 'border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.01]' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl" />

          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-xl font-extrabold text-white shadow-lg shadow-primary-500/30">
                {initials(DEVELOPER.name)}
              </div>
              <div>
                <p className={`font-mono text-[11px] uppercase tracking-widest ${dark ? 'text-slate-500' : 'text-gray-500'}`}>
                  Designed &amp; engineered by
                </p>
                <h3 className={`mt-1 text-2xl font-bold ${dark ? 'text-white' : 'text-gray-900'}`}>
                  {DEVELOPER.name}
                </h3>
                <p className={`text-sm ${dark ? 'text-slate-400' : 'text-gray-600'}`}>
                  {DEVELOPER.role}
                  {DEVELOPER.location && <> · {DEVELOPER.location}</>}
                </p>
                <p className={`mt-3 max-w-md text-sm leading-relaxed ${dark ? 'text-slate-300' : 'text-gray-700'}`}>
                  {DEVELOPER.tagline}
                </p>
                {DEVELOPER.openToWork && (
                  <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    Open to new roles
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 md:items-end">
              <a
                href={`mailto:${DEVELOPER.email}?subject=Saw%20Darb%20Network`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
              >
                <Mail className="h-4 w-4" /> Get in touch
              </a>
              <div className="flex gap-2">
                {devLinks().map(({ key, label, icon: Icon, href }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                      dark
                        ? 'border-white/10 text-slate-300 hover:border-primary-500/50 hover:text-white'
                        : 'border-gray-200 text-gray-600 hover:border-primary-500 hover:text-primary-600'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default BuiltBy;