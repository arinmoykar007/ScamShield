// The shared lesson Activity type transitively references frontend icon types.
declare module '*.svg?raw' {
  const svg: string;
  export default svg;
}
