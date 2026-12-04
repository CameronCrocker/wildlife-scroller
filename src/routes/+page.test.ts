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
					viewMode: 'normal',
					initialError: null,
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

	it('shows initial photo errors in an accessible alert', () => {
		render(Page, {
			props: {
				params: {},
				data: {
					initial: {
						items: [],
						pagination: { page: 1, perPage: 30, totalResults: 0, hasMore: false }
					},
					filters: { qualityGrade: 'research' },
					viewMode: 'normal',
					initialError: null,
					initialPhoto: null,
					initialPhotoError: 'The photo could not be loaded.',
					selectedPhotoId: null
				},
				form: null
			}
		});

		expect(screen.getByRole('alert')).toHaveTextContent('The photo could not be loaded.');
		expect(screen.getByRole('alert').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
	});

	it('shows typed feed errors without offering a retry for non-retryable failures', () => {
		render(Page, {
			props: {
				params: {},
				data: {
					initial: {
						items: [],
						pagination: { page: 1, perPage: 30, totalResults: 0, hasMore: false }
					},
					filters: { qualityGrade: 'research' },
					viewMode: 'normal',
					initialError: {
						code: 'BAD_REQUEST',
						message: 'The feed request is invalid.',
						retryable: false
					},
					initialPhoto: null,
					initialPhotoError: undefined,
					selectedPhotoId: null
				},
				form: null
			}
		});

		expect(screen.getByRole('alert')).toHaveTextContent('The feed request is invalid.');
		expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
	});
});
