# Motion Layer Architecture Design

## Overview

The Motion Layer is a comprehensive animation system for Darb Networks that provides consistent, performant, and accessible animations across the application. It unifies Framer Motion and GSAP libraries with a component-based architecture, reduced-motion support, and standardized timing configuration.

## Architecture

The motion layer follows a layered architecture:

**Layer 1 - Primitives**: Low-level animation utilities (timing, easing, spring physics, reduced-motion detection)

**Layer 2 - Components**: Composable React components (FadeIn, Stagger, CountUp, MilestonePath, LottiePlayer, PageTransition)

**Layer 3 - Hooks**: Custom hooks for animation orchestration (useCountUp, useInView, useReducedMotion, usePageTransition)

**Layer 4 - Configuration**: Centralized timing, easing, and variant definitions

**Layer 5 - Integration**: Page-level integration points and animation contexts

The architecture ensures:
- Separation of concerns between animation logic and component structure
- Consistent timing and easing across all animations
- Accessibility compliance with reduced-motion support
- Performance optimization through GPU acceleration and memoization
- Reusability through component composition and hooks

## Components and Interfaces

### Core Animation Components

The motion layer provides six primary animation components, each with specific use cases and integration patterns.

#### **MilestonePath**

A component that animates progress indicators along a path, used in campaign creation and dashboard workflows.

**Purpose**: Visualize multi-step processes with smooth path animations

**Key Features**:
- SVG path animation with customizable easing
- Milestone markers with optional labels
- Percentage-based progress mapping
- Responsive path scaling

**Props**:
```typescript
interface MilestonePathProps {
  milestones: Array<{id: string, label: string, percentage: number}>,
  currentProgress: number,           // 0-100
  pathColor?: string,                // CSS color
  pathWidth?: number,                // px
  showLabels?: boolean,
  onMilestoneComplete?: (milestone: Milestone) => void
}
```

**Use Cases**:
- Campaign creation step progress (CreateCampaign page)
- User onboarding workflows (Auth pages)
- Dashboard process indicators (UserDashboard)

---

#### **CountUp**

Animates numerical values with configurable duration and easing, commonly used for statistics and performance metrics.

**Purpose**: Smoothly animate numerical changes from one value to another

**Key Features**:
- Duration-based counting animations
- Customizable easing functions
- Number formatting (decimals, thousands separator)
- Reverse animation support
- Automatic trigger on value change

**Props**:
```typescript
interface CountUpProps {
  from: number,
  to: number,
  duration?: number,                  // ms, default: 2000
  easing?: string,                    // 'linear', 'easeOut', 'easeIn', 'easeInOut'
  format?: (value: number) => string, // Custom formatter
  delay?: number,                     // ms
  onComplete?: () => void
}
```

**Use Cases**:
- Campaign statistics (funded amount, investor count) in BrowseCampaigns
- Dashboard metrics (CampaignAnalytics)
- Financial displays in campaign details

---

#### **FadeIn**

A fundamental entrance animation component for fade-in effects with optional slide and scale variations.

**Purpose**: Provide smooth entrance animations for content

**Key Features**:
- Pure fade, slide+fade, or scale+fade variants
- Customizable trigger (intersection observer or immediate)
- Direction options (up, down, left, right)
- Delay support for cascading effects

**Props**:
```typescript
interface FadeInProps {
  variant?: 'fade' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scaleUp' | 'scaleDown',
  delay?: number,                     // ms
  duration?: number,                  // ms, default: 600
  threshold?: number,                 // 0-1, intersection observer threshold
  triggerOnce?: boolean,              // default: true
  easing?: string,                    // default: 'easeOut'
  children: React.ReactNode
}
```

**Use Cases**:
- Campaign cards in BrowseCampaigns
- Form fields in Create/Edit Campaign
- Dashboard sections in UserDashboard
- Error messages in auth pages

---

#### **Stagger**

A container component that orchestrates sequential animations of child elements with customizable delays.

**Purpose**: Animate multiple child elements with time-sequenced entrances

**Key Features**:
- Configurable delay between children
- Grouped stagger effects
- Reversible animations
- Performance optimized with framer-motion's layout animations

**Props**:
```typescript
interface StaggerProps {
  staggerDelay?: number,              // ms between child animations, default: 50
  delayChildren?: number,             // ms before first child animates
  variant?: 'fade' | 'slideUp' | 'scale', // Animation type
  children: React.ReactNode
}
```

