declare module 'stylis' {
  export function prefixer(element: any, index: number, children: any[], callback: any): void;
}

declare module 'stylis-plugin-rtl' {
  import { StylisPlugin } from '@emotion/cache';
  const rtlPlugin: StylisPlugin;
  export default rtlPlugin;
}
