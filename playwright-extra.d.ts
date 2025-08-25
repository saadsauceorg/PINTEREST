declare module 'playwright-extra' {
  export * from 'playwright';
}

declare module 'puppeteer-extra-plugin-stealth' {
  function StealthPlugin(): any;
  export default StealthPlugin;
} 