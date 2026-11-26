import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FeedFilters from './FeedFilters.svelte';

describe('FeedFilters', () => {
	it('submits search and quality grade values', async () => {
		const onApply = vi.fn();
		const user = userEvent.setup();
		render(FeedFilters, { props: { query: '', qualityGrade: 'research', onApply } });

		await user.type(screen.getByRole('searchbox', { name: 'Search wildlife' }), 'fox');
		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Observation grade' }),
			'needs_id'
		);
		await user.click(screen.getByRole('button', { name: 'Apply filters' }));

		expect(onApply).toHaveBeenCalledWith('fox', 'needs_id');
	});
});
