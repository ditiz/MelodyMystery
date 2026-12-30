import { Search, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

interface PresetSearchInputProps {
	value: string;
	onChange: (value: string) => void;
}

const PresetSearchInput = ({ value, onChange }: PresetSearchInputProps) => {
	const inputRef = useRef<HTMLInputElement>(null);

	return (
		<search className="flex h-14 items-center rounded-full border-3 border-input bg-card pr-1 pl-5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-offset-3 lg:max-xl:max-w-2xl xl:flex-1">
			<Search className="mr-3 size-5 shrink-0" aria-hidden="true" />
			<input
				ref={inputRef}
				type="search"
				aria-label="Search playlists"
				placeholder="A style, a decade, an artist"
				autoComplete="off"
				spellCheck={false}
				enterKeyHint="search"
				className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				// Results are already there: this only puts the phone keyboard away
				onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
			/>
			{value ? (
				<Button
					variant="ghost"
					size="icon"
					aria-label="Clear the search"
					onClick={() => {
						onChange("");
						inputRef.current?.focus();
					}}
				>
					<X />
				</Button>
			) : null}
		</search>
	);
};

export default PresetSearchInput;
