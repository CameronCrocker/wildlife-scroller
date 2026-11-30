import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import FeedStaleNotice from './FeedStaleNotice.svelte';

describe('FeedStaleNotice', () => {
	it('announces when cached observations are being refreshed', () => {
		render(FeedStaleNotice, { props: { refreshing: true } });

		expect(screen.getByRole('status')).toHaveTextContent(
			'Showing previously loaded observations while refreshing.'
		);
	});

	it('states that saved observations remain visible without duplicating refresh errors', () => {
		render(FeedStaleNotice, { props: { refreshing: false } });

		expect(screen.getByRole('status')).toHaveTextContent('Showing previously loaded observations.');
		expect(screen.getByRole('status')).not.toHaveTextContent('failed');
	});
});
