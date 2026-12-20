export interface TicketInvoice {
	id: string;
	tickets: Ticket[];

	location?: {
		name: string;
		lat: number;
		lon: number;
	};

	// Extra data to append to the calendar event
	calendarEventData?: string[];
}

export interface Ticket {
	code: string;
	type: string;
	name: string;
	rating: string;

	/** Cinema name from the ticket's venue header, e.g. "Forum Cinemas" */
	cinema?: string;
	/** Cinema branch from the ticket's venue header, e.g. "Centrs" */
	branch?: string;

	auditorium: string;
	section: string;
	row: number;
	seat: number;

	start: string;
	end?: string;

	purchased: string;
	price: number;
	detail: string;

	image: ImageData;
}
