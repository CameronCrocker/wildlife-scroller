import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import SkeletonCard from './SkeletonCard.svelte';

describe('SkeletonCard', () => {
	it('is hidden from assistive technology and reserves the requested ratio', () => {
		const { container } = render(SkeletonCard, {
			props: { width: 16, height: 9 }
		});

		const skeleton = container.querySelector('.skeleton-card');
		expect(skeleton).toHaveAttribute('aria-hidden', 'true');
		expect(skeleton).toHaveStyle({ 'aspect-ratio': '16 / 9' });
		expect(container.querySelectorAll('.skeleton-line')).toHaveLength(2);
	});

	it('falls back to a four-by-three ratio for invalid dimensions', () => {
		const { container } = render(SkeletonCard, {
			props: { width: -1, height: 3 }
		});

		expect(container.querySelector('.skeleton-card')).toHaveStyle({
			'aspect-ratio': '4 / 3'
		});
	});
});
