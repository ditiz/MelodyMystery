import { ToggleGroup } from "radix-ui";
import { cn } from "@/lib/utils";

interface OptionToggleProps<T extends string> {
	label: string;
	options: readonly (readonly [value: T, label: string])[];
	value: T;
	onChange: (value: T) => void;
	/** The large one takes the whole width of a phone. */
	size?: "default" | "lg";
}

/** A few options side by side, one of them always selected. */
const OptionToggle = <T extends string>({
	label,
	options,
	value,
	onChange,
	size = "default",
}: OptionToggleProps<T>) => (
	<ToggleGroup.Root
		type="single"
		aria-label={label}
		value={value}
		// Clicking the selected one would otherwise unselect it
		onValueChange={(next) => next && onChange(next as T)}
		className={cn(
			"flex rounded-full bg-secondary p-1",
			size === "lg" ? "h-12 w-full lg:h-14 lg:w-fit" : "h-11 w-fit",
		)}
	>
		{options.map(([option, text]) => (
			<ToggleGroup.Item
				key={option}
				value={option}
				className={cn(
					"whitespace-nowrap rounded-full font-semibold text-muted-foreground transition-colors hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
					size === "lg" ? "flex-1 px-1 max-lg:text-sm lg:px-5" : "px-4",
				)}
			>
				{text}
			</ToggleGroup.Item>
		))}
	</ToggleGroup.Root>
);

export default OptionToggle;
