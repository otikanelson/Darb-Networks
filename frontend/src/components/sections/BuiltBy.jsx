import { motion } from 'framer-motion';
import { Github, ExternalLink } from 'lucide-react';

/**
 * Project credit section. `variant="light"` for white pages, default is dark.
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

          <div className="relative">
            <p className={`font-mono text-[11px] uppercase tracking-widest ${dark ? 'text-slate-500' : 'text-gray-500'}`}>
              Built collaboratively
            </p>
            <h3 className={`mt-3 text-2xl font-bold ${dark ? 'text-white' : 'text-gray-900'}`}>
              Darb Network
            </h3>
            <p className={`mt-3 max-w-2xl text-sm leading-relaxed ${dark ? 'text-slate-300' : 'text-gray-700'}`}>
              A collaborative project exploring how crowdfunding can connect African founders with a wider network
              of supporters. This is a concept platform built as a portfolio project to demonstrate full-stack
              development practices, from database design to end-to-end user experience.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://github.com/otikanelson/darb-network"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
              >
                <Github className="h-4 w-4" /> View on GitHub
              </a>
              <a
                href="#learn-more"
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition ${
                  dark
                    ? 'border-white/20 text-white hover:bg-white/5'
                    : 'border-gray-300 text-gray-900 hover:border-gray-900'
                }`}
              >
                <ExternalLink className="h-4 w-4" /> Learn more
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default BuiltBy;