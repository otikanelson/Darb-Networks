// Single source of truth for everything "about the developer".
// Fill these in once — Footer, Home, and About all read from here.
// Leave a link as '' to hide it.

export const DEVELOPER = {
  name: 'Nelson Otika',
  role: 'Full-stack developer',
  location: 'Lagos, Nigeria',
  tagline:
    'I design and build products end to end — from the database schema to the last animation curve.',
  email: 'otikanelson29@gmail.com',
  openToWork: true,
  links: {
    github: 'https://github.com/otikanelson',
    repo: 'https://github.com/otikanelson/darb-network',
    linkedin: 'https://www.linkedin.com/in/otika-somtochukwu-0318622b2/',
    portfolio: 'https://nelsonotika.vercel.app/',
    twitter: 'https://x.com/SomtoO78939',
    resume: 'https://drive.google.com/file/d/1EksWEDNpyEIatNjoWVuidSQ-ZNhobr3k/view?usp=sharing',
  },
};

export const initials = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();