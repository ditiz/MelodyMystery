/**
 * Adds what the players and Trystero need, and iPhones only have since iOS 17.4
 * (March 2024). Next does not add them, and nothing plays without. To call
 * before anything else.
 */
export function completeBrowser() {
	Promise.withResolvers ??= function withResolvers<T>() {
		let resolve!: (value: T | PromiseLike<T>) => void;
		let reject!: (reason?: unknown) => void;
		const promise = new Promise<T>((yes, no) => {
			resolve = yes;
			reject = no;
		});
		return { promise, resolve, reject };
	};

	AbortSignal.any ??= (signals: Iterable<AbortSignal>) => {
		const either = new AbortController();
		for (const signal of signals) {
			const follow = () => either.abort(signal.reason);
			if (signal.aborted) follow();
			else
				signal.addEventListener("abort", follow, {
					once: true,
					signal: either.signal,
				});
		}
		return either.signal;
	};
}