**Use Cases**:
- Campaign list items in BrowseCampaigns (stagger cards)
- Dashboard widget animations (stagger multiple sections)
- Form field animations (sequential field focus)
- Filter results animations

---

#### **LottiePlayer**

Wrapper component for rendering and controlling Lottie animations with lifecycle management.

**Purpose**: Integrate Lottie JSON animations with consistent control interfaces

**Key Features**:
- Play/pause/stop controls
- Looping configuration
- Speed adjustment (0.5x to 2x)
- Segment-based animation ranges
- Auto-cleanup on unmount
- Reduced-motion awareness

**Props**:
```typescript
interface LottiePlayerProps {
  src: string | object,              // Animation JSON URL or object
  autoPlay?: boolean,                // default: true
  loop?: boolean,                    // default: false
  speed?: number,                    // default: 1
  segments?: Array<[number, number]>, // Frame ranges
  onComplete?: () => void,
  onSegmentComplete?: (segment: [number, number]) => void,
  className?: string
}
```

**Use Cases**:
- Campaign success animations (after investment)
- Loading states with custom animations
- Empty state illustrations (NotFound page, 404)
- Celebratory animations (payment verification)

---

#### **PageTransition**

A higher-order component that manages full-page entrance and exit animations for route transitions.

**Purpose**: Provide consistent page-level transition effects across route changes

**Key Features**:
- Automatic route detection
- Exit animation before route change
- Entrance animation on new page load
- Customizable transition duration
- Shared layout animations for continuous visual flow
- Reduced-motion compatible

**Props**:
```typescript
interface PageTransitionProps {
  variant?: 'fade' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scale',
  duration?: number,                  // ms, default: 400
  exitDuration?: number,              // ms, default: 300
  delay?: number,                     // ms after enter
  children: React.ReactNode
}
```

**Integration Pattern**:
```javascript
// At page component level
export default function MyPage() {
  return (
    <PageTransition variant="slideUp">
      <div className="page-content">
        {/* Page content */}
      </div>
    </PageTransition>
  );
}
```

**Use Cases**:
- All page routes in App.jsx routing
- Modal/overlay transitions
- Nested route transitions (campaign details to dashboard)

---

### Animation Hooks

Supplementary hooks for common animation patterns:

#### **useCountUp()**
Direct hook for count-up animations in custom components

```javascript
const { displayValue, start, reset } = useCountUp({
  from: 0,
  to: 1000,
  duration: 2000,
  format: (val) => val.toLocaleString()
});
```

#### **useInView()**
Trigger animations based on element visibility

```javascript
const [ref, inView] = useInView({ threshold: 0.3 });
// Use inView to conditionally trigger animations
```

#### **useReducedMotion()**
Detect and respect user's reduced-motion preference

```javascript
const prefersReducedMotion = useReducedMotion();
// Skip or simplify animations when true
```

#### **usePageTransition()**
Manage page transition state and lifecycle

```javascript
const { isExiting, isEntering } = usePageTransition();
// Control animations based on transition state
```

---

## Data Models

### Animation Component Props Schema

```typescript
// Timing Configuration
interface TimingConfig {
  FAST: number;           // 200ms
  BASE: number;           // 300ms
  STANDARD: number;       // 400ms
  SLOW: number;           // 600ms
  LEISURELY: number;      // 1000ms
  
  EASE_OUT: string;       // cubic-bezier(0.16, 1, 0.3, 1)
  EASE_IN: string;        // cubic-bezier(0.7, 0, 0.84, 0)
  EASE_IN_OUT: string;    // cubic-bezier(0.42, 0, 0.58, 1)
  LINEAR: string;         // 'linear'
  
  NO_DELAY: number;       // 0
  STAGGER_DELAY: number;  // 50ms
  INTERACTION_DELAY: number; // 100ms
  PAGE_LOAD_DELAY: number;   // 200ms
}

// Variants Schema
interface VariantDefinition {
  hidden?: object;
  visible?: object;
  initial?: object;
  animate?: object;
  exit?: object;
  transition?: TransitionConfig;
  whileHover?: object;
  whileTap?: object;
}

// Milestone Data
interface Milestone {
  id: string;
  label: string;
  percentage: number;
  completed?: boolean;
}

// Lottie Animation Segment
type AnimationSegment = [number, number]; // [start_frame, end_frame]
```

---

## Error Handling

### Animation Component Error Boundaries

Each animation component implements error handling:

