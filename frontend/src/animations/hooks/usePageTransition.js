export const usePageTransition = ({ duration = 0.6, exitDuration = 0.15 } = {}) => {
  return {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0, transition: { duration } },
    exit: { opacity: 0, y: -8, transition: { duration: exitDuration } }
  };
};
