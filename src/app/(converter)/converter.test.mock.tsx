import type { useSearchParams } from 'next/navigation';
import { type Mocked, vi } from 'vitest';

import mockComponent from '../../lib/mock/mock-component';
import type TicketImport from './import';
import type TicketLoad from './load';
import type TicketView from './view';

export const useSearchPramsMock: Pick<Mocked<ReturnType<typeof useSearchParams>>, 'get'> = {
	get: vi.fn(() => null),
};

vi.mock('next/navigation', () => ({
	useSearchParams: () => useSearchPramsMock,
}));

export const importMock = mockComponent<typeof TicketImport>();
vi.mock('./import', () => ({ default: importMock }));

export const loadMock = mockComponent<typeof TicketLoad>();
vi.mock('./load', () => ({ default: loadMock }));

export const viewMock = mockComponent<typeof TicketView>();
vi.mock('./view', () => ({ default: viewMock }));
