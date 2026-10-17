// Stands in for `storybook/test` in the Design System bundle. The previews
// render stories but never run their `play` functions, so only `fn()`, which
// stories pass as event handlers in their args, needs to do anything: it
// returns a handler that does nothing. The rest exist so the imports resolve.
const noop = (): void => undefined;

export const fn = (): (() => void) => noop;
export const expect = noop;
export const userEvent = {};
export const waitFor = noop;
export const within = noop;
