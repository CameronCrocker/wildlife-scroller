import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FeedErrorBanner from './FeedErrorBanner.svelte';

describe('FeedErrorBanner', () => {
	it('shows an alert and invokes retry', async () => {
		const onRetry = vi.fn();
		const user = userEvent.setup();
		render(FeedErrorBanner, { props: { message: 'Unable to load observations.', onRetry } });

		expect(screen.getByRole('alert')).toHaveTextContent('Unable to load observations.');
		await user.click(screen.getByRole('button', { name: 'Try again' }));
		expect(onRetry).toHaveBeenCalledOnce();
	});

	it('omits retry when the failure is not retryable', () => {
		render(FeedErrorBanner, {
			props: { message: 'The request is invalid.', retryable: false, onRetry: vi.fn() }
		});

		expect(screen.getByRole('alert')).toHaveTextContent('The request is invalid.');
		expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
	});
});
