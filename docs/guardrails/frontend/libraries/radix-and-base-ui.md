---
trigger: model_decision
description: "Radix UI & Base UI guardrails: apply when building or styling dialogs, popovers, dropdown menus, selects, comboboxes, tabs, tooltips, or switches with radix-ui, @radix-ui/react-*, or @base-ui/react."
---

# Radix UI & Base UI Guardrails

## Scope and ownership

Radix UI (`radix-ui` unified package, or existing `@radix-ui/react-*` packages) and Base UI (`@base-ui/react`) provide unstyled, WAI-ARIA-compliant headless primitives for composite interactive widgets (dialogs, alert dialogs, popovers, dropdown/context menus, selects, comboboxes, tabs, tooltips, accordions, switches, and radio groups). This guardrail owns single-family primitive discipline, React 19 `ref` and `asChild`/`render` composition, required accessibility sub-parts and portal layering, controlled/uncontrolled state and `react-hook-form` `<Controller>` wiring, and Tailwind v4 data-attribute styling hooks.

Non-overlapping rules live in sibling docs: [Accessibility](../design/accessibility.md) owns WCAG 2.2 AA contrast, target size, semantic HTML, focus visibility, and APG rules; [UI Craft](../design/ui-craft.md) owns visual hierarchy, spacing rhythm, and consistent surface/size scales; [Tailwind CSS](tailwind-css.md) owns `@theme` tokens, utility styling, `focus-visible:`, and `motion-reduce:`; [React Hook Form](react-hook-form.md) owns form validation, dirty state, and error wiring (`useId()`, `aria-invalid`, `aria-describedby`); [React](react.md) owns pure rendering and React 19 `ref` as prop; and [Testing](../engineering/testing.md) owns accessible role/label queries and `userEvent` interaction testing.

## Guardrails

### Do

