import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// RTL's own auto-cleanup only self-registers when it detects test-framework
// globals (test.globals: true); this project imports describe/it/expect
// explicitly per file instead, so cleanup is wired up here.
afterEach(() => {
  cleanup();
});
