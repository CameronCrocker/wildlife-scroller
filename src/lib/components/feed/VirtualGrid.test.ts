import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import VirtualGrid from './VirtualGrid.svelte';

describe('VirtualGrid', () => {
	it('renders thirty skeleton placeholders while the initial page loads', () => {
		const { container } = render(VirtualGrid, {
			props: { items: [], loadingCount: 30 }
		});

		expect(screen.getByLabelText('Loading wildlife observations')).toHaveAttribute(
			'aria-busy',
			'true'
		);
		expect(container.querySelectorAll('.skeleton-card')).toHaveLength(30);
	});
});
