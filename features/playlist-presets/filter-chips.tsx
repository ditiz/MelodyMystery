"use client";

import { ToggleGroup } from "radix-ui";

interface FilterChipsProps {
	label: string;
	value: string | null;
	onChange: (value: string | null) => void;
	options: { value: string; label: string; isEmpty: boolean }[];
}

/** One line to scroll on a phone, as many as needed on a wide screen. */
const FilterChips = ({ label, value, onChange, options }: FilterChipsProps) => (
	<ToggleGroup.Root
		type="single"
		aria-label={label}
		value={value ?? ""}
		onValueChange={(next) => onChange(next || null)}
		className="no-scrollbar flex gap-2 overflow-x-auto py-1.5 max-lg:bleed lg:flex-wrap lg:overflow-visible"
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
