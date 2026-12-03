# FE-UI-FOUNDATION-001 — Native-first UI contract

Reference: Lumi-CT client at e3aa365c82295c44363697e39b97aceb43b08c49. Adopt readable component callsites, not its manually enumerated native props, event deletion for disabled buttons, or form-context coupling.

## Canonical contract

- Button renders button; default type is button deliberately (prevent accidental submission). Explicit type=submit/reset retains native behavior. All native props/ref/event handlers pass through. Variants and size are mutually exclusive; loading disables the actual button and sets aria-busy. Icon slots accept React nodes; decorative icons should be aria-hidden.
- Input, Checkbox, Radio, Textarea and Select render the corresponding native control. Checkbox/Radio fix only type and share Input's styling and props; do not convert event payloads into values or coerce number input. Keep native labels, fieldsets and legends. Choice inputs use checked/defaultChecked and name as normal.
- Form is a native form with no implicit layout, validation, submit interception or action URL alias. Use onSubmit, action, method, noValidate and className as on HTML. FormActions is optional composition (not a second form) with submitLabel, busy, disabled, variant, onBack and optional children between submit and back. All submit guards remain in the feature.
- InputField is a presentation composition with as="input" (default), as="textarea" or as="select". Owns label/id, description/error and aria-describedby. Native attrs go to the actual control, not a container. Select children remain native options. A labelAction is a sibling of label (never an interactive element inside a label). NewPasswordField uses this composition and receives the form's issue; no second password validation state.
- Anchor renders a native anchor, preserving href/target/download/rel and navigation (including public entry reload). For target=_blank remove opener and add noopener. React Router navigation stays in application navigation. A button styled as link still performs an action; never fake disabled navigation by removing an onClick.
- Keep semantic HTML sections, headings, paragraphs, labels, fieldset, legend, tables, SVG and options; no generic tag-wrapping library. UI primitives must not import service, session or domain policy. FormActions uses common locale text only.
- JSDoc native React prop types preserve JSX and provide editor autocomplete with dev-only @types/react. No full TypeScript conversion, new runtime dependency, new form library, or parallel legacy aliases.

## Migration and audit

- [x] Inspect 107 existing frontend/src JSX files for raw button/input/textarea/select/form/anchor tags, old Form and choice input usage.
- [x] Button, Input/Checkbox/Radio, Textarea, Select, Form and Anchor native contract.
- [x] Replace 8 old Form action configurations and 16 direct form tags; preserve native onSubmit, handlers, layout classes, proof/authorization gates and noValidate where already used.
- [x] Replace 9 checkbox and 3 radio JSX callsites with named primitives, keep label/group semantics.
- [x] Canonicalize select fields and multiline InputField; remove duplicate AccountEmailField, NewPasswordField presentation CSS and unused password hint/error locale branch.
- [x] Use Button loading and icon slots in actual consumers; remove sign-in-only spinner styling.
- [x] Native anchor contract for existing JSX links.
- [ ] Full Vite compilation, visual and browser interaction acceptance; editor type diagnostics and dependency lockfile generation. The existing architecture guard is updated to enforce exact native element ownership and reject old form/choice/field aliases. No new test suite or CI and no tests run.

No backend, session TTL, database schema or API change. This is a source refactor; do not infer improved measured render performance or complete runtime verification. A future development-only component showcase is optional and not introduced into the product route graph.

Final source audit: 108 JSX files (35 added/modified and 73 unchanged) inspected for remaining raw control tags and retired consumer APIs. Relative imports checked in all 35 changed JSX files. This is lexical/static review, not a JSX compilation or DOM test.
