import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PhotoCard from './PhotoCard.svelte';
import type { PhotoItem } from '#lib/types/photos';
import { PHOTO_CARD_CAPTION_HEIGHT } from './photoAspectRatio';

function createPhoto(): PhotoItem {
	return {
		id: 417042684,
		uuid: '18018a7d-2006-47eb-aad9-875998d52353',
		photoId: 768150955,
		observedAt: null,
		title: 'Grey Heron',
		alt: 'Grey Heron — Ardea cinerea',
		description: null,
		locationName: 'Calp, Alicante, Spanje',
		latitude: null,
		longitude: null,
		speciesName: 'Ardea cinerea',
		commonName: 'Grey Heron',
		iconicTaxonName: 'Aves',
		observerName: 'Bas van Hulst-Kuiper',
		observerLogin: 'basvanhulst-kuiper',
		sourceUrl: 'https://www.inaturalist.org/observations/417042684',
		source: {
			photoId: 768150955,
			licenceCode: 'cc-by-nc',
			originalUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/original.jpg',
			squareUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/square.jpg',
			smallUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/small.jpg',
			mediumUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/medium.jpg',
			largeUrl: 'https://inaturalist-open-data.s3.amazonaws.com/photos/768150955/large.jpg',
			attribution: '(c) Bas van Hulst-Kuiper, some rights reserved (CC BY-NC)',
			dimensions: { width: 2048, height: 1365 }
		}
	};
}

describe('PhotoCard', () => {
	it('renders accessible image and wildlife metadata', () => {
		render(PhotoCard, { props: { photo: createPhoto() } });

		expect(
			screen.getByRole('button', { name: 'View Grey Heron — Ardea cinerea' })
		).toBeInTheDocument();
		expect(screen.getByRole('img', { name: 'Grey Heron — Ardea cinerea' })).toHaveAttribute(
			'loading',
			'lazy'
		);
		expect(screen.getByRole('heading', { name: 'Grey Heron' })).toBeInTheDocument();
		expect(screen.getByText('Calp, Alicante, Spanje').closest('.caption')).toBeInTheDocument();
		expect(screen.getByText('Aves')).toBeInTheDocument();
	});

	it('keeps wildlife metadata available in compact view for hover and focus feedback', () => {
		const { container } = render(PhotoCard, { props: { photo: createPhoto(), compact: true } });

		expect(container.querySelector('.photo-card--compact .overlay')).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Grey Heron' })).toBeInTheDocument();
		expect(container.querySelector('.caption')).not.toBeInTheDocument();
	});

	it('keeps the caption visible while hovering and keyboard-focusing the card', async () => {
		const user = userEvent.setup();
		const { container } = render(PhotoCard, { props: { photo: createPhoto() } });
		const button = screen.getByRole('button');
		const caption = container.querySelector('.caption') as HTMLElement;

		await user.hover(button);
		expect(caption).toBeInTheDocument();
		await user.unhover(button);
		await user.tab();

		expect(button).toHaveFocus();
		expect(button.className).toContain('focus-visible:outline-3');
		expect(caption).toBeInTheDocument();
	});

	it('reports eager loading for priority cards', () => {
		render(PhotoCard, { props: { photo: createPhoto(), eager: true } });

		expect(screen.getByRole('img')).toHaveAttribute('loading', 'eager');
		expect(screen.getByRole('img')).toHaveAttribute('fetchpriority', 'high');
	});

	it('reserves a uniform four-by-three tile and retains source image dimensions', () => {
		const photo = createPhoto();
		render(PhotoCard, { props: { photo } });

		expect(document.querySelector('.aspect-ratio-box')).toHaveStyle({
			aspectRatio: '4 / 3'
		});
		expect(document.querySelector('.photo-card__button')).toHaveStyle({
			'--photo-caption-height': `${PHOTO_CARD_CAPTION_HEIGHT}px`
		});
		expect(document.querySelector('.card-skeleton .skeleton-card')).toHaveStyle({
			aspectRatio: '4 / 3'
		});
		expect(screen.getByRole('img')).toHaveAttribute('width', '2048');
		expect(screen.getByRole('img')).toHaveAttribute('height', '1365');
	});

	it('uses the four-by-three reservation when source dimensions are invalid', () => {
		const photo = createPhoto();
		photo.source.dimensions = { width: 0, height: 1365 };
		render(PhotoCard, { props: { photo } });

		expect(document.querySelector('.aspect-ratio-box')).toHaveStyle({ aspectRatio: '4 / 3' });
		expect(screen.getByRole('img')).toHaveAttribute('width', '4');
		expect(screen.getByRole('img')).toHaveAttribute('height', '3');
	});

	it('calls the open callback with the selected photo', async () => {
		const onOpen = vi.fn();
		const photo = createPhoto();
		const user = userEvent.setup();
		render(PhotoCard, { props: { photo, onOpen } });

		await user.click(screen.getByRole('button'));

		expect(onOpen).toHaveBeenCalledWith(photo);
	});
});