**FadeIn**: If intersection observer fails, renders content immediately without animation
**CountUp**: If duration is invalid, defaults to TIMING.BASE (300ms)
**Stagger**: If children array is empty, renders without stagger effects
**PageTransition**: If route detection fails, renders content immediately
**MilestonePath**: Validates milestone data structure, skips invalid milestones
**LottiePlayer**: Catches JSON parsing errors, shows fallback content

### Reduced-Motion Fallback

All components check `prefers-reduced-motion` and render immediately without animation if enabled, preventing errors on user systems with accessibility settings.

### Performance Recovery

- Unmounting animated components cleans up event listeners
- Animation hooks use cleanup functions to prevent memory leaks
- Large animations are lazy-loaded to prevent bundle size bloat

---

## Integration Points in Existing Pages

### Homepage (pages/Home.jsx)

**Current State**: Landing page with hero section and campaign highlights

**Motion Layer Integration**:
- **Hero Section**: PageTransition wrapper with slideUp entrance
- **Feature Cards**: Stagger component animating card items
- **Statistics Section**: CountUp components for key metrics
- **CTA Buttons**: Subtle hover scale animations
- **Background Elements**: Continuous parallax or slow float animations

**Components to Add**:
```javascript
<PageTransition variant="slideUp">
  <Stagger staggerDelay={80}>
    <FeatureCard /> {/* Each card fades in */}
    <FeatureCard />
    <FeatureCard />
  </Stagger>

  <Section>
    <CountUp from={0} to={2500} suffix=" Active Investors" />
  </Section>
</PageTransition>
```

### Browse Campaigns (pages/BrowseCampaigns.jsx)

**Current State**: Grid of campaign cards with filtering and search

**Motion Layer Integration**:
- **Campaign Cards**: Stagger entrance with fadeIn or slideUp
- **Filter Results**: Reanimation of cards when filters change (smooth re-entry)
- **Load More**: Progressive stagger animation for infinite scroll
- **Search Results**: Fade transition between search states
- **Empty State**: LottiePlayer with custom animation

### User Dashboard (pages/UserDashboard.jsx)

**Current State**: Dashboard with user campaigns and analytics

**Motion Layer Integration**:
- **Dashboard Sections**: Stagger animation for widget entrances
- **Campaign List**: Individual card stagger with delay
- **Analytics Metrics**: CountUp animations for all numerical values
- **Status Indicators**: Pulse animations for active/pending states
- **Chart Data**: Progressive animation as chart data loads

### Campaign Editor (pages/CreateCampaign.jsx, pages/EditCampaign.jsx)

**Current State**: Multi-step form for campaign creation/editing

**Motion Layer Integration**:
- **Step Indicator**: MilestonePath showing current progress
- **Step Transitions**: PageTransition between form steps
- **Form Fields**: Sequential FadeIn animations for fields
- **Validation Feedback**: Scale + fade animations for error messages
- **Save Status**: Smooth opacity transitions for status indicator

### Authentication (pages/Login.jsx, pages/Register.jsx, pages/ForgotPassword.jsx, pages/ResetPassword.jsx)

**Current State**: Authentication forms with validation

**Motion Layer Integration**:
- **Page Entry**: Smooth slideUp entrance
- **Form Fields**: Staggered fadeIn animations
- **Input Focus**: Subtle scale animation on focus
- **Error Messages**: Shake animation for validation errors
- **Success States**: Celebratory animation on successful authentication

### 404 Page (pages/NotFound.jsx)

**Current State**: 404 error page with navigation links

**Motion Layer Integration**:
- **Page Entry**: Slide and fade entrance
- **Illustration**: LottiePlayer with animated 404 or error illustration
- **Navigation Links**: Hover animations with scale + color transitions

---

## Reduced-Motion Handling

### Strategy

The motion layer respects user preferences for reduced motion through the `prefers-reduced-motion` media query:

```javascript
// utils/reducedMotion.js
export const prefersReducedMotion = () => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export const useReducedMotion = () => {
  const [prefersReduced, setPrefersReduced] = useState(
    prefersReducedMotion()
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setPrefersReduced(e.matches);
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReduced;
};
```

### Implementation Pattern

Each animation component checks reduced-motion preference:

```javascript
function FadeIn({ variant, ...props }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    // Skip animation, render immediate visibility
    return <div style={{ opacity: 1 }}>{props.children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: props.duration }}
    >
      {props.children}
    </motion.div>
  );
}
```

### Accessibility Requirements

- All page transitions remain functional without animation
- Forms remain accessible regardless of animation state
- No critical information conveyed through motion alone
- Alternative visual indicators for animated state changes
- Testing with `prefers-reduced-motion` media query enabled

