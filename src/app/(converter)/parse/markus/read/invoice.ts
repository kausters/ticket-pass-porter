import type { TicketInvoice } from '../../../ticket.model';
import type { Line, TicketReadData } from './read.model';

type InvoiceLocation = Required<TicketInvoice>['location'];

interface BranchLocation {
	location: InvoiceLocation;
	/** Apple Maps place handle for the X-APPLE-STRUCTURED-LOCATION calendar property */
	mapKitHandle: string;
}

/** Known cinema branches, keyed by the branch name printed in the ticket's venue header */
const branchLocations: Record<string, BranchLocation> = {
	Centrs: {
		location: {
			name: 'Forum Cinemas\n13. janvāra iela 8, Riga 1050, Latvia',
			lat: 56.946112,
			lon: 24.116259,
		},
		mapKitHandle:
			'CAESlgIIrk0Q2buKlIP/qOXeARoSCTQtsTIaeUxAEZzdWibDHThAImMKB0xhdHZpamESAkxWGgVSxKtnYTIFUsSrZ2E6B0xWLTEwNTBCEk1hc2thdmFzIGZvcsWhdGF0ZVIRMTMuIGphbnbEgXJhIGllbGFaAThiEzEzLiBqYW52xIFyYSBpZWxhIDgqDUZvcnVtIENpbmVtYXMyEzEzLiBqYW52xIFyYSBpZWxhIDgyDlLEq2dhLCBMVi0xMDUwMgdMYXR2aWphOC9QAVpMCiUI2buKlIP/qOXeARISCTQtsTIaeUxAEZzdWibDHThAGK5NkAMBoh8iCNm7ipSD/6jl3gEaFQoNRm9ydW0gQ2luZW1hcxAAKgJsdg==',
	},
};

/** Branch assumed for tickets without a venue header, which were only issued by Centrs */
const defaultBranch = 'Centrs';

export function getInvoiceId(data: Line[]): string {
	const invoiceIdIndex = 1;
	return data[invoiceIdIndex].str;
}

export function getLocation(tickets: TicketReadData[]): TicketInvoice['location'] {
	return getBranchLocation(tickets)?.location;
}

export function getCalendarEventData(tickets: TicketReadData[]): TicketInvoice['calendarEventData'] {
	const branchLocation = getBranchLocation(tickets);
	if (!branchLocation) return undefined;

	const { location, mapKitHandle } = branchLocation;
	return [
		// Rich location data for Apple Maps
		`X-APPLE-STRUCTURED-LOCATION;VALUE=URI;X-APPLE-MAPKIT-HANDLE=${mapKitHandle};X-APPLE-RADIUS=141.1752677235263;X-APPLE-REFERENCEFRAME=1;X-TITLE="${location.name}":geo:${location.lat},${location.lon}`,
	];
}

function getBranchLocation(tickets: TicketReadData[]): BranchLocation | undefined {
	// All tickets on an invoice are for the same cinema
	const branch = tickets[0]?.branch ?? defaultBranch;
	const branchLocation = branchLocations[branch];
	if (!branchLocation) console.warn(`Unknown cinema branch "${branch}", leaving the location empty`);
	return branchLocation;
}
