import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FeedFilters from './FeedFilters.svelte';

describe('FeedFilters', () => {
	it('submits search and quality grade values', async () => {
		const onApply = vi.fn();
		const onViewModeChange = vi.fn();
		const user = userEvent.setup();
		render(FeedFilters, {
			props: { query: '', qualityGrade: 'research', viewMode: 'normal', onApply, onViewModeChange }
		});

		await user.type(screen.getByRole('searchbox', { name: 'Search wildlife' }), 'fox');
		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Observation grade' }),
			'needs_id'
		);
		await user.click(screen.getByRole('button', { name: 'Apply filters' }));

		expect(onApply).toHaveBeenCalledWith('fox', 'needs_id');
	});

	it('selects compact and normal views using labelled icon buttons', async () => {
		const onApply = vi.fn();
		const onViewModeChange = vi.fn();
		const user = userEvent.setup();
		render(FeedFilters, {
			props: { query: '', qualityGrade: 'research', viewMode: 'normal', onApply, onViewModeChange }
		});

		expect(screen.getByRole('group', { name: 'Feed view' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Normal view' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await user.click(screen.getByRole('button', { name: 'Compact view' }));

		expect(onViewModeChange).toHaveBeenCalledWith('compact');
	});
});
