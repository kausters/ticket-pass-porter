import { DateTime, DateTimeOptions } from 'luxon';
import { assert } from 'ts-essentials';

import { Line, TicketReadData } from './read.model';

const dateTimeOptions: DateTimeOptions = { zone: 'Europe/Riga', locale: 'lv' };

// The labels of the show-info table cells. Their reading order does not match
// their visual (left-to-right) order, so we map values to them by x position.
const showTableHeaders = {
	row: 'Rinda',
	seat: 'Vieta',
	time: 'Seansa laiks',
	date: 'Seansa datums',
} as const;

// Rows are separated vertically by far more than this; used to group items into a row
const yTolerance = 5;

// Appears once near the end of every ticket, just before the purchase date
const footerMarker = 'www.forumcinemas.lv';


interface ShowTable {
	row: string;
	seat: string;
	time: string;
	date: string;
}

export function parseTicket(data: Line[]): TicketReadData {
	// The title can wrap across several text items, so we anchor on the show-info
	// table header instead of assuming a fixed position for everything after it.
	const headerIndex = getShowTableHeaderIndex(data);
	const titleStartIndex = getTitleStartIndex(data, headerIndex);
	const showTable = getShowTable(data);
	const purchased = getTicketPurchased(data);

	return {
		code: getTicketCode(data),
		...getTicketVenue(data, titleStartIndex),
		auditorium: data[titleStartIndex - 2].str,
		section: data[titleStartIndex - 1].str,
		name: getTicketName(data, titleStartIndex, headerIndex),
		type: data[headerIndex - 2].str,
		rating: data[headerIndex - 1].str,
		row: parseInt(showTable.row, 10),
		seat: parseInt(showTable.seat, 10),
		purchased: purchased.toISO()!,
		start: getTicketStart(showTable, purchased).toISO()!,
		price: getTicketPrice(data),
		detail: getTicketDetail(data),
	};
}

function getShowTableHeaderIndex(data: Line[]): number {
	const index = data.findIndex((line) => line.str === showTableHeaders.time);
	assert(index !== -1, 'Could not find the show-info table header');
	return index;
}

function getTitleStartIndex(data: Line[], headerIndex: number): number {
	// In reading order the code comes first, then the venue block (an optional
	// cinema name and location, then the auditorium and section), then the title.
	// The venue block sits above the code on the page and the title below it,
	// so the title starts at the first item positioned below the code.
	const codeY = data[0].y;
	const index = data.findIndex((line, i) => i > 0 && i < headerIndex && line.y < codeY);
	assert(index >= 3, 'Could not find the ticket title');
	return index;
}

function getTicketVenue(data: Line[], titleStartIndex: number): Pick<TicketReadData, 'cinema' | 'branch'> {
	// The venue header is everything between the code and the auditorium/section.
	// Its first item is the cinema name, the rest is the branch.
	const [cinema, ...branch] = data.slice(1, titleStartIndex - 2).map((line) => line.str.trim());
	if (cinema === undefined) return {};
	return branch.length > 0 ? { cinema, branch: branch.join(' ') } : { cinema };
}

function getShowTable(data: Line[]): ShowTable {
	// The show info is a two-row table: a header row, and a value row just below it.
	// Find the value row, then read each cell from the column under its header (by x).
	const headerLines = Object.values(showTableHeaders).map((label) => {
		const line = data.find((item) => item.str === label);
		assert(line !== undefined, `Could not find the "${label}" header`);
		return line;
	});

	const headerY = Math.min(...headerLines.map((line) => line.y));
	const below = data.filter((line) => line.y < headerY - yTolerance);
	assert(below.length > 0, 'Could not find the show-info value row');

	const valueY = Math.max(...below.map((line) => line.y));
	const valueRow = below.filter((line) => Math.abs(line.y - valueY) < yTolerance);

	const cellUnder = (label: string): string => {
		const header = data.find((item) => item.str === label);
		assert(header !== undefined, `Could not find the "${label}" header`);
		const cell = valueRow.reduce((closest, line) =>
			Math.abs(line.x - header.x) < Math.abs(closest.x - header.x) ? line : closest,
		);
		return cell.str;
	};

	return {
		row: cellUnder(showTableHeaders.row),
		seat: cellUnder(showTableHeaders.seat),
		time: cellUnder(showTableHeaders.time),
		date: cellUnder(showTableHeaders.date),
	};
}

function getTicketName(data: Line[], titleStartIndex: number, headerIndex: number): string {
	// The title sits between the venue block and the type/rating, which are the two
	// items immediately before the show-info header. A long title wraps into
	// multiple items, each possibly ending with a newline, so join them cleanly.
	return data
		.slice(titleStartIndex, headerIndex - 2)
		.map((line) => line.str.replace(/\n/g, ' ').trim())
		.filter((part) => part.length > 0)
		.join(' ');
}

function getTicketCode(data: Line[]): string {
	const codeLength = 11;
	const code = data[0].str;

	/* If the ticket code is shorter than expected, it must have ended with
	a space character (valid alphanumeric) and was trimmed by the PDF reader.
	Unfortunately, that'll make for an invalid ID and a broken QR code, so we
	have to re-pad the end of the ID with spaces to make it valid again. This
	is kind of redundant since we read the QR off the ticket, but that is not
	100% reliable, so we'll still keep this as a fallback. */

	if (code.length < codeLength) {
		return code.padEnd(codeLength, ' ');
	} else {
		return code;
	}
}

function getTicketPurchased(data: Line[]): DateTime {
	const dateString = data.at(-1)?.str;
	assert(dateString !== undefined);

	return DateTime.fromFormat(dateString, 'dd.MM.yyyy HH:mm', dateTimeOptions);
}

function getTicketStart(showTable: ShowTable, purchased: DateTime): DateTime {
	const [hour, minute] = showTable.time.split(':').map((str) => parseInt(str, 10));
	const [day, month] = showTable.date.split('.').map((str) => parseInt(str, 10));

	// We don't know the event start year, so we base it off the purchase year and fix it below
	const start = DateTime.local(
		purchased.year,
		month,
		day,
		hour,
		minute,
		dateTimeOptions,
	);

	// Since we don't know the event start year, we base it off ticket purchase year
	if (start > purchased) {
		// Event already starts after it was purchased, nothing to do
		return start;
	} else {
		// Event starts next year (we hopefully won't sell tickets more than a year in advance)
		return start.plus({ years: 1 });
	}
}

function getTicketPrice(data: Line[]): number {
	const prices = data.filter((line) => line.str.endsWith('EUR'));
	const finalPrice = prices.at(-1)?.str;
	assert(finalPrice !== undefined);

	return parseInt(finalPrice.replace(/[.,]/, ''));
}

function getTicketDetail(data: Line[]): string {
	// The detail block is the disclaimer text between the price values and the
	// footer marker. We can't key off the first newline-terminated line anymore,
	// because a wrapped movie title also ends with a newline.
	const footerIndex = data.findIndex((line) => line.str === footerMarker);
	assert(footerIndex !== -1, 'Could not find the ticket footer marker');

	const lastPriceIndex = data.reduce(
		(last, line, index) => (index < footerIndex && line.str.endsWith('EUR') ? index : last),
		-1,
	);

	return data
		.slice(lastPriceIndex + 1, footerIndex)
		.map((line) => line.str)
		.join('');
}
