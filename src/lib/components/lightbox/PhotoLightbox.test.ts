import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
	afterEach(() => {
		vi.unstubAllGlobals();
	});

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

	it('preloads only the adjacent photos and releases those requests on unmount', () => {
		const preloadedImages: Array<{
			src: string;
			srcset: string;
			sizes: string;
			decoding: string;
			loading: string;
			fetchPriority: string;
			removeAttribute: (name: string) => void;
		}> = [];
		class MockImage {
			src = '';
			srcset = '';
			sizes = '';
			decoding = '';
			loading = '';
			fetchPriority = '';

			constructor() {
				preloadedImages.push(this);
			}

			removeAttribute(name: string) {
				if (name === 'src') this.src = '';
				if (name === 'srcset') this.srcset = '';
			}
		}
		vi.stubGlobal('Image', MockImage);
		const previousPhoto = { ...createPhoto(), id: 0 };
		const nextPhoto = {
			...createPhoto(),
			id: 2,
			source: {
				...createPhoto().source,
				originalUrl: 'https://example.com/next.jpg'
			}
		};
		const { unmount } = render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				previousPhoto,
				nextPhoto,
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});

		expect(preloadedImages).toHaveLength(2);
		expect(preloadedImages.map((image) => image.src)).toEqual([
			previousPhoto.source.originalUrl,
			nextPhoto.source.originalUrl
		]);
		expect(preloadedImages[1].srcset).toContain('https://example.com/large.jpg 1024w');
		expect(preloadedImages[1].sizes).toBe(
			'(max-width: 760px) calc(100vw - 2rem), calc(75vw - 4rem)'
		);
		expect(preloadedImages[1]).toMatchObject({
			decoding: 'async',
			loading: 'eager',
			fetchPriority: 'low'
		});

		unmount();
		expect(preloadedImages.map((image) => image.src)).toEqual(['', '']);
		expect(preloadedImages.map((image) => image.srcset)).toEqual(['', '']);
	});

	it('waits for image decoding before revealing it and reports decode failures', async () => {
		let resolveDecode!: () => void;
		const decode = vi.fn(
			() =>
				new Promise<void>((resolve) => {
					resolveDecode = resolve;
				})
		);
		const { container } = render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});
		const image = container.querySelector('.media img')!;
		Object.defineProperty(image, 'decode', { value: decode });

		await fireEvent.load(image);
		expect(decode).toHaveBeenCalledOnce();
		expect(container.querySelector('[aria-label="Loading photo"]')).toBeInTheDocument();
		expect(image).not.toHaveClass('loaded');

		resolveDecode();
		await waitFor(() => {
			expect(container.querySelector('[aria-label="Loading photo"]')).not.toBeInTheDocument();
			expect(image).toHaveClass('loaded');
		});
	});

	it('keeps recently decoded photos from showing the loader when revisited', async () => {
		const photo = createPhoto();
		const nextPhoto = {
			...createPhoto(),
			id: 2,
			title: 'Wildlife 2',
			source: {
				...createPhoto().source,
				originalUrl: 'https://example.com/2/original.jpg'
			}
		};
		const { container, rerender } = render(PhotoLightbox, {
			props: {
				photo,
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});
		const image = container.querySelector('.media img')!;
		Object.defineProperty(image, 'decode', { value: vi.fn().mockResolvedValue(undefined) });

		await fireEvent.load(image);
		await waitFor(() => expect(image).toHaveClass('loaded'));

		await rerender({
			photo: nextPhoto,
			onClose: vi.fn(),
			onPrevious: vi.fn(),
			onNext: vi.fn()
		});
		expect(container.querySelector('[aria-label="Loading photo"]')).toBeInTheDocument();

		await rerender({
			photo,
			onClose: vi.fn(),
			onPrevious: vi.fn(),
			onNext: vi.fn()
		});
		expect(container.querySelector('[aria-label="Loading photo"]')).not.toBeInTheDocument();
		expect(image).toHaveClass('loaded');
	});

	it('shows an accessible error when decoding the selected photo fails', async () => {
		const { container } = render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});
		const image = container.querySelector('.media img')!;
		Object.defineProperty(image, 'decode', {
			value: () => Promise.reject(new Error('Invalid image data'))
		});

		await fireEvent.load(image);

		expect(
			await screen.findByRole('button', {
				name: 'This photo could not be loaded. Click to retry'
			})
		).toBeInTheDocument();
		expect(container.querySelector('[aria-label="Loading photo"]')).not.toBeInTheDocument();
		expect(image).not.toHaveClass('loaded');
	});

	it('retries a failed image and reports when the retry is in progress', async () => {
		const user = userEvent.setup();
		const { container } = render(PhotoLightbox, {
			props: {
				photo: createPhoto(),
				onClose: vi.fn(),
				onPrevious: vi.fn(),
				onNext: vi.fn()
			}
		});
		const originalImage = container.querySelector('.media img')!;
		await fireEvent.error(originalImage);

		const retryButton = screen.getByRole('button', {
			name: 'This photo could not be loaded. Click to retry'
		});
		expect(retryButton.closest('[role="alert"]')).toBeInTheDocument();
		expect(retryButton.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

		await user.click(retryButton);

		const retryingButton = screen.getByRole('button', { name: 'Retrying photo…' });
		expect(retryingButton).toHaveAttribute('aria-disabled', 'true');
		expect(retryingButton.closest('[role="status"]')).toBeInTheDocument();
		expect(container.querySelector('[aria-label="Loading photo"]')).toBeInTheDocument();

		const retriedImage = container.querySelector('.media img')!;
		expect(retriedImage).not.toBe(originalImage);
		Object.defineProperty(retriedImage, 'decode', {
			value: vi.fn().mockResolvedValue(undefined)
		});
		await fireEvent.load(retriedImage);

		await waitFor(() => {
			expect(retriedImage).toHaveClass('loaded');
			expect(screen.queryByRole('button', { name: 'Retrying photo…' })).not.toBeInTheDocument();
			expect(
				screen.queryByRole('button', { name: 'This photo could not be loaded. Click to retry' })
			).not.toBeInTheDocument();
		});
	});
});