---

## Performance Optimization Patterns

### Layout Shift Prevention

Framer Motion's `layoutId` prevents layout shift during animations:

```javascript
<motion.div layoutId="dashboard-card">
  {/* Content that animates */}
</motion.div>
```

### GPU Acceleration

Use transform and opacity (GPU-accelerated properties):

```javascript
// Good: GPU accelerated
animate={{ x: 100, opacity: 0.5 }}

// Avoid: CPU intensive
animate={{ width: 100, left: 50 }}
```

### Code-Splitting Animations

LottiePlayer and complex animations are lazy-loaded:

```javascript
const LottiePlayer = lazy(() => import('./LottiePlayer'));
const ComplexAnimation = lazy(() => import('./ComplexAnimation'));

<Suspense fallback={<div>Loading...</div>}>
  <LottiePlayer />
</Suspense>
```

### Memoization

Prevent unnecessary re-renders of animated components:

```javascript
const FadeInCard = memo(({ id, data }) => (
  <FadeIn>
    <Card data={data} />
  </FadeIn>
));
```

### Interaction Observer Optimization

Use `threshold` and `triggerOnce` to control animation triggers:

```javascript
<FadeIn 
  threshold={0.3}  // Trigger when 30% visible
  triggerOnce={true} // Only animate once
>
  <Card />
</FadeIn>
```

### Throttling and Debouncing

For scroll-based or resize-based animations:

```javascript
const throttledHandler = useMemo(
  () => throttle(handleScroll, 16), // ~60fps
  []
);

useEffect(() => {
  window.addEventListener('scroll', throttledHandler);
  return () => window.removeEventListener('scroll', throttledHandler);
}, []);
```

### Will-Change CSS

Strategic use of `will-change` for animated elements:

```css
.animated-element {
  will-change: transform, opacity;
}
```

### Bundle Size Considerations

- Lottie animations stored as JSON (not embedded)
- Tree-shake unused animation variants
- Dynamic import for heavy animation libraries

---

## File Structure and Directory Layout

### Directory Organization

```
frontend/src/
├── animations/
│   ├── components/
│   │   ├── MilestonePath.jsx
│   │   ├── CountUp.jsx
│   │   ├── FadeIn.jsx
│   │   ├── Stagger.jsx
│   │   ├── LottiePlayer.jsx
│   │   └── PageTransition.jsx
│   ├── hooks/
│   │   ├── useCountUp.js
│   │   ├── useInView.js
│   │   ├── useReducedMotion.js
│   │   ├── usePageTransition.js
│   │   └── index.js
│   ├── config/
│   │   ├── timing.config.js
│   │   ├── keyframes.config.js
│   │   ├── variants.config.js
│   │   └── index.js
│   ├── utils/
│   │   ├── reducedMotion.js
│   │   ├── easing.js
│   │   ├── spring.js
│   │   └── index.js
│   ├── styles/
│   │   └── animations.css
│   └── index.js (barrel export)
├── pages/
│   ├── Home.jsx (updated)
│   ├── BrowseCampaigns.jsx (updated)
│   ├── UserDashboard.jsx (updated)
│   ├── CreateCampaign.jsx (updated)
│   ├── EditCampaign.jsx (updated)
│   ├── Login.jsx (updated)
│   ├── Register.jsx (updated)
│   ├── NotFound.jsx (updated)
│   └── ...other pages
└── ...other directories
```

### File Descriptions

**animations/components/MilestonePath.jsx**: SVG-based progress indicator with animated path drawing and milestone marker management

**animations/components/CountUp.jsx**: Numerical value animation with format customization and trigger conditions

**animations/components/FadeIn.jsx**: Entrance animation wrapper with intersection observer integration and variant support

**animations/components/Stagger.jsx**: Sequential animation container with child delay calculation and reverse animation support

**animations/components/LottiePlayer.jsx**: Lottie animation renderer with playback controls and reduced-motion awareness

**animations/components/PageTransition.jsx**: Page-level transition management with route detection and exit/enter coordination

**animations/hooks/useCountUp.js**: Number animation logic with format function application

**animations/hooks/useInView.js**: Intersection observer wrapper with animation trigger management

**animations/hooks/useReducedMotion.js**: Media query detection with preference state management

**animations/hooks/usePageTransition.js**: Page transition state management with lifecycle hooks

**animations/config/timing.config.js**: Duration constants, easing definitions, and delay standards

