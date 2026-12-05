---
trigger: model_decision
description: "Accessibility guardrails for React JSX/TSX UI: WCAG 2.2 AA landmarks, semantic controls, keyboard focus, dialog lifecycles, and live regions."
---

# React Accessibility Guardrails

## Scope and ownership

Accessibility owns preventive browser and React defaults targeting **WCAG 2.2 Level AA**: document landmarks, ordered headings, semantic controls, accessible names, keyboard/focus lifecycles, persistent live regions, contrast/target-size thresholds, and ARIA restraint.

Adjacent: [UI Craft](ui-craft.md), [Base UI](../libraries/base-ui.md), [React Hook Form](../libraries/react-hook-form.md), [Tailwind CSS](../libraries/tailwind-css.md), [Internationalization (i18n)](i18n.md), [Performance](../engineering/performance.md), [Testing](../engineering/testing.md).

## Guardrails

### Do

- **Use semantic HTML, landmarks, and ordered headings:** `<button type="button">` for actions (`type="submit"` in forms), `<a href>` for navigation, `<header>`/`<nav>`/`<main>`/`<footer>`, logical `<h1>`–`<h6>` without skipping levels for visual sizing, and `<table>` with `<thead>`/`<th scope>` for tabular data.
- **Give every interactive control and informative image an accurate accessible name:** pair visible `<label htmlFor>` with inputs ([React Hook Form](../libraries/react-hook-form.md)), add `aria-label` to icon-only buttons (`aria-hidden="true"` on decorative SVGs), include visible label text in `aria-label` (WCAG 2.5.3 Label in Name), and write meaningful `alt` (`alt=""` for decorative images).
- **Preserve keyboard order, `forced-colors` visibility, and unobscured focus:** align DOM and visual Tab order, apply high-contrast `focus-visible:` outlines (preserve Windows High Contrast / `forced-colors` via CSS `outline` or `outline-transparent`; [Tailwind CSS](../libraries/tailwind-css.md)), offset sticky headers with `scroll-mt-*`, and follow ARIA APG keyboard contracts or headless primitives for composite widgets.
- **Manage modal and overlay focus lifecycles completely:** prefer `@base-ui/react/dialog` ([Base UI](../libraries/base-ui.md)) or native `<dialog>.showModal()` (guarding `dialog.open`, syncing `onCancel`/`onClose` with React state, and checking `opener.isConnected` before restoring focus); set meaningful initial focus inside, wrap `Tab`/`Shift+Tab`, support `Escape` and a visible close control, keep background `inert`, and restore focus to the trigger (or fallback if removed) on close.
- **Announce dynamic status updates without stealing focus:** keep `role="status"` / `aria-live="polite"` containers mounted persistently before updating text (reserve `role="alert"` for urgent or form-level errors).
- **Meet WCAG 2.2 AA visual and pointer thresholds:** keep text contrast `>= 4.5:1` (`>= 3:1` for large text, UI components, and focus indicators), never convey state or errors by color or an unlabeled icon alone, keep pointer targets `>= 24x24` CSS px (`44x44` / `size-11` for primary touch controls), and honor `prefers-reduced-motion` ([Performance](../engineering/performance.md)).
- **Use ARIA sparingly and keep states synchronized:** apply ARIA only when native HTML cannot express semantics, keeping `aria-expanded`, `aria-controls`, `aria-current="page"`, and `aria-pressed` synced with rendered state.

### Don't

- **Never attach `onClick` to `<div>` or `<span>`** instead of `<button>` or `<a href>`, or omit `type="button"` on non-submit form buttons.
- **Never use `placeholder` as a field label**, use positive `tabIndex` (`tabIndex={1}`), or strip focus outlines without a visible `focus-visible:` replacement.
- **Never trap keyboard users in overlays without Escape/close exit, leave background controls tabbable behind a modal, or drop focus to `document.body`** on dialog close or item deletion (move focus deterministically: next sibling -> previous sibling -> heading or empty-state CTA).
- **Never conditionally mount `role="status"` / `aria-live="polite"` only when a message appears**, or steal focus on passive background updates.
- **Never place `aria-hidden="true"` on a focusable element** or ancestor containing focusable controls, or add partial APG widget roles (`role="tablist"`, `role="menu"`, `role="dialog"`) without their full keyboard contract.

## Minimal patterns

### Touch-sized icon button, persistent polite live region, and urgent alert

```tsx
export function ActionWithStatus({
  onAction,
  statusMessage,
  errorMessage,
}: {
  onAction: () => void;
  statusMessage: string;
  errorMessage?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label="Refresh items"
        onClick={onAction}
        className="inline-flex size-11 scroll-mt-16 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
          <path d="M4 10h12v1.5H4V10z" />
        </svg>
      </button>
      {/* Keep polite live region mounted before statusMessage updates so screen readers announce transitions. */}
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {statusMessage}
      </p>
      {errorMessage ? <p role="alert" className="text-sm text-red-700">{errorMessage}</p> : null}
    </div>
  );
}
```

## Verification and references

- Complete affected user flows with keyboard only (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), verifying Tab order, visible unobscured focus, and focus restoration on close/delete.
- Run Playwright + `@axe-core/playwright` scans across interactive states (plus optional `eslint-plugin-jsx-a11y` static checks).
- Docs: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/), [Playwright Accessibility Testing](https://playwright.dev/docs/accessibility-testing).
