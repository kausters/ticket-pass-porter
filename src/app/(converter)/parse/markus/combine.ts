import type { TicketInvoiceReadData } from './read/read.model';
import type { Scan } from './scan/scan.model';

export interface PageResults {
	readResults: TicketInvoiceReadData;
	scanResults: Scan[];
}

export interface CombinedResults {
	readResults: TicketInvoiceReadData;
	/** One scan per ticket in `readResults.tickets`, or undefined when the scans could not be matched to the tickets. */
	scanResults?: Scan[];
}

/**
 * Joins per-page results into one invoice, with tickets in page order.
 * Invoice-level fields (id, location, calendar data) come from the first page, as every page repeats them.
 * Scans are paired with tickets by position within a page, so they are kept only when every page
 * has exactly as many scans as tickets; otherwise a count mismatch on one page would shift the
 * scans of every later ticket.
 */
export function combinePages(pages: PageResults[]): CombinedResults {
	const [first] = pages;
	if (!first) throw new Error('No pages to combine');

	const readResults: TicketInvoiceReadData = {
		...first.readResults,
		tickets: pages.flatMap((page) => page.readResults.tickets),
	};

	const mismatchedPages = pages
		.map((page, index) => ({ page, number: index + 1 }))
		.filter(({ page }) => page.scanResults.length !== page.readResults.tickets.length)
		.map(({ number }) => number);

	if (mismatchedPages.length > 0) {
		console.error(`Scan and read results do not match on page(s) ${mismatchedPages.join(', ')}, using reads only`);
		return { readResults };
	}

	return { readResults, scanResults: pages.flatMap((page) => page.scanResults) };
}
