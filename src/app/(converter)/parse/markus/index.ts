import { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

import { TicketInvoiceParseData, TicketInvoiceParseResults, TicketParseData } from '../parse.model';
import { combinePages, PageResults } from './combine';
import { load } from './load';
import { read } from './read';
import { scan } from './scan';

export { isValid } from './is-valid';

export async function parse(pdf: PDFDocumentProxy): Promise<TicketInvoiceParseData> {
	const pageNumbers = Array.from({ length: pdf.numPages }, (_, index) => index + 1);
	const pages = await Promise.all(pageNumbers.map(async (number) => getPageResults(await pdf.getPage(number))));
	const { readResults, scanResults } = combinePages(pages);

	// Load needs the parsed tickets, so it runs once all pages are read
	const loadResults = await load(readResults);

	// Combine the results from read, load and scan into one object
	return mergeResults({ readResults, loadResults, scanResults });
}

async function getPageResults(page: PDFPageProxy): Promise<PageResults> {
	// Read text and scan images of the page in parallel
	const [readResults, scanResults] = await Promise.all([read(page), scan(page)]);
	return { readResults, scanResults };
}

function mergeResults({ readResults, loadResults, scanResults }: TicketInvoiceParseResults): TicketInvoiceParseData {
	return {
		...readResults,
		tickets: readResults.tickets.map((ticket, index) => {
			const update = {} as TicketParseData;

			if (scanResults) {
				// We get image data and a more reliable code from the scan, so we use that
				const scanResult = scanResults[index];
				update.code = scanResult.code || ticket.code;
				update.image = scanResult.image;
			}

			// We get the actual show end time from the load, so we use that
			const loadResult = loadResults[index];
			update.end = loadResult.end;

			return { ...ticket, ...update };
		}),
	};
}
