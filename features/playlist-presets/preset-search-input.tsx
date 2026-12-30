import { Search, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

interface PresetSearchInputProps {
	value: string;
	onChange: (value: string) => void;
	/** The form Enter submits. Without it, results are already there. */
	form?: string;
	/** At the end of the field, while it is empty. */
	help: React.ReactNode;
}

const PresetSearchInput = ({
	value,
	onChange,
	form,
	help,
}: PresetSearchInputProps) => {
	const inputRef = useRef<HTMLInputElement>(null);

	return (
		<search className="flex h-14 items-center rounded-full border-3 border-input bg-card pr-1 pl-5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-offset-3">
			<Search className="mr-3 size-5 shrink-0" aria-hidden="true" />
			<input
				ref={inputRef}
				type="search"
				form={form}
				aria-label="Search playlists, or paste a playlist link"
				placeholder="Search, or paste a link"
				autoComplete="off"
				spellCheck={false}
				enterKeyHint={form ? "go" : "search"}
				className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				// Only puts the phone keyboard away
				onKeyDown={(e) => {
					if (e.key === "Enter" && !form) e.currentTarget.blur();
				}}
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
			) : (
				help
			)}
		</search>
	);
};

export default PresetSearchInput;
