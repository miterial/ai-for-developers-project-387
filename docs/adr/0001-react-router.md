# The frontend uses React Router

A guest reaches the service by link and books a meeting, so screens need real,
shareable URLs; the booking page cannot live in component state. We use `react-router`
in declarative mode: routes are declared in `App.tsx`, each screen is a component under
`src/pages/`, and the booking page is `/booking`. A meeting type id will be added to
that path once meeting types exist, rather than guessed in advance.

## Considered Options

- **A hand-rolled History API router** — no dependency, but every later route, the
  meeting type id included, would be our own code to test and maintain.
- **State-only navigation** — cheapest to write, but it breaks links, reloads and the
  browser back button, which the guest scenario depends on.
