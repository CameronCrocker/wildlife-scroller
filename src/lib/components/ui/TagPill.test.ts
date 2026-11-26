import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import TagPill from './TagPill.svelte';

describe('TagPill', () => {
	it('renders the supplied label and tone', () => {
		render(TagPill, { props: { label: 'Aves', tone: 'amber' } });

		const pill = screen.getByText('Aves');
		expect(pill).toBeInTheDocument();
		expect(pill).toHaveClass('tag--amber');
	});
});
