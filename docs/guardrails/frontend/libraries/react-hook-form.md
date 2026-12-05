---
trigger: model_decision
description: "React Hook Form guardrails: typed defaultValues, register vs. Controller, useFieldArray keys, zodResolver, accessible errors, and submit guards."
---

# React Hook Form Guardrails

## Scope and ownership

React Hook Form (`react-hook-form`) owns **unsaved form drafts, field registration, dirty/touched tracking, validation wiring, and submission state**. Server records, schemas, and custom headless primitives belong to adjacent guardrails.

Adjacent: [Zod](../../shared/zod.md), [Base UI](base-ui.md), [Accessibility](../design/accessibility.md), [Error Handling](../engineering/error-handling.md), [TanStack Query](tanstack-query.md), [RTK Query](rtk-query.md).

## Guardrails

### Do

- **Supply complete, typed `defaultValues`:** initialize every field explicitly so `isDirty` and `reset` stay predictable.
- **Protect dirty edits on server refetches:** reset only when `!isDirty` or set `resetOptions: { keepDirtyValues: true }`.
- **Match registration to control type:** use `register` for native inputs (including `<input type="checkbox">`), `<Controller>`/`useController` for custom or [Base UI](base-ui.md#do) primitives, and `useFieldArray`'s `field.id` as list `key` (never array `index`).
- **Scope reactive subscriptions and validation `mode`:** read fields with `useWatch`/`useFormState` in child components instead of root `watch()`, and keep default `onSubmit` -> `onChange` re-validation on large forms.
- **Validate with [Zod](../../shared/zod.md) (`zodResolver`) and respect server authority:** align `@hookform/resolvers` with your Zod major release, pass `useForm<FormInput, unknown, FormOutput>` when `.default()`/`.transform()` alters types, and map server rejections with `setError` while preserving user drafts (`root` errors clear on the next valid `handleSubmit`).
- **Guard concurrent submits and wire accessible IDs:** disable/guard submit during `formState.isSubmitting` or `mutation.isPending`, and link field errors with `useId()` (`htmlFor`, `aria-invalid`, `aria-describedby`).

### Don't

- **Never use deprecated React Hook Form exports** (`FormStateSubscribe`, `FormStateSubscribeProps`, `NestedValue`)—use `FormState`, `FormStateProps`, and plain typed objects/arrays.
- **Never omit `defaultValues` and rely on `undefined` -> string transitions.**
- **Never swallow submit errors in an empty `catch {}`** ([Error Handling](../engineering/error-handling.md#dont)).
- **Never mirror active form drafts in `useState`, [Zustand](zustand.md), or [Redux Toolkit](redux-toolkit.md)**; clear any intentionally persisted drafts on logout or account switch.

## Minimal patterns

### Typed `useForm`, `zodResolver`, native `register`, and server `setError`

```tsx
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AppError } from '../errors/appError';
import { profileFormSchema, type ProfileFormValues } from '../schemas/profileSchema';

export function ProfileForm({ initialValues, onSave }: {
  initialValues: ProfileFormValues;
  onSave: (values: ProfileFormValues) => Promise<void>;
}) {
  const nameId = useId();
  const nameErrId = `${nameId}-error`;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<ProfileFormValues>({ defaultValues: initialValues, resolver: zodResolver(profileFormSchema) });

  const onValid = async (values: ProfileFormValues) => {
    try {
      await onSave(values);
    } catch (error) {
      const message = error instanceof AppError ? error.message : 'Unable to save profile.';
      setError('root.serverError', { type: 'server', message });
    }
  };

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate>
      <label htmlFor={nameId}>Display name</label>
      <input
        id={nameId}
        aria-invalid={Boolean(errors.displayName)}
        aria-describedby={errors.displayName ? nameErrId : undefined}
        {...register('displayName')}
      />
      {errors.displayName && <p id={nameErrId}>{errors.displayName.message}</p>}
      {/* Use register for native checkboxes; use <Controller> for Base UI primitives (see base-ui.md). */}
      <label><input type="checkbox" {...register('marketingOptIn')} /> Product updates</label>
      {errors.root?.serverError && <p role="alert">{errors.root.serverError.message}</p>}
      <button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save'}</button>
    </form>
  );
}
```

## Verification and references

- Test invalid input (`aria-invalid`, message, blocked submit), valid submit, and server rejection (unsaved edits preserved and retryable).
- Docs: [useForm](https://react-hook-form.com/docs/useform), [Controller](https://react-hook-form.com/docs/usecontroller/controller), [useWatch](https://react-hook-form.com/docs/usewatch).
