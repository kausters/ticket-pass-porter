import '@testing-library/jest-dom/vitest';

import { configure } from '@testing-library/dom';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

configure({
	// `data-testid` is barbaric, use `data-test-id` instead
	testIdAttribute: 'data-test-id',
});

// Testing Library only registers its automatic cleanup when `afterEach` is a global
afterEach(() => {
	cleanup();
});
