import { Link } from 'react-router-dom';
import { Github } from 'lucide-react';
import { DEVELOPER } from '../../config/developer';

const devLinks = () =>
  [
    { key: 'github', label: 'GitHub', icon: Github, href: DEVELOPER.links.github },
  ].filter((l) => l.href);

const Footer = () => {
  const year = new Date().getFullYear();

  const links = {
    Explore: [
      { label: 'Discover Startups', to: '/campaigns' },
      { label: 'How It Works', to: '/#how-it-works' },
    ],
    Account: [
      { label: 'Sign Up', to: '/register' },
      { label: 'Log In', to: '/login' },
      { label: 'Dashboard', to: '/dashboard' },
    ],
  };

  return (
    <footer className="bg-gray-950 text-white">
      <div className="mx-auto max-w-7xl px-6 pt-12 pb-8 sm:px-10 lg:px-12">
        <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 md:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 md:col-span-1">
            <img src="/assets/bg Logo.png" alt="Darb Network" className="h-10 w-auto mb-4" />
            <p className="text-xs leading-relaxed text-gray-400 max-w-xs">
              African founders raising from believers. Test mode.
            </p>
          </div>

          {/* Links */}
          {Object.entries(links).map(([heading, items]) => (
            <div key={heading}>
              <h4 className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">{heading}</h4>
              <ul className="space-y-2.5">
                {items.map(({ label, to }) => (
                  <li key={label}>
                    <Link to={to} className="text-sm text-gray-400 transition-colors hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* More */}
          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">More</h4>
            <ul className="space-y-2.5">
              <li>
                <Link to="/about" className="text-sm text-gray-400 transition-colors hover:text-white">
                  About
                </Link>
              </li>
              {DEVELOPER.links.repo && (
                <li>
                  <a
                    href={DEVELOPER.links.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-gray-400 transition-colors hover:text-white"
                  >
                    <Github className="h-3.5 w-3.5" />Project Source
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs text-gray-500 sm:flex-row">
          <p>
            © {year} Darb Network · by{' '}
            <Link to="/about" className="text-gray-300 hover:text-white">
              {DEVELOPER.name}
            </Link>
          </p>
          <div className="flex items-center gap-2">
            {devLinks().map(({ key, label, icon: Icon, href }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex h-8 w-8 items-center justify-center rounded-md bg-white/5 text-gray-400 transition-colors hover:bg-primary-700 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
