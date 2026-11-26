import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Page from './+page.svelte';

describe('home page', () => {
	it('renders the temporary wildlife component showcase', () => {
		render(Page);

		expect(screen.getByRole('heading', { name: 'Wildlife Scroller' })).toBeInTheDocument();
		expect(screen.getAllByRole('button', { name: /View / })).toHaveLength(3);
	});
});