- **Standardize on one headless primitive family per repository:** prefer the unified `radix-ui` package (or preserve existing `@radix-ui/react-*` packages) or `@base-ui/react`—and adopt shadcn/ui wrappers backed by one of those families rather than mixing both Radix and Base UI for overlapping widgets in the same app.
- **Compose triggers cleanly with `asChild` (Radix) or `render` (Base UI) and React 19 `ref` forwarding:** pass custom buttons or links via `asChild` (Radix) or `render={<Button />}` (Base UI) so only a single interactive DOM element renders, and ensure every custom wrapper accepts `ref` as a prop (React 19) and forwards remaining props (`{...props}`) without swallowing event handlers or `aria-*` attributes.
- **Render every required accessibility sub-part and portal overlays cleanly:** always include `<Dialog.Title>` (visually hidden with `sr-only` if design omits a visible heading) and `<Dialog.Description>` (or explicit `aria-describedby={undefined}` when genuinely unneeded) inside dialogs and sheets; render overlays (`Dialog`, `Popover`, `DropdownMenu`, `Select`, `Tooltip`) inside a `<Portal>` so parent `overflow-hidden` or stacking contexts never clip them.
- **Wire non-native form primitives through React Hook Form `<Controller>`:** connect `Select`, `Checkbox`, `Switch`, `RadioGroup`, and `Combobox` primitives via `<Controller>` (`value`/`checked`, `onValueChange`/`onCheckedChange`, `onBlur`, `ref`) and pair them with a visible `<label>` (or `aria-labelledby`), `aria-invalid`, and `aria-describedby` ([React Hook Form](react-hook-form.md#do)).
- **Style open, closed, disabled, and highlighted states via primitive data attributes and Tailwind v4:** target `data-[state=open]:` / `data-[state=closed]:` (Radix) or `data-[open]:` / `data-[starting-style]:` / `data-[ending-style]:` (Base UI), `data-[highlighted]:`, and `data-[disabled]:`, preserving visible `focus-visible:` outlines and `motion-reduce:` transitions ([Tailwind CSS](tailwind-css.md#do)).
- **Keep controlled vs. uncontrolled usage consistent:** choose either uncontrolled (`defaultOpen`/`defaultValue`) or fully controlled (`open` + `onOpenChange` / `value` + `onValueChange`) for the lifetime of a primitive instance.

### Don't

- **Never nest interactive elements inside triggers** (e.g. `<Dialog.Trigger><button>...</button></Dialog.Trigger>` without `asChild` or `render`), which produces invalid `<button><button>` markup and broken keyboard activation.
- **Never omit `<Dialog.Title>`** or suppress accessibility warnings by stripping required `aria-*` props from primitive parts.
- **Never pass `register()` from React Hook Form directly onto custom Radix/Base UI triggers** that do not expose a native `<input>` value/change contract—use `<Controller>` instead.
- **Never apply `asChild` to a component that drops `ref`, spreads props incorrectly, or returns a React Fragment**, which breaks focus restoration, positioning, and trigger click handlers.
- **Never break modal focus trapping or leave background `pointer-events: none` stuck** by unmounting a controlled overlay before closing cleanly or overriding internal modal `inert` behavior.
- **Never hand-roll complex menus, comboboxes, popovers, or custom `<select>` widgets with raw `<div>`s** when the app already has a vetted headless primitive library installed ([Accessibility](../design/accessibility.md#dont)).

## Minimal patterns

### Accessible modal dialog wrapper (`radix-ui` + Tailwind v4)

```tsx
import type { ReactNode } from 'react';
import { Dialog } from 'radix-ui';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  trigger?: ReactNode;
  children: ReactNode;
}

export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  trigger,
  children,
}: ModalDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/50 motion-safe:transition-opacity" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white p-6 shadow-xl focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-lg font-semibold text-slate-900">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Close dialog"
              className="inline-flex size-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <X aria-hidden="true" className="size-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mt-1 text-sm text-slate-600">
            {description}
          </Dialog.Description>
          <div className="mt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

### React Hook Form `<Controller>` with a Radix `Select`

```tsx
import { useId } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { Select } from 'radix-ui';

interface BillingFormValues {
  currency: 'USD' | 'EUR' | 'GBP';
}

export function CurrencySelectField({ control }: { control: Control<BillingFormValues> }) {
  const triggerId = useId();
  const errorId = useId();

  return (
    <Controller
      name="currency"
      control={control}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={triggerId} className="text-sm font-medium text-slate-900">
            Currency
          </label>
          <Select.Root value={field.value} onValueChange={field.onChange}>
            <Select.Trigger
              id={triggerId}
              ref={field.ref}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.error ? errorId : undefined}
              className="inline-flex h-10 items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Select.Value placeholder="Select currency" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="z-50 rounded-md border border-slate-200 bg-white p-1 shadow-lg">
                <Select.Viewport>
                  {(['USD', 'EUR', 'GBP'] as const).map((code) => (
                    <Select.Item
                      key={code}
                      value={code}
                      className="cursor-default rounded px-2.5 py-1.5 text-sm outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-900"
                    >
                      <Select.ItemText>{code}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
          {fieldState.error ? (
            <p id={errorId} role="alert" className="text-xs text-red-700">
              {fieldState.error.message}
            </p>
          ) : null}
        </div>
      )}
    />
  );
}
```

## Verification and references

- Test every composite widget with keyboard-only navigation (`Tab`, `Shift+Tab`, `Arrow` keys, `Enter`/`Space`, `Escape`), verify focus returns to the trigger on close, verify overlays are not clipped inside `overflow-hidden` ancestors, and query controls by accessible role/name in component tests ([Testing](../engineering/testing.md), [Accessibility](../design/accessibility.md)).
- Sibling references: [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Tailwind CSS](tailwind-css.md), [React Hook Form](react-hook-form.md), [React](react.md), [Lucide React](lucide-react.md), [Testing](../engineering/testing.md).
- Maintainer docs: [Radix Primitives Docs](https://www.radix-ui.com/primitives/docs/overview/introduction), [Radix Composition (`asChild`)](https://www.radix-ui.com/primitives/docs/guides/composition), [Base UI Docs](https://base-ui.com/react/overview/quick-start).
