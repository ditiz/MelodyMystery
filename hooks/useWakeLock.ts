import { useEffect } from "react";

/** Keeps the screen on, where the browser allows it. */
export function useWakeLock(isOn: boolean) {
	useEffect(() => {
		if (!isOn || !("wakeLock" in navigator)) return;

		let left = false;
		let lock: WakeLockSentinel | undefined;
		const ask = async () => {
			if (document.visibilityState !== "visible") return;
			// Refused when the battery is low
			lock = await navigator.wakeLock.request("screen").catch(() => undefined);
			if (left) lock?.release();
		};
		ask();
		// The browser takes it back when the page is hidden
		document.addEventListener("visibilitychange", ask);

		return () => {
			left = true;
			document.removeEventListener("visibilitychange", ask);
			lock?.release();
		};
	}, [isOn]);
}
