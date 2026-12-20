import { vi } from 'vitest';

import mockComponent from '../lib/mock/mock-component';
import type { Converter } from './(converter)/converter';

export const converterMock = mockComponent<typeof Converter>();
vi.mock('./(converter)/converter', () => ({ Converter: converterMock }));
