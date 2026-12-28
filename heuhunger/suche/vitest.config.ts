import { defineConfig } from 'vitest/config';

/** Nur für `npm run sackgassen`. Rechnet lange, deshalb nicht Teil von `npm test`, und immer nur ein Prozess. */
export default defineConfig({
  test: { include: ['heuhunger/suche/*.suche.ts'], maxWorkers: 1, fileParallelism: false, testTimeout: 0, reporters: ['dot'], disableConsoleIntercept: true },
});
