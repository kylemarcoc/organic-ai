---
trigger: model_decision
description: "Optional Motion (motion/react) guardrails: LazyMotion + m.*, MotionConfig reducedMotion, useReducedMotion, compositor properties, AnimatePresence keys, and MotionValue scroll."
---

# Motion (`motion/react`) Guardrails

## Scope and ownership

Motion (`motion` / `motion/react`) is an **optional** React animation guardrail—apply only for choreographed transitions, `AnimatePresence` exits, `layoutId` shared elements, or gesture/scroll physics beyond CSS/Tailwind. It owns `motion/react` imports, `<LazyMotion>` + `m.*` bundle discipline, `<MotionConfig reducedMotion="user">` + `useReducedMotion()`, compositor-safe props, `<AnimatePresence>` keying, and `MotionValue` updates.

Adjacent: [Performance](../engineering/performance.md), [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Tailwind CSS](tailwind-css.md), [React](react.md).

## Guardrails

### Do

- **Import `'motion/react'` with `<LazyMotion features={domAnimation} strict>` + `m.*`:** preserve `'framer-motion'` only in existing dependents; upgrade to `domMax` or async feature loading only when drag or layout animations are required.
- **Honor `prefers-reduced-motion` globally and imperatively:** wrap root in `<MotionConfig reducedMotion="user">` AND read `useReducedMotion()` for imperative, scroll, or pointer-driven animations ([Accessibility](../design/accessibility.md#do)).
- **Animate compositor properties (`opacity`, `x`/`y`, `scale`, `rotate`) or deliberate `layout`/`layoutId`:** isolate shared-element `layoutId` inside `<LayoutGroup>` without distorting sibling text or images ([Performance](../engineering/performance.md#do)).
- **Keep `<AnimatePresence>` children direct with unique stable keys:** never use array indices; set `initial={false}` to prevent initial mount flashes and pick `mode="wait"` or `mode="popLayout"` intentionally.
- **Drive scroll/pointer motion with `MotionValue`s and keep UI transitions crisp (`~150–250 ms`):** use `useMotionValue`, `useScroll`, `useTransform`, and `useSpring` to bypass React re-renders (`INP <= 200 ms`).

### Don't

- **Never install `framer-motion` in new apps** or import full `motion.*` inside `<LazyMotion strict>`.
- **Never animate `width`, `height` (including `height: 'auto'`), `top`, `left`, `margin`, or `padding` on hot interactive paths**—use `transform`/`opacity` or `layout` ([Performance](../engineering/performance.md#dont)).
- **Never store scroll offsets, pointer coordinates, or frame ticks in `useState`**, or add unrequested decorative entrance animations, continuous bounce/pulse loops, or slow blocking transitions ([UI Craft](../design/ui-craft.md#dont)).

## Minimal patterns

### App-root `<LazyMotion>` + `<MotionConfig>` and keyed `<AnimatePresence>`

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
      <m.section key={stepKey} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
        {children}
      </m.section>
    </AnimatePresence>
  );
}
```

## Verification and references

- Verify `vite build` splits lean animation chunks via `<LazyMotion>` and profile production transitions (`INP <= 200 ms`, no forced layout thrashing; [Performance](../engineering/performance.md)).
- Toggle `prefers-reduced-motion: reduce` in DevTools Rendering to confirm `<MotionConfig reducedMotion="user">` and `useReducedMotion()` disable spatial motion cleanly.
- Docs: [Motion for React Docs](https://motion.dev/docs/react-quick-start), [Reduce Bundle Size (`LazyMotion`)](https://motion.dev/docs/react-reduce-bundle-size), [Accessibility (`MotionConfig`)](https://motion.dev/docs/react-accessibility).
