import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Page from './+page.svelte';

describe('home page', () => {
	it('renders the route-driven wildlife feed shell', () => {
		render(Page, {
			props: {
				params: {},
				data: {
					initial: {
						items: [],
						pagination: { page: 1, perPage: 30, totalResults: 0, hasMore: false }
					},
					filters: { qualityGrade: 'research' },
					initialError: undefined,
					initialPhoto: null,
					initialPhotoError: undefined,
					selectedPhotoId: null
				},
				form: null
			}
		});

		expect(screen.getByRole('heading', { name: 'Wildlife Scroller' })).toBeInTheDocument();
		expect(screen.getByRole('search')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Apply filters' })).toBeInTheDocument();
	});
});
