import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import PhotoErrorBanner from './PhotoErrorBanner.svelte';

describe('PhotoErrorBanner', () => {
	it('dismisses the alert when the close button is activated', async () => {
		const user = userEvent.setup();
		render(PhotoErrorBanner, { props: { message: 'The photo could not be loaded.' } });

		expect(screen.getByRole('alert')).toHaveTextContent('The photo could not be loaded.');
		await user.click(screen.getByRole('button', { name: 'Dismiss error' }));

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
