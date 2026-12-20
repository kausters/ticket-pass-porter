import { Line, TicketReadData } from './read.model';
import { parseTicket } from './ticket';

export function getTickets(data: Line[]): TicketReadData[] {
	return getTicketIndices(data)
		.map(({ start, end }) => data.slice(start, end + 1)) // Include the end row
		.map(parseTicket);
}

function getTicketIndices(data: Line[]): { start: number; end: number }[] {
	const endMarker = 'www.forumcinemas.lv'; // A stable value within each ticket
	const endOffset = 1; // How far the ticket ends from the endMarker

	const indexOfMarker = (fromIndex: number) =>
		data.findIndex((line, index) => index >= fromIndex && line.str === endMarker);

	const ticketCount = data.filter((line) => line.str === endMarker).length;
	if (ticketCount === 0) return [];

	const startIndex = 2;

	const ticketRowIndices: { start: number; end: number }[] = [];

	// First ticket starts at startIndex and ends when endMarker is found, plus one row.
	ticketRowIndices.push({
		start: startIndex,
		end: indexOfMarker(startIndex) + endOffset,
	});

	// The next ticket starts at the end of the previous ticket and ends when endMarker is found, plus one row
	for (let i = 1; i < ticketCount; i++) {
		const previousTicket = ticketRowIndices[i - 1];
		const start = previousTicket.end + 1; // Start at the next row
		const end = indexOfMarker(start) + endOffset;

		ticketRowIndices.push({ start, end });
	}

	if (ticketRowIndices.length !== ticketCount) {
		throw new Error('Ticket count mismatch');
	}

	return ticketRowIndices;
}
