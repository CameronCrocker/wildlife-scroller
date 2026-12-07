import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import PhotoMetaOverlay from './PhotoMetaOverlay.svelte';
import type { PhotoItem } from '#lib/types/photos';

function createPhoto(overrides: Partial<PhotoItem> = {}): PhotoItem {
	return {
		id: 1,
		uuid: 'test-photo',
		photoId: 1,
		observedAt: null,
		title: 'Grey Heron',
		alt: 'Grey Heron — Ardea cinerea',
		description: null,
		locationName: 'Calp, Alicante, Spain',
		latitude: null,
		longitude: null,
		speciesName: 'Ardea cinerea',
		commonName: 'Grey Heron',
		iconicTaxonName: 'Aves',
		observerName: null,
		observerLogin: null,
		sourceUrl: 'https://www.inaturalist.org/observations/1',
		source: {
			photoId: 1,
			licenceCode: null,
			originalUrl: 'https://example.com/original.jpg',
			squareUrl: 'https://example.com/square.jpg',
			smallUrl: 'https://example.com/small.jpg',
			mediumUrl: 'https://example.com/medium.jpg',
			largeUrl: 'https://example.com/large.jpg',
			attribution: '',
			dimensions: { width: 2048, height: 1365 }
		},
		...overrides
	};
}

describe('PhotoMetaOverlay', () => {
	it('renders identification and location in the paper caption with a taxon badge over the image', () => {
		const { container } = render(PhotoMetaOverlay, { props: { photo: createPhoto() } });

		expect(screen.getByRole('heading', { name: 'Grey Heron' })).toBeInTheDocument();
		expect(screen.getByText('Ardea cinerea')).toBeInTheDocument();
		expect(screen.getByText('Aves')).toBeInTheDocument();
		expect(screen.getByText('Calp, Alicante, Spain')).toBeInTheDocument();
		expect(container.querySelector('.caption')).toContainElement(
			screen.getByText('Calp, Alicante, Spain')
		);
		expect(container.querySelector('.image-overlay')).toContainElement(screen.getByText('Aves'));
	});

	it('keeps compact copy limited to the primary name and optional hover taxon', () => {
		const { container } = render(PhotoMetaOverlay, {
			props: {
				photo: createPhoto({ title: 'Observation title', commonName: 'Penguin' }),
				compact: true
			}
		});

		expect(screen.getByRole('heading', { name: 'Penguin' })).toBeInTheDocument();
		expect(screen.queryByText('Observation title')).not.toBeInTheDocument();
		expect(screen.queryByText('Ardea cinerea')).not.toBeInTheDocument();
		expect(screen.queryByText('Calp, Alicante, Spain')).not.toBeInTheDocument();
		expect(container.querySelector('.compact-taxon')).toBeInTheDocument();
		expect(container.querySelector('.caption')).not.toBeInTheDocument();
	});

	it('falls back to the scientific species name when no common name is available', () => {
		render(PhotoMetaOverlay, {
			props: { photo: createPhoto({ commonName: null }), compact: true }
		});

		expect(screen.getByRole('heading', { name: 'Ardea cinerea' })).toBeInTheDocument();
	});

	it('falls back through taxon and the generic title in compact view', async () => {
		const { rerender } = render(PhotoMetaOverlay, {
			props: {
				photo: createPhoto({ commonName: null, speciesName: null, iconicTaxonName: 'Aves' }),
				compact: true
			}
		});

		expect(screen.getByRole('heading', { name: 'Aves' })).toBeInTheDocument();

		await rerender({
			photo: createPhoto({
				title: 'Wildlife observation',
				commonName: null,
				speciesName: null,
				iconicTaxonName: null
			}),
			compact: true
		});
		expect(screen.getByRole('heading', { name: 'Wildlife observation' })).toBeInTheDocument();
	});

	it('omits species text when it duplicates the title', () => {
		render(PhotoMetaOverlay, {
			props: {
				photo: createPhoto({
					title: 'Ardea cinerea',
					commonName: null,
					speciesName: 'Ardea cinerea'
				})
			}
		});

		expect(screen.getByRole('heading', { name: 'Ardea cinerea' })).toBeInTheDocument();
		expect(screen.queryByText('Ardea cinerea', { selector: 'em' })).not.toBeInTheDocument();
	});

	it('keeps complete long caption values available when their display is clamped', () => {
		const primaryName = 'A very long common name for an extraordinary bird species';
		const locationName = 'A very long observation location across a broad landscape';
		render(PhotoMetaOverlay, {
			props: {
				photo: createPhoto({
					title: primaryName,
					commonName: primaryName,
					speciesName: null,
					locationName
				})
			}
		});

		expect(screen.getByRole('heading', { name: primaryName })).toHaveAttribute(
			'title',
			primaryName
		);
		expect(screen.getByText(locationName)).toHaveAttribute('title', locationName);
	});

	it('omits optional tags and species copy when unavailable', () => {
		render(PhotoMetaOverlay, {
			props: {
				photo: createPhoto({ iconicTaxonName: null, locationName: null, speciesName: null })
			}
		});

		expect(screen.queryByText('Aves')).not.toBeInTheDocument();
		expect(screen.queryByText('Calp, Alicante, Spain')).not.toBeInTheDocument();
		expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
	});
});
