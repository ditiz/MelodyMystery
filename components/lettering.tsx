"use client";

import { useEffect, useRef } from "react";
import {
	type Box,
	type Letter,
	layoutLettering,
	type Wave,
} from "@/lib/lettering";
import { cn } from "@/lib/utils";
import { playingWave, WAVES, type WaveName } from "@/lib/waves";

interface LetteringProps {
	lines: readonly string[];
	box: Box;
	wave: WaveName;
	/** One per line, or one per letter with `colorBy`. */
	inks: readonly string[];
	colorBy?: "line" | "letter";
	/** Letters move like an equalizer. */
	playing?: boolean;
	/** Letters grow under the mouse. */
	followsPointer?: boolean;
	className?: string;
}

/** How fast letters start and stop moving, per second. */
const EASING = 7;
/** Width of the bump under the mouse, as a part of the word. */
const REACH = 0.09;

const transformOf = ({ x, y, stretch }: Letter) =>
	`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${stretch.toFixed(4)} 1)`;
// Rounded: a server and a browser do not agree on the last decimals of a sine
const sizeOf = ({ size }: Letter) => `${size.toFixed(2)}px`;
const settingsOf = ({ wdth }: Letter) =>
	`"wght" 900, "wdth" ${wdth.toFixed(1)}`;

/**
 * Decorative: whatever it says has to be written for screen readers elsewhere.
 */
const Lettering = ({
	lines,
	box,
	wave,
	inks,
	colorBy = "line",
	playing = false,
	followsPointer = false,
	className,
}: LetteringProps) => {
	const svgRef = useRef<SVGSVGElement>(null);
	const { width, height, gap } = box;
	const text = lines.join("\n");

	const playingRef = useRef(playing);
	const wakeRef = useRef<() => void>(null);

	useEffect(() => {
		const svg = svgRef.current;
		if (!svg || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		const words = text.split("\n");
		const rest = WAVES[wave];
		const pointer = { x: 0.5, target: 0.5, strength: 0, isOver: false };
		let energy = 0;
		let frame = 0;
		let before = 0;

		const draw = (moving: Wave) => {
			const letters = layoutLettering(words, { width, height, gap }, moving);
			letters.forEach((letter, i) => {
				const element = svg.children[i] as SVGTextElement;
				element.setAttribute("transform", transformOf(letter));
				element.style.fontSize = sizeOf(letter);
				element.style.fontVariationSettings = settingsOf(letter);
			});
		};

		const tick = (now: number) => {
			const elapsed = Math.min(0.05, (now - before) / 1000);
			before = now;
			const step = 1 - Math.exp(-EASING * elapsed);

			energy += ((playingRef.current ? 1 : 0) - energy) * step;
			pointer.x += (pointer.target - pointer.x) * step * 1.6;
			pointer.strength += ((pointer.isOver ? 1 : 0) - pointer.strength) * step;

			const isMoving =
				playingRef.current ||
				pointer.isOver ||
				Math.max(energy, pointer.strength) > 0.002;
			if (!isMoving) {
				draw(rest);
				frame = 0;
				return;
			}

			const music = playingWave(now / 1000);
			draw((x) => {
				const level = rest(x) + (music(x) - rest(x)) * energy;
				const bump = Math.exp(-(((x - pointer.x) / REACH) ** 2));
				return level + (1 - level) * bump * pointer.strength;
			});
			frame = requestAnimationFrame(tick);
		};

		const wake = () => {
			if (frame) return;
			before = performance.now();
			frame = requestAnimationFrame(tick);
		};
		const handleMove = (event: PointerEvent) => {
			const { left, width: shown } = svg.getBoundingClientRect();
			pointer.target = (event.clientX - left) / shown;
			if (!pointer.isOver) pointer.x = pointer.target;
			pointer.isOver = true;
			wake();
		};
		const handleLeave = () => {
			pointer.isOver = false;
		};

		wakeRef.current = wake;
		if (playingRef.current) wake();
		if (followsPointer) {
			svg.addEventListener("pointermove", handleMove);
			svg.addEventListener("pointerleave", handleLeave);
		}

		return () => {
			cancelAnimationFrame(frame);
			wakeRef.current = null;
			svg.removeEventListener("pointermove", handleMove);
			svg.removeEventListener("pointerleave", handleLeave);
		};
	}, [text, width, height, gap, wave, followsPointer]);

	useEffect(() => {
		playingRef.current = playing;
		if (playing) wakeRef.current?.();
	}, [playing]);

	return (
		<svg
			// Letters are moved behind React's back: start afresh with other ones
			key={text}
			ref={svgRef}
			aria-hidden="true"
			viewBox={`0 0 ${width} ${height}`}
			className={cn(
				"lettering block w-full select-none overflow-visible",
				className,
			)}
		>
			{layoutLettering(lines, box, WAVES[wave]).map((letter, i) => (
				<text
					// biome-ignore lint/suspicious/noArrayIndexKey: letters have no other identity
					key={i}
					transform={transformOf(letter)}
					fill={inks[(colorBy === "letter" ? i : letter.line) % inks.length]}
					style={
						{
							"--i": i,
							fontSize: sizeOf(letter),
							fontVariationSettings: settingsOf(letter),
						} as React.CSSProperties
					}
				>
					{letter.char}
				</text>
			))}
		</svg>
	);
};

export default Lettering;