**animations/config/keyframes.config.js**: Predefined keyframe sequences and animation templates

**animations/config/variants.config.js**: Framer Motion variant definitions and reusable animation states

**animations/utils/reducedMotion.js**: Utility functions for accessibility and media query helpers

**animations/utils/easing.js**: Cubic-bezier definitions and easing presets

**animations/utils/spring.js**: Spring physics presets with stiffness/damping configurations

**animations/styles/animations.css**: Global animation styles, CSS keyframes, and animation utility classes

### Barrel Export Pattern

**animations/index.js** exports all public APIs:

```javascript
// Components
export { MilestonePath } from './components/MilestonePath';
export { CountUp } from './components/CountUp';
export { FadeIn } from './components/FadeIn';
export { Stagger } from './components/Stagger';
export { LottiePlayer } from './components/LottiePlayer';
export { PageTransition } from './components/PageTransition';

// Hooks
export { useCountUp, useInView, useReducedMotion, usePageTransition } from './hooks';

// Config
export { TIMING, KEYFRAMES, VARIANTS } from './config';

// Utils
export { prefersReducedMotion } from './utils/reducedMotion';
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Reduced Motion Compliance

For any animation component, when `prefers-reduced-motion: reduce` is active in the user's system settings, the component SHALL skip animation and immediately display the final state without any motion effects.

**Validates: Requirement 4 (Reduced-Motion Handling)**

### Property 2: Animation Timing Consistency

For any animation in the system, the actual duration of the animation SHALL be within ±50ms of the specified duration in the timing configuration.

**Validates: Requirement 2 (Animation Primitives and Timing Configuration)**

### Property 3: Stagger Sequential Timing

For any Stagger component with N children and a stagger delay of D milliseconds, the nth child SHALL animate with a delay of (n-1) × D milliseconds relative to the first child.

**Validates: Requirement 1.4 (Stagger Component)**

### Property 4: CountUp Value Accuracy

For any CountUp animation from value A to value B, the displayed value at any point in the animation SHALL be monotonically increasing (if A < B) or monotonically decreasing (if A > B).

**Validates: Requirement 1.2 (CountUp Component)**

### Property 5: Page Transition Integrity

For any page navigation, the PageTransition component SHALL complete its exit animation before the route changes, ensuring visual continuity and preventing layout shifts.

**Validates: Requirement 1.6 (PageTransition Component)**

### Property 6: GPU Acceleration for Performance

For any animation in the motion layer, only GPU-accelerated properties (transform, opacity) SHALL be animated, never CPU-intensive properties like width, height, or left/right positioning.

**Validates: Requirement 5 (Performance Optimization Patterns)**

### Property 7: Accessibility Maintained

For any page with animations enabled, the same page with animations disabled (via reduced-motion) SHALL remain fully functional and accessible with identical information hierarchy and interactive elements.

**Validates: Requirement 4 (Reduced-Motion Handling)**

### Property 8: Animation Trigger Determinism

For any animation component with an intersection observer trigger, the animation SHALL trigger at the exact threshold percentage specified, regardless of scroll speed or viewport size.

**Validates: Requirement 1.3 (FadeIn Component)**

---

## Testing Strategy

### Unit Tests
- Component rendering without crashes
- Props validation and edge cases
- Reduced-motion preference detection
- CountUp value accuracy
- Stagger delay calculations

### Integration Tests
- PageTransition with route changes
- Multiple animations on single page
- Animation trigger with scroll
- Accessibility verification

### Visual Regression Tests
- Animation frame consistency
- Motion blur patterns
- Final state accuracy
- Cross-browser compatibility

### Performance Tests
- Frame rate maintenance (60fps target)
- CPU/GPU utilization
- Bundle size impact
- Memory leak detection

---

## Dependencies and Setup

### Required Dependencies
- `framer-motion` (already installed v10.16.4)
- `gsap` (already installed v3.15.0)
- `react-intersection-observer` (already installed v9.5.2)
- `lottie-react` (needs installation: v2.4.0+)

### Installation Command
```bash
npm install lottie-react@2.4.0
```

### Peer Dependencies
- React 18.2.0+
- React DOM 18.2.0+

---

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

Graceful degradation for older browsers (animations skip, content displays immediately).

---

## Future Enhancements

- Gesture-based animations (swipe, pinch on mobile)
- Advanced spring physics presets
- Animation recording and playback system
- Performance monitoring dashboard
- Animation debugging tools
- Shared animation library with backend
