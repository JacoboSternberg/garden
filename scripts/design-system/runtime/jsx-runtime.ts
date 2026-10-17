// The automatic JSX runtime, over the page's window.React. React doesn't ship
// jsx-runtime as a global, so the bundle maps `react/jsx-runtime` here and
// JSX compiles to createElement calls on the React the Design System page loads.
import { createElement, Fragment } from 'react';
import type { ElementType, ReactElement } from 'react';

export { Fragment };

export function jsx(type: ElementType, props: object, key?: string): ReactElement {
  return createElement(type, key === undefined ? props : { ...props, key });
}

export const jsxs = jsx;
