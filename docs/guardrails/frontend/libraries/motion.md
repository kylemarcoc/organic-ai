---
trigger: model_decision
description: "Motion guardrails: apply when planning, adding, or editing motion/react animations, LazyMotion, MotionConfig reducedMotion, AnimatePresence exit transitions, layout animations, or useMotionValue scroll/pointer motion."
---

# Motion (`motion/react`) Guardrails

## Scope and ownership

Motion (`motion` / `motion/react`) is an **optional** React animation guardrail—apply it only when a UI requires choreographed transitions, exit animations (`AnimatePresence`), shared-element `layoutId` transitions, or physics-driven gestures/scroll motion beyond what CSS transitions and Tailwind utilities handle cleanly. It owns `motion/react` imports, `<LazyMotion>` + `m.*` bundle-size discipline, `<MotionConfig reducedMotion="user">` setup, compositor-safe animation props, `<AnimatePresence>` keying and lifecycle, and zero-re-render `useMotionValue` patterns.

Non-overlapping rules live in sibling docs: [Performance](../engineering/performance.md) owns `INP <= 200 ms`, `CLS <= 0.1`, compositor-only properties, and bundle budgets; [Accessibility](../design/accessibility.md) owns `prefers-reduced-motion` and focus management; [UI Craft](../design/ui-craft.md) owns purposeful motion and avoiding decorative AI-slop animations; [Tailwind CSS](tailwind-css.md) owns CSS `motion-safe:` / `motion-reduce:` utilities for simple hover/focus transitions; and [React](react.md) owns pure rendering and stable keys.

## Guardrails

### Do

- **Import from `motion/react` and keep bundle size bounded with `<LazyMotion>` + `m.*`:** install `motion` and import from `'motion/react'` in new React apps (preserve `'framer-motion'` only when extending an existing repo that already depends on it); wrap the app root in `<LazyMotion features={domAnimation} strict>` (upgrading to `domMax` or async feature loading only when drag or layout animations are genuinely needed) and use lightweight `m.*` components instead of heavyweight `motion.*`.
- **Honor `prefers-reduced-motion` globally with `<MotionConfig>`:** wrap the application root in `<MotionConfig reducedMotion="user">` so transform and layout animations automatically fall back to non-disorienting opacity/instant transitions when the user requests reduced motion ([Accessibility](../design/accessibility.md#do)).
- **Animate compositor-friendly properties only:** animate `opacity`, `x`/`y`, `scale`, and `rotate` rather than layout-triggering CSS properties (`width`, `height`, `top`, `left`, `margin`, `padding`); use `layout` / `layoutId` sparingly inside `<LayoutGroup>` for deliberate shared-element transitions without distorting sibling text or images ([Performance](../engineering/performance.md#do)).
- **Keep `<AnimatePresence>` children direct and stably keyed:** give every conditionally rendered direct child of `<AnimatePresence>` a unique, stable `key` (never an array index), set `initial={false}` when initial mount animations would flash settled UI, and choose `mode="wait"` or `mode="popLayout"` intentionally so exiting elements never cause layout jumps.
- **Drive continuous scroll or pointer animations with `MotionValue`s, not React state:** use `useMotionValue`, `useScroll`, `useTransform`, and `useSpring` so frame-by-frame updates bypass React re-renders and keep `INP <= 200 ms`.
- **Keep durations crisp and purposeful:** prefer short, interruptible transitions (`~150–250 ms` or tuned springs) that reinforce spatial hierarchy and never block user input.

### Don't

- **Never install `framer-motion` in new projects** or import full `motion.*` components inside a `<LazyMotion strict>` tree (which throws in strict mode or defeats code splitting).
- **Never omit `<MotionConfig reducedMotion="user">`** or ignore `useReducedMotion()` when driving custom imperative/scroll animations.
- **Never animate `height: 'auto'`, `width`, `top`, `left`, or `margin`** on hot interactive paths when `transform`/`opacity` or CSS grid/clip transitions suffice.
- **Never store scroll offsets, pointer coordinates, or animation frames in `useState`**, which triggers 60–120 React re-renders per second.
- **Never add unrequested decorative entrance animations, continuous bounce/pulse loops, or slow blocking transitions** on functional product screens ([UI Craft](../design/ui-craft.md#dont)).

## Minimal patterns

### App-root `<LazyMotion>` + `<MotionConfig>` and keyed `<AnimatePresence>` transition

```tsx
import type { ReactNode } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import * as m from 'motion/react-m';

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export function StepPanel({ stepKey, children }: { stepKey: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.section
        key={stepKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {children}
      </m.section>
    </AnimatePresence>
  );
}
```

## Verification and references

- Verify `vite build` output confirms `<LazyMotion>` keeps animation chunks lean, toggle `prefers-reduced-motion: reduce` in Chrome DevTools Rendering to confirm `<MotionConfig reducedMotion="user">` disables spatial motion cleanly, and profile interactive transitions in a production build (`INP <= 200 ms`, no forced layout thrashing) ([Performance](../engineering/performance.md)).
- Sibling references: [Performance](../engineering/performance.md), [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Tailwind CSS](tailwind-css.md), [React](react.md).
- Maintainer docs: [Motion for React Docs](https://motion.dev/docs/react-quick-start), [Reduce Bundle Size (`LazyMotion`)](https://motion.dev/docs/react-reduce-bundle-size), [Accessibility (`MotionConfig`)](https://motion.dev/docs/react-accessibility), [`AnimatePresence`](https://motion.dev/docs/react-animate-presence).
