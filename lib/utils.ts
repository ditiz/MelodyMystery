import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { GRADIENTS } from "./constants";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export const getGradient = (index: number) => {
	return GRADIENTS[index % GRADIENTS.length];
};
