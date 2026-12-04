import { describe, expect, it } from "vitest";
import { getValidFilledSudoku } from "../src/generator/sudokuGenerator"

describe("getValidFilledSudoku", () => {
    it("should return a non-empty board", () => {
        for (let i = 0; i < 100; i++) {
            const size = 9
            const filledBoard = getValidFilledSudoku(size)

            let emptyFound = false
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    if (filledBoard[y][x] == 0) {
                        emptyFound = true
                        break
                    }
                }
            }

            expect(emptyFound).toBe(false)
        }
    })
})