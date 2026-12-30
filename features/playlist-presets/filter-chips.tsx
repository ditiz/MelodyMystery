"use client";

import { ToggleGroup } from "radix-ui";

interface FilterChipsProps {
	label: string;
	value: string | null;
	onChange: (value: string | null) => void;
	options: { value: string; label: string; isEmpty: boolean }[];
}

/** Chips that flow with those of the other groups around them. */
const FilterChips = ({ label, value, onChange, options }: FilterChipsProps) => (
	<ToggleGroup.Root
		type="single"
		aria-label={label}
		value={value ?? ""}
		onValueChange={(next) => onChange(next || null)}
		className="contents"
	>
		{options.map((option) => (
			<ToggleGroup.Item
				key={option.value}
				value={option.value}
				// The selected one can always be turned off
				disabled={option.isEmpty && option.value !== value}
				className="h-10 shrink-0 rounded-full bg-secondary px-4 font-semibold text-sm transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
			>
				{option.label}
			</ToggleGroup.Item>
		))}
	</ToggleGroup.Root>
);

export default FilterChips;
