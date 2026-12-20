import { describe, expect, it, vi } from 'vitest';

import { getCalendarEventData, getLocation } from './invoice';
import { parseTicket } from './ticket';
import { singleLineTicket, venueHeaderTicket } from './ticket.test.fixtures';

describe('invoice location', () => {
	it('uses the branch from the venue header', () => {
		const tickets = [parseTicket(venueHeaderTicket)];
		expect(getLocation(tickets)?.name).toContain('13. janvāra iela 8');
		expect(getCalendarEventData(tickets)?.[0]).toContain('X-APPLE-STRUCTURED-LOCATION');
	});

	it('assumes Centrs for tickets without a venue header', () => {
		const tickets = [parseTicket(singleLineTicket)];
		expect(getLocation(tickets)?.name).toContain('13. janvāra iela 8');
	});

	it('leaves the location empty for an unknown branch', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const tickets = [{ ...parseTicket(venueHeaderTicket), branch: 'Nezināma' }];
		expect(getLocation(tickets)).toBeUndefined();
		expect(getCalendarEventData(tickets)).toBeUndefined();
		warn.mockRestore();
	});
});
