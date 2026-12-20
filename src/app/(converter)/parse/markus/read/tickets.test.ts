import { describe, expect, it } from '@jest/globals';

import { Line } from './read.model';
import { multiLineTitleTicket, multiLineTitleTicket2, singleLineTicket } from './ticket.test.fixtures';
import { getTickets } from './tickets';

// Every page starts with the invoice number header
const header: Line[] = [
	{ str: 'Rēķins Nr.', x: 36.9, y: 800, hasEOL: false },
	{ str: '3011063', x: 90, y: 800, hasEOL: false },
];

describe('getTickets', () => {
	it('reads a page with a single ticket', () => {
		const tickets = getTickets([...header, ...singleLineTicket]);
		expect(tickets.map(({ row, seat }) => ({ row, seat }))).toEqual([{ row: 9, seat: 13 }]);
	});

	it('reads every ticket of a page in order', () => {
		const tickets = getTickets([...header, ...multiLineTitleTicket, ...multiLineTitleTicket2]);
		expect(tickets.map(({ row, seat }) => ({ row, seat }))).toEqual([
			{ row: 7, seat: 12 },
			{ row: 8, seat: 13 },
		]);
	});

	it('returns no tickets for a page without any', () => {
		expect(getTickets(header)).toEqual([]);
	});
});
