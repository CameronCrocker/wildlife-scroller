import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import VirtualGrid from './VirtualGrid.svelte';
import type { PhotoItem } from '#lib/types/photos';
import { PHOTO_CARD_CAPTION_HEIGHT } from './photoAspectRatio';

afterEach(() => vi.restoreAllMocks());

function createPhoto(id: number): PhotoItem {
	return {
		id,
		uuid: `photo-${id}`,
		photoId: id,
		observedAt: null,
		title: `Observation ${id}`,
		alt: `Observation ${id}`,
		description: null,
		locationName: null,
		latitude: null,
		longitude: null,
		speciesName: null,
		commonName: null,
		iconicTaxonName: null,
		observerName: null,
		observerLogin: null,
		sourceUrl: `https://example.test/observations/${id}`,
		source: {
			photoId: id,
			licenceCode: null,
			originalUrl: `https://example.test/${id}/original.jpg`,
			squareUrl: `https://example.test/${id}/square.jpg`,
			smallUrl: `https://example.test/${id}/small.jpg`,
			mediumUrl: `https://example.test/${id}/medium.jpg`,
			largeUrl: `https://example.test/${id}/large.jpg`,
			attribution: '',
			dimensions: { width: 4, height: 3 }
		}
	};
}

describe('VirtualGrid', () => {
	it('renders thirty skeleton placeholders while the initial page loads', () => {
		const { container } = render(VirtualGrid, {
			props: { items: [], viewMode: 'normal', loadingCount: 30 }
		});

		expect(screen.getByLabelText('Loading wildlife observations')).toHaveAttribute(
			'aria-busy',
			'true'
		);
		expect(container.querySelectorAll('.skeleton-card')).toHaveLength(30);
		expect(container.querySelectorAll('.polaroid-skeleton')).toHaveLength(30);
		expect(container.querySelector('.polaroid-skeleton__caption')).toHaveStyle({
			height: `${PHOTO_CARD_CAPTION_HEIGHT}px`
		});
	});

	it('virtualises uniform-height rows with total spacing', async () => {
		vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
		const items = Array.from({ length: 300 }, (_, index) => createPhoto(index));
		items[21].source.dimensions = { width: 1, height: 2 };
		const { container } = render(VirtualGrid, { props: { items, viewMode: 'normal' } });
		await tick();
		const gridContainer = container.querySelector('.virtual-grid') as HTMLDivElement;
		const grid = container.querySelector('.grid') as HTMLDivElement;
		Object.defineProperty(gridContainer, 'clientWidth', { configurable: true, value: 1200 });
		Object.defineProperty(window, 'scrollY', { configurable: true, value: 3100 });
		grid.style.gap = '20px';
		gridContainer.getBoundingClientRect = () => ({
			x: 0,
			y: -3100,
			top: -3100,
			left: 0,
			right: 1200,
			bottom: 0,
			width: 1200,
			height: 3100,
			toJSON: () => ({})
		});

		window.dispatchEvent(new Event('resize'));
		window.dispatchEvent(new Event('scroll'));
		await tick();
		await tick();

		expect(screen.getByRole('button', { name: 'View Observation 21' })).toBeInTheDocument();
		expect(container.querySelectorAll('.virtual-grid__row')).toHaveLength(9);
		expect(container.querySelectorAll('.photo-card')).toHaveLength(27);
		expect(container.querySelector('.virtual-grid__row')).toHaveStyle({
			transform: 'translateY(1656px)'
		});
		expect(
			Number.parseFloat(
				(container.querySelector('.virtual-grid__content') as HTMLDivElement).style.height
			)
		).toBeCloseTo(41380);
	});

	it('recalculates row sizing when the responsive column count changes', async () => {
		vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
		const { container } = render(VirtualGrid, {
			props: {
				items: Array.from({ length: 90 }, (_, index) => createPhoto(index)),
				viewMode: 'normal'
			}
		});
		await tick();

		const gridContainer = container.querySelector('.virtual-grid') as HTMLDivElement;
		const grid = container.querySelector('.grid') as HTMLDivElement;
		Object.defineProperty(gridContainer, 'clientWidth', { configurable: true, value: 1200 });
		Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
		grid.style.gap = '20px';
		window.dispatchEvent(new Event('resize'));
		await tick();

		Object.defineProperty(gridContainer, 'clientWidth', { configurable: true, value: 1100 });
		window.dispatchEvent(new Event('resize'));
		await tick();
		expect(
			Number.parseFloat(
				(container.querySelector('.virtual-grid__content') as HTMLDivElement).style.height
			)
		).toBeCloseTo(11650);

		Object.defineProperty(gridContainer, 'clientWidth', { configurable: true, value: 600 });
		window.dispatchEvent(new Event('resize'));
		await tick();
		await tick();

		const firstRow = container.querySelector('.virtual-grid__row') as HTMLDivElement;
		expect(firstRow.style.getPropertyValue('--columns')).toBe('1');
		expect(firstRow.style.height).toBe('554px');
		expect(container.querySelectorAll('.virtual-grid__row').length).toBeLessThan(90);
		expect(
			Number.parseFloat(
				(container.querySelector('.virtual-grid__content') as HTMLDivElement).style.height
			)
		).toBeCloseTo(51640);
	});

	it('virtualises compact items in full responsive rows', async () => {
		const { container } = render(VirtualGrid, {
			props: {
				items: Array.from({ length: 21 }, (_, index) => createPhoto(index)),
				viewMode: 'compact'
			}
		});
		await tick();

		const gridContainer = container.querySelector('.virtual-grid') as HTMLDivElement;
		Object.defineProperty(gridContainer, 'clientWidth', { configurable: true, value: 1400 });
		window.dispatchEvent(new Event('resize'));
		await tick();
		await tick();

		expect(gridContainer).toHaveClass('compact-view');
		expect(container.querySelector('.virtual-grid__row')).toHaveStyle({
			'--columns': '7',
			'--row-count': '2',
			height: '300px'
		});
		expect(container.querySelectorAll('.photo-card--compact')).toHaveLength(21);
		expect(screen.getByRole('heading', { name: 'Observation 0' })).toBeInTheDocument();
	});

	it('keeps compact tile geometry stable as the pointer moves between photos', async () => {
		vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
		const items = Array.from({ length: 14 }, (_, index) => createPhoto(index));
		const onOpen = vi.fn();
		const { container } = render(VirtualGrid, {
			props: { items, viewMode: 'compact', onOpen }
		});
		await tick();

		const gridContainer = container.querySelector('.virtual-grid') as HTMLDivElement;
		Object.defineProperty(gridContainer, 'clientWidth', { configurable: true, value: 1400 });
		window.dispatchEvent(new Event('resize'));
		await tick();

		const button = screen.getByRole('button', { name: 'View Observation 13' });
		const hoveredTile = button.closest('.virtual-grid__tile') as HTMLDivElement;
		const firstPhoto = screen
			.getByRole('button', { name: 'View Observation 0' })
			.closest('.virtual-grid__tile') as HTMLDivElement;
		const image = button.querySelector('img');
		const row = hoveredTile.closest('.virtual-grid__row');
		fireEvent.mouseEnter(hoveredTile);
		await tick();

		expect(hoveredTile.style.gridColumn).toBe('');
		expect(hoveredTile.style.gridRow).toBe('');

		fireEvent.mouseLeave(hoveredTile);
		fireEvent.mouseEnter(firstPhoto);
		await tick();

		expect(hoveredTile.closest('.virtual-grid__row')).toBe(row);
		expect(firstPhoto.closest('.virtual-grid__row')).toBe(row);
		expect(button.querySelector('img')).toBe(image);
		expect(container.querySelectorAll('.photo-card--compact')).toHaveLength(14);

		fireEvent.click(button);
		expect(onOpen).toHaveBeenCalledWith(items[13]);
	});
});
