# React frontend conventions

Follow the target project's framework, tooling, and nearby code. Use the
defaults below when the project has no established convention. Use the
project's existing lint and formatting checks for rules they can enforce.

Record decisions about rendering, routing, supported browsers, design system
ownership, and deployment in the app's docs when those decisions affect how
people build or verify changes. [React project workflow](react-project-workflow.md)

## Naming

Use the product's vocabulary so the same concept has a recognizable name in
routes, components, hooks, and tests.

| Item | Default and example |
| --- | --- |
| Component and its file | PascalCase, such as `ProfileForm` in `ProfileForm.tsx`. |
| Custom hook and its file | `use` prefix, such as `useProfile` in `useProfile.ts`. |
| Other modules | A name that describes their responsibility, such as `profileSchema.ts`. In TypeScript, use `.tsx` for files with JSX and `.ts` for other files. |
| Event callback and handler | Name a callback prop for the event, such as `onSave`, and the local handler for the action, such as `handleSave`. |
| Route | Use product terms such as `/settings/profile` and follow the router's file naming conventions. |
| Test | Follow the project's placement and suffix. Where tests are colocated, match the subject, as in `ProfileForm.test.tsx`. Name test cases for observable behavior, such as `keeps the edited name when saving fails`. |

## Components and state

- Keep feature code near the route or feature that owns it. Reuse shared UI
  for repeated behavior or established design patterns.
- Keep one owner for each value. For example, a query owns the saved profile,
  the form owns unsaved edits, and the URL owns a filter people can share.
  [State, requests, and forms](../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)
- Compute values from current inputs during render. Put actions such as Save
  in event handlers and use effects to synchronize with external systems.
  [React, Hooks, and Tailwind CSS](../.agents/skills/react-web-engineering/references/react-and-tailwind.md)

## Styling and behavior

- Use the app's shared components, design tokens, and breakpoints. Start with
  semantic controls and labels. Check keyboard access and visible focus for
  affected interactions.
  [React, Hooks, and Tailwind CSS](../.agents/skills/react-web-engineering/references/react-and-tailwind.md)
- Verify the affected route with representative data at relevant viewport
  widths. Exercise loading, empty, error, and recovery states that the change
  affects. For example, check that a failed save keeps the user's edits and
  provides a way to retry.
  [React UI Review](../.agents/skills/react-web-ui-review/SKILL.md)
- Add focused coverage when existing checks leave an important behavior at
  risk. Exercise critical journeys through the app's normal entry point.
  [Engineering rules](../RULES.md#verify-behavior) and
  [React Web Testing](../.agents/skills/react-web-testing/SKILL.md)
