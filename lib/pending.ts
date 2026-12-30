/** One pending call to a player, settled by whichever event comes first. */
export function createPending<T>(ms: number, timeoutError: () => Error) {
	const { promise, resolve, reject } = Promise.withResolvers<T>();
	const timer = setTimeout(() => reject(timeoutError()), ms);
	const clear = () => clearTimeout(timer);
	promise.then(clear, clear);
	return { promise, resolve, reject };
}
