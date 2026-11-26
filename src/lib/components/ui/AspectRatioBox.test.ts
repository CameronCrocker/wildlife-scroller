import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import AspectRatioBox from './AspectRatioBox.svelte';

describe('AspectRatioBox', () => {
	it('applies dimensions as an aspect ratio and custom class', () => {
		const { container } = render(AspectRatioBox, {
			props: { width: 2048, height: 1365, className: 'review-box' }
		});

		const box = container.querySelector('.aspect-ratio-box');
		expect(box).toHaveClass('review-box');
		expect(box).toHaveStyle({ 'aspect-ratio': '2048 / 1365' });
	});

	it('falls back to a four-by-three ratio for invalid dimensions', () => {
		const { container } = render(AspectRatioBox, {
			props: { width: 0, height: 0 }
		});

		expect(container.querySelector('.aspect-ratio-box')).toHaveStyle({
			'aspect-ratio': '4 / 3'
		});
	});
});
