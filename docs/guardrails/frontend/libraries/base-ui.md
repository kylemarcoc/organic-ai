---
trigger: model_decision
description: "Base UI (@base-ui/react) guardrails: subpath imports, render/ref composition, Dialog/Portal isolation, React Hook Form Controller wiring, and data-* styling."
---

# Base UI Guardrails

## Scope and ownership

Base UI (`@base-ui/react`) owns headless WAI-ARIA composite primitives (directly or via optional `shadcn/ui` Base UI wrappers): `@base-ui/react/*` subpaths, `render` + React 19 `ref` composition, required sub-parts, `isolate` portal stacking, `<Controller>` wiring, and `data-*` state/transition hooks.

Adjacent: [Accessibility](../design/accessibility.md), [Tailwind CSS](tailwind-css.md), [React Hook Form](react-hook-form.md), [React](react.md), [UI Craft](../design/ui-craft.md), [Testing](../engineering/testing.md).

## Guardrails

### Do

- **Standardize on `@base-ui/react/*` subpath imports:** use `@base-ui/react/dialog`, `@base-ui/react/select`, etc., keeping one primitive family per repo and installing only needed `shadcn/ui` Base UI wrappers.
- **Compose custom elements with `render` and React 19 `ref` forwarding:** pass `render={<Button />}` (or `(props, state) => ...`) so one interactive DOM element renders, accepting `ref` as a prop and forwarding `{...props}` without swallowing handlers or `aria-*` attributes.
- **Include required accessibility sub-parts and isolate portals:** always render `<Dialog.Title>` (`sr-only` if visually hidden) and `<Dialog.Description>` when helpful; wrap overlays (`Dialog`, `Popover`, `Menu`, `Select`, `Tooltip`, `Combobox`) in `<Portal>` with `isolate` (`isolation: isolate`) on `#root`.
- **Wire non-native primitives via React Hook Form `<Controller>`:** bind `Select`, `Checkbox`, `Switch`, `RadioGroup`, `Combobox`, and `NumberField` using `value`/`checked`, `onValueChange`/`onCheckedChange`, `onBlur`, `ref`, visible `<label>` (or `aria-labelledby`), `aria-invalid`, and `aria-describedby` ([React Hook Form](react-hook-form.md#do)).
- **Style states via Base UI `data-*` attributes and Tailwind v4:** target `data-open:`/`data-closed:`, `data-starting-style:`/`data-ending-style:`, `data-highlighted:`, and `data-disabled:`, using `outline-hidden focus-visible:outline-2` (preserving `forced-colors`) and `motion-reduce:` ([Tailwind CSS](tailwind-css.md#do)).
- **Keep controlled vs. uncontrolled mode consistent:** commit to either `defaultOpen`/`defaultValue` or `open`+`onOpenChange` / `value`+`onValueChange` for an instance's lifetime.

### Don't

- **Never nest interactive elements inside triggers** (`<Dialog.Trigger><button>...</button></Dialog.Trigger>` without `render`) or pass a `render` component that drops `ref`/props or returns a `Fragment`.
- **Never omit `<Dialog.Title>`** or strip `aria-*` props from Base UI or `shadcn/ui` wrappers.
- **Never pass RHF `register()` directly onto custom Base UI triggers** lacking a native `<input>` contract.
- **Never unmount controlled overlays abruptly** while transitions or scroll-lock/`inert` cleanup are running, or hand-roll custom menus/comboboxes/selects with `<div>`s ([Accessibility](../design/accessibility.md#dont)).

## Minimal patterns

### Modal dialog (`@base-ui/react/dialog` + Tailwind v4)

```tsx
import type { ReactElement, ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';

export function ModalDialog({ open, onOpenChange, title, description, trigger, children }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; trigger?: ReactElement; children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <Dialog.Trigger render={trigger} /> : null}
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-slate-950/50 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 flex w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-lg border border-slate-200 bg-white p-6 shadow-xl outline-hidden focus-visible:outline-2 focus-visible:outline-indigo-600 transition-[opacity,scale] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 motion-reduce:transition-none">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-lg font-semibold text-slate-900">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close dialog" className="inline-flex size-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-sm text-slate-600">{description}</Dialog.Description>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
```

### React Hook Form `<Controller>` + Base UI `Select`

```tsx
import { useId } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { Select } from '@base-ui/react/select';

export function CurrencySelectField({ control }: { control: Control<{ currency: 'USD' | 'EUR' | 'GBP' }> }) {
  const triggerId = useId();
  const errorId = useId();
  return (
    <Controller name="currency" control={control} render={({ field, fieldState }) => (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={triggerId} className="text-sm font-medium text-slate-900">Currency</label>
        <Select.Root value={field.value} onValueChange={(v) => { if (v !== null) field.onChange(v); }}>
          <Select.Trigger id={triggerId} ref={field.ref} onBlur={field.onBlur} aria-invalid={fieldState.invalid} aria-describedby={fieldState.error ? errorId : undefined} className="inline-flex min-h-10 items-center justify-between rounded-md border border-slate-300 bg-white px-3 text-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
            <Select.Value placeholder="Select currency" />
          </Select.Trigger>
          <Select.Portal><Select.Positioner sideOffset={4}><Select.Popup className="rounded-md border border-slate-200 bg-white p-1 shadow-lg">
            <Select.List>{(['USD', 'EUR', 'GBP'] as const).map((code) => (
              <Select.Item key={code} value={code} className="cursor-default rounded px-2.5 py-1.5 text-sm outline-hidden focus-visible:outline-2 focus-visible:outline-indigo-600 data-highlighted:bg-indigo-50 data-highlighted:text-indigo-900">
                <Select.ItemText>{code}</Select.ItemText>
              </Select.Item>
            ))}</Select.List>
          </Select.Popup></Select.Positioner></Select.Portal>
        </Select.Root>
        {fieldState.error ? <p id={errorId} role="alert" className="text-xs text-red-700">{fieldState.error.message}</p> : null}
      </div>
    )} />
  );
}
```

## Verification and references

- Test composite widgets with keyboard navigation (`Tab`, `Shift+Tab`, `Arrow`, `Enter`/`Space`, `Escape`), verifying focus returns to the trigger, `<Portal>` avoids ancestor `overflow-hidden` clipping while `isolate` prevents local `z-index` stacking bleed, and controls resolve by accessible role/name ([Testing](../engineering/testing.md)).
- Docs: [Base UI Quick Start](https://base-ui.com/react/overview/quick-start), [Base UI Composition](https://base-ui.com/react/handbook/composition), [Base UI Animation](https://base-ui.com/react/handbook/animation).
