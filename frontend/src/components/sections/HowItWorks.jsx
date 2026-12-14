import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ArrowRight } from 'lucide-react';
import { useReducedMotion } from '../../animations/hooks/useReducedMotion';
import { CustomNav } from '../../hooks/CustomNavigation';
import { useAuth } from '../../context/AuthContext';

/**
 * StepMedia
 * Plays a step's Jitter export (MP4) from /public/animations/how-it-works/<name>.mp4.
 *  - Plays only while on screen (saves battery on phones), pauses when scrolled away.
 *  - mix-blend-multiply makes the video's white background take the panel's soft green,
 *    so the animation sits in the panel instead of showing as a white square.
 *  - Reduced motion: no autoplay; shows a still frame from the middle of the clip.
 * (The old version loaded these as Lottie JSON, but the files are MP4 videos, so nothing showed.)
 */
const StepMedia = ({ name }) => {
  const prefersReducedMotion = useReducedMotion();
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !containerRef.current) return undefined;

    if (prefersReducedMotion) {
      video.pause();
      // Show a representative frame instead of the blank first frame
      const still = () => { try { video.currentTime = Math.min(1.5, (video.duration || 2) / 2); } catch { /* not seekable yet */ } };
      if (video.readyState >= 1) still(); else video.addEventListener('loadedmetadata', still, { once: true });
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      className="mx-auto flex aspect-square w-full max-w-md items-center justify-center overflow-hidden rounded-2xl bg-primary-50/60 lg:mx-0"
      aria-hidden="true"
    >
      {!failed && (
        <video
          ref={videoRef}
          src={`/animations/how-it-works/${name}.mp4`}
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          onError={() => setFailed(true)}
          className="h-full w-full object-contain mix-blend-multiply"
        />
      )}
    </div>
  );
};

/**
 * HowItWorks Section
 * Clean, Paystack-style "alternating rows" layout with animations.
 * One idea per row: media on one side, scannable checklist on the other.
 */
const HowItWorks = () => {
  const navigate = CustomNav();
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const rows = [
    {
      step: 1,
      media: 'step-1-create',
      title: 'Tell your story once, properly',
      description:
        'A guided editor walks you through the pitch investors actually read: the problem, your solution, the market, and what the money is for.',
      bullets: [
        'Guided 9-step campaign editor',
        'Milestones show where every naira goes',
        'Auto-saves while you write',
        'Reviewed by Darb before it goes live',
      ],
      link: {
        label: 'Start a campaign',
        href: user?.userType?.toLowerCase() === 'founder' ? '/create-campaign' : '/register',
      },
    },
    {
      step: 2,
      media: 'step-2-discover',
      title: 'Get found by investors who care about your sector',
      description:
        'Investors browse by category and country, shortlist the startups they like, and leave words of support on your page.',
      bullets: [
        'Browse by category and country',
        'Private shortlists for investors',
        'Public words of support',
        'A shareable campaign page',
      ],
      link: {
        label: 'Explore startups',
        href: '/campaigns',
      },
    },
    {
      step: 3,
      media: 'step-3-grow',
      title: 'Raise in stages and prove progress',
      description:
        'Track every investment from your dashboard and grow trust by hitting the milestones you set.',
      bullets: [
        'Live funding progress on your dashboard',
        'Milestone-based funding',
        'Payments secured by Paystack (test mode)',
        'Activity feed for you and your backers',
      ],
      link: {
        label: 'See how Darb is built',
        href: '#under-the-hood',
        onClick: (e) => {
          e.preventDefault();
          const element = document.getElementById('under-the-hood');
          element?.scrollIntoView({ behavior: 'smooth' });
        },
      },
    },
  ];

  return (
    <section className="bg-white py-24 lg:py-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header — LEFT-aligned, not centered */}
        <motion.div
          className="mb-20 lg:mb-28 max-w-2xl"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={prefersReducedMotion ? false : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <span className="text-sm font-semibold text-primary-600">How it works</span>
          <h2 className="mt-2 text-3xl lg:text-4xl font-bold tracking-tight text-gray-900">
            From idea to funded, one clear path
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Darb keeps fundraising simple: tell your story, get discovered by the right investors, and raise in stages as you deliver.
          </p>
        </motion.div>

        {/* Three Rows — Alternating Left/Right Layout */}
        <div className="space-y-24 lg:space-y-32">
          {rows.map((row, idx) => {
            // Zig-zag on desktop: row 0 & 2 = media left, row 1 = media right
            const isMediaLeft = idx % 2 === 0;

            return (
              <motion.div
                key={row.step}
                className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={prefersReducedMotion ? false : { opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              >
                {/* Media Box */}
                <div className={isMediaLeft ? 'lg:order-1' : 'lg:order-2'}>
                  <div className="flex justify-center lg:justify-start">
                    <StepMedia name={row.media} alt={row.title} />
                  </div>
                </div>

                {/* Text Column */}
                <div className={isMediaLeft ? 'lg:order-2' : 'lg:order-1 lg:pr-4'}>
                  <div className="max-w-md">
                    {/* Step Label */}
                    <span className="text-sm font-semibold text-primary-600">Step {row.step}</span>

                    {/* Heading */}
                    <h3 className="mt-2 text-2xl lg:text-3xl font-bold tracking-tight text-gray-900">
                      {row.title}
                    </h3>

                    {/* Description */}
                    <p className="mt-4 text-base leading-relaxed text-gray-600">
                      {row.description}
                    </p>

                    {/* Bullets — Green checkmarks + short text */}
                    <ul className="mt-6 space-y-3">
                      {row.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-3">
                          <Check className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="text-[15px] text-gray-700">{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Link */}
                    <a
                      href={row.link.href}
                      onClick={row.link.onClick}
                      className="mt-8 inline-flex items-center gap-2 text-primary-700 font-semibold hover:underline group"
                    >
                      {row.link.label}
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;