---
trigger: model_decision
description: "Base UI guardrails: apply when planning, building, or styling dialogs, popovers, menus, selects, comboboxes, tabs, tooltips, switches, or shadcn/ui Base UI components with @base-ui/react."
---

# Base UI Guardrails

## Scope and ownership

Base UI (`@base-ui/react`) provides unstyled, WAI-ARIA-compliant headless primitives for composite interactive widgets (dialogs, alert dialogs, popovers, menus, selects, comboboxes, tabs, tooltips, accordions, switches, radio groups, and number fields)—used directly or through optional `shadcn/ui` wrappers (which default to Base UI). This guardrail owns `@base-ui/react` subpath discipline, `render` prop and React 19 `ref` composition, required accessibility sub-parts and `isolation: isolate` portal stacking, controlled/uncontrolled state and `react-hook-form` `<Controller>` wiring, and Tailwind v4 data-attribute state and transition hooks.

Non-overlapping rules live in sibling docs: [Accessibility](../design/accessibility.md) owns WCAG 2.2 AA contrast, target size, semantic HTML, focus visibility, and APG rules; [UI Craft](../design/ui-craft.md) owns visual hierarchy, spacing rhythm, and consistent surface/size scales; [Tailwind CSS](tailwind-css.md) owns `@theme` tokens, utility styling, `focus-visible:`, and `motion-reduce:`; [React Hook Form](react-hook-form.md) owns form validation, dirty state, and error wiring (`useId()`, `aria-invalid`, `aria-describedby`); [React](react.md) owns pure rendering and React 19 `ref` as prop; and [Testing](../engineering/testing.md) owns accessible role/label queries and `userEvent` interaction testing.

## Guardrails

### Do

- **Standardize on `@base-ui/react` subpath imports (directly or via optional `shadcn/ui`):** import component subpaths (e.g., `@base-ui/react/dialog`, `@base-ui/react/select`) and keep one headless primitive family per repository. When using `shadcn/ui`, add only the components the app actually needs and preserve their underlying Base UI `ref` and accessibility props when customizing.
- **Compose custom elements with the `render` prop and React 19 `ref` forwarding:** pass custom buttons or links via `render={<Button />}` (or `(props, state) => ...`) so only a single interactive DOM element renders, and ensure every custom wrapper accepts `ref` as a prop (React 19) and forwards remaining props (`{...props}`) without swallowing event handlers or `aria-*` attributes.
- **Render required accessibility sub-parts and isolate portal stacking:** always include `<Dialog.Title>` (visually hidden with `sr-only` if design omits a visible heading) and `<Dialog.Description>` when supplementary context helps; render overlays (`Dialog`, `Popover`, `Menu`, `Select`, `Tooltip`, `Combobox`) inside a `<Portal>` and set `isolation: isolate` (`isolate` in Tailwind) on the app root container (`#root`) so portaled popups always stack above app content without `z-index` conflicts.
- **Wire non-native form primitives through React Hook Form `<Controller>`:** connect `Select`, `Checkbox`, `Switch`, `RadioGroup`, `Combobox`, and `NumberField` primitives via `<Controller>` (`value`/`checked`, `onValueChange`/`onCheckedChange`, `onBlur`, `ref`) and pair them with a visible `<label>` (or `aria-labelledby`), `aria-invalid`, and `aria-describedby` ([React Hook Form](react-hook-form.md#do)).
- **Style open, highlighted, disabled, and enter/exit transition states via Base UI data attributes and Tailwind v4:** target `data-open:` / `data-closed:`, `data-starting-style:` / `data-ending-style:` (for interruptible CSS enter/exit transitions), `data-highlighted:`, and `data-disabled:`, preserving visible `focus-visible:` outlines and `motion-reduce:` transitions ([Tailwind CSS](tailwind-css.md#do)).
- **Keep controlled vs. uncontrolled usage consistent:** choose either uncontrolled (`defaultOpen`/`defaultValue`) or fully controlled (`open` + `onOpenChange` / `value` + `onValueChange`) for the lifetime of a primitive instance.

### Don't

- **Never nest interactive elements inside triggers** (e.g., `<Dialog.Trigger><button>...</button></Dialog.Trigger>` without `render`), which produces invalid `<button><button>` markup and broken keyboard activation.
- **Never omit `<Dialog.Title>`** or strip required `aria-*` props from primitive parts or `shadcn/ui` wrappers.
- **Never pass `register()` from React Hook Form directly onto custom Base UI triggers** that do not expose a native `<input>` value/change contract—use `<Controller>` instead.
- **Never pass a component to `render` that drops `ref`, drops/overwrites props, or returns a React Fragment**, which breaks focus restoration, positioning, and trigger click handlers.
- **Never break modal focus trapping or unmount controlled overlays abruptly** while transitions or scroll-lock/inert cleanup are in flight.
- **Never hand-roll complex menus, comboboxes, popovers, or custom `<select>` widgets with raw `<div>`s** when `@base-ui/react` already provides the accessible primitive ([Accessibility](../design/accessibility.md#dont)).

## Minimal patterns

### Accessible modal dialog wrapper (`@base-ui/react/dialog` + Tailwind v4)

```tsx
import type { ReactElement, ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  trigger?: ReactElement;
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
      {trigger ? <Dialog.Trigger render={trigger} /> : null}
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-slate-950/50 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-200 bg-white p-6 shadow-xl transition-[opacity,scale] duration-150 focus:outline-none data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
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
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

### React Hook Form `<Controller>` with Base UI `Select`

```tsx
import { useId } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { Select } from '@base-ui/react/select';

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
          <Select.Root
            value={field.value}
            onValueChange={(value) => {
              if (value !== null) {
                field.onChange(value);
              }
            }}
          >
            <Select.Trigger
              id={triggerId}
              ref={field.ref}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.error ? errorId : undefined}
              className="inline-flex min-h-10 items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Select.Value placeholder="Select currency" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner sideOffset={4}>
                <Select.Popup className="rounded-md border border-slate-200 bg-white p-1 shadow-lg">
                  <Select.List>
                    {(['USD', 'EUR', 'GBP'] as const).map((code) => (
                      <Select.Item
                        key={code}
                        value={code}
                        className="cursor-default rounded px-2.5 py-1.5 text-sm outline-none data-highlighted:bg-indigo-50 data-highlighted:text-indigo-900"
                      >
                        <Select.ItemText>{code}</Select.ItemText>
                      </Select.Item>
                    ))}
                  </Select.List>
                </Select.Popup>
              </Select.Positioner>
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

- Test every composite widget with keyboard-only navigation (`Tab`, `Shift+Tab`, `Arrow` keys, `Enter`/`Space`, `Escape`), verify focus returns to the trigger on close, verify overlays are not clipped inside `overflow-hidden` ancestors or hidden beneath local `z-index` contexts (`isolate` on `#root`), and query controls by accessible role/name in component tests ([Testing](../engineering/testing.md), [Accessibility](../design/accessibility.md)).
- Sibling references: [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Tailwind CSS](tailwind-css.md), [React Hook Form](react-hook-form.md), [React](react.md), [Lucide React](lucide-react.md), [Testing](../engineering/testing.md).
- Maintainer docs: [Base UI Quick Start](https://base-ui.com/react/overview/quick-start), [Base UI Composition](https://base-ui.com/react/handbook/composition), [Base UI Animation](https://base-ui.com/react/handbook/animation), [shadcn/ui Docs](https://ui.shadcn.com/docs).
