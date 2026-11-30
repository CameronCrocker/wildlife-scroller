import { render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FeedSentinel from './FeedSentinel.svelte';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('FeedSentinel', () => {
	it('does not observe when disabled', () => {
		const observe = vi.fn();
		const disconnect = vi.fn();
		const IntersectionObserverMock = vi.fn(function (
			this: IntersectionObserver
		): IntersectionObserver {
			Object.assign(this, { observe, disconnect });
			return this;
		});
		vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);

		render(FeedSentinel, {
			props: { disabled: true, onVisible: vi.fn() }
		});

		expect(IntersectionObserverMock).not.toHaveBeenCalled();
		expect(observe).not.toHaveBeenCalled();
		expect(disconnect).not.toHaveBeenCalled();
	});

	it('observes and invokes onVisible for an intersecting sentinel', () => {
		let observerCallback: IntersectionObserverCallback | undefined;
		const observe = vi.fn();
		const disconnect = vi.fn();
		const IntersectionObserverMock = vi.fn(function (
			this: IntersectionObserver,
			callback: IntersectionObserverCallback
		): IntersectionObserver {
			observerCallback = callback;
			Object.assign(this, { observe, disconnect });
			return this;
		});
		vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
		const onVisible = vi.fn();

		render(FeedSentinel, { props: { onVisible } });

		expect(IntersectionObserverMock).toHaveBeenCalled();
		expect(observe).toHaveBeenCalledTimes(1);
		observerCallback?.(
			[{ isIntersecting: true } as IntersectionObserverEntry],
			{} as IntersectionObserver
		);
		expect(onVisible).toHaveBeenCalledTimes(1);
	});
});
