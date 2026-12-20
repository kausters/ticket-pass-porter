import './page.test.mock';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './page';

describe('App', () => {
	it('renders main content', () => {
		render(App());

		const main = screen.getByRole('main');
		expect(main).toBeInTheDocument();
	});
});
