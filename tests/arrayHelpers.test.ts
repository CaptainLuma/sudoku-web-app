import { describe, expect, it } from "vitest";
import { tryRemoveElement } from "../src/arrayHelpers";

describe("tryRemoveElement", () => {
    it("removes the element and returns true when it exists", () => {
        const array = [1, 2, 3];

        const result = tryRemoveElement(array, 2);

        expect(result).toBe(true);
        expect(array).toEqual([1, 3]);
    });

    it("does not modify the array and returns false when the element does not exist", () => {
        const array = [1, 2, 3];

        const result = tryRemoveElement(array, 4);

        expect(result).toBe(false);
        expect(array).toEqual([1, 2, 3]);
    });

    it("removes only the first matching element", () => {
        const array = [1, 2, 2, 3];

        const result = tryRemoveElement(array, 2);

        expect(result).toBe(true);
        expect(array).toEqual([1, 2, 3]);
    });

    it("does not modify an empty array and returns false", () => {
        const array: number[] = [];

        const result = tryRemoveElement(array, 1);

        expect(result).toBe(false);
        expect(array).toEqual([]);
    });
});
