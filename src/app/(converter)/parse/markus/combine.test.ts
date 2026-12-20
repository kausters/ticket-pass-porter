import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { combinePages, PageResults } from './combine';
import { TicketReadData } from './read/read.model';
import { parseTicket } from './read/ticket';
import { multiLineTitleTicket, multiLineTitleTicket2, singleLineTicket } from './read/ticket.test.fixtures';
import { Scan } from './scan/scan.model';

const ticketA = parseTicket(multiLineTitleTicket);
const ticketB = parseTicket(multiLineTitleTicket2);
const ticketC = parseTicket(singleLineTicket);

function scanFor(ticket: TicketReadData): Scan {
	return { code: `scan-${ticket.code}`, image: { width: 1, height: 1, data: ticket.code } };
}

function page(id: string, tickets: TicketReadData[], scans: Scan[] = tickets.map(scanFor)): PageResults {
	return {
		readResults: { id, tickets, location: { name: `Location ${id}`, lat: 0, lon: 0 } },
		scanResults: scans,
	};
}

describe('combinePages', () => {
	let consoleError: ReturnType<typeof jest.spyOn>;

	beforeEach(() => {
		consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		consoleError.mockRestore();
	});

	it('concatenates tickets and scans in page order', () => {
		const { readResults, scanResults } = combinePages([page('1', [ticketA, ticketB]), page('1', [ticketC])]);

		expect(readResults.tickets).toEqual([ticketA, ticketB, ticketC]);
		expect(scanResults).toEqual([ticketA, ticketB, ticketC].map(scanFor));
		expect(consoleError).not.toHaveBeenCalled();
	});

	it('takes invoice-level fields from the first page', () => {
		const { readResults } = combinePages([page('first', [ticketA]), page('second', [ticketB])]);

		expect(readResults.id).toBe('first');
		expect(readResults.location?.name).toBe('Location first');
	});

	it('skips pages without tickets', () => {
		const { readResults, scanResults } = combinePages([page('1', [ticketA]), page('1', [])]);

		expect(readResults.tickets).toEqual([ticketA]);
		expect(scanResults).toEqual([scanFor(ticketA)]);
	});

	it('drops all scans when a page has a different number of scans than tickets', () => {
		const { readResults, scanResults } = combinePages([
			page('1', [ticketA, ticketB], [scanFor(ticketA)]),
			page('1', [ticketC]),
		]);

		expect(readResults.tickets).toEqual([ticketA, ticketB, ticketC]);
		expect(scanResults).toBeUndefined();
		expect(consoleError).toHaveBeenCalledTimes(1);
	});

	it('drops all scans when totals match but a page does not', () => {
		const { scanResults } = combinePages([
			page('1', [ticketA, ticketB], [scanFor(ticketA)]),
			page('1', [ticketC], [scanFor(ticketB), scanFor(ticketC)]),
		]);

		expect(scanResults).toBeUndefined();
	});

	it('throws when there are no pages', () => {
		expect(() => combinePages([])).toThrow();
	});
});
