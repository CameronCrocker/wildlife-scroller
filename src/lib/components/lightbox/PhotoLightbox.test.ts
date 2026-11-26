import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PhotoLightbox from './PhotoLightbox.svelte';
import type { PhotoItem } from '#lib/types/photos';

function createPhoto(): PhotoItem {
	return {
		id: 1,
		uuid: 'lightbox-photo',
		photoId: 101,
		observedAt: null,
		title: 'Grey Heron',
		alt: 'Grey Heron — Ardea cinerea',
		description: 'Standing beside calm water.',
		locationName: 'Calp, Alicante, Spain',
		latitude: null,
		longitude: null,
		speciesName: 'Ardea cinerea',
		commonName: 'Grey Heron',
		iconicTaxonName: 'Aves',
		observerName: 'Bas van Hulst-Kuiper',
		observerLogin: 'basvanhulst-kuiper',
		sourceUrl: 'https://www.inaturalist.org/observations/1',
		source: {
			photoId: 101,
			licenceCode: 'cc-by-nc',
			originalUrl: 'https://example.com/original.jpg',
			squareUrl: 'https://example.com/square.jpg',
			smallUrl: 'https://example.com/small.jpg',
			mediumUrl: 'https://example.com/medium.jpg',
			largeUrl: 'https://example.com/large.jpg',
			attribution: '(c) Bas van Hulst-Kuiper',
			dimensions: { width: 2048, height: 1365 }
		}
	};
}

describe('PhotoLightbox', () => {
	it('renders photo details in an accessible dialog', () => {
		render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				hasPrevious: true,
				hasNext: true,
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});

		expect(screen.getByRole('dialog', { name: 'Photo details: Grey Heron' })).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Grey Heron — Ardea cinerea' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Previous photo' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Next photo' })).toBeInTheDocument();
	});

	it('supports Escape and arrow-key controls', async () => {
		const onClose = vi.fn();
		const onPrevious = vi.fn();
		const onNext = vi.fn();
		const user = userEvent.setup();
		render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				hasPrevious: true,
				hasNext: true,
				onClose,
				onPrevious,
				onNext
			}
		});

		await user.keyboard('{ArrowLeft}');
		await user.keyboard('{ArrowRight}');
		await user.keyboard('{Escape}');

		expect(onPrevious).toHaveBeenCalledOnce();
		expect(onNext).toHaveBeenCalledOnce();
		expect(onClose).toHaveBeenCalledOnce();
	});

	it('closes from the close button', async () => {
		const onClose = vi.fn();
		const user = userEvent.setup();
		render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				onClose,
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});

		await user.click(screen.getByRole('button', { name: 'Close photo' }));
		expect(onClose).toHaveBeenCalledOnce();
	});

	it('shows a media loader until the selected photo loads', () => {
		const { container } = render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});

		expect(container.querySelector('[aria-label="Loading photo"]')).toBeInTheDocument();
		expect(container.querySelector('.media img')).not.toHaveClass('loaded');
	});
});
