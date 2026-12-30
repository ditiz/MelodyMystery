import { useLayoutEffect, useRef } from "react";

/** The second tap of a double tap comes before this. */
const DOUBLE_TAP = 400;

/**
 * For the screens that replace each other in one page. The first tap of a
 * double tap changes the screen, and the second one would press what is now
 * under the finger: after Join, it was Leave.
 *
 * @param screen another one for each screen. Null when it must answer at once.
 */
export function useTapGuard(screen: string | null) {
	const shownAtRef = useRef(0);

	useLayoutEffect(() => {
		shownAtRef.current = screen ? performance.now() : 0;
	}, [screen]);

	return (event: React.MouseEvent) => {
		const { current: shownAt } = shownAtRef;
		if (!shownAt || performance.now() - shownAt > DOUBLE_TAP) return;
		event.preventDefault();
		event.stopPropagation();
	};
}
