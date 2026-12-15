import { describe, expect, it } from "vitest";
import { generateRandomPuzzle, getValidFilledSudoku } from "../src/generator/sudokuGenerator"
import { trySolveSudoku } from "../src/solver/sudokuSolver";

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

describe("generateRandomPuzzle", () => {
    it("should generate a valid puzzle with 30 digits", () => {
        for (let i = 0; i < 50; i++) {
            const puzzle = generateRandomPuzzle(9, 30)

            expect(puzzle).not.toBe(null)
            if (!puzzle) return

            const result = trySolveSudoku(puzzle);

            expect(result.valid, (!result.valid ? result.reason : "")).toBe(true);
            
            if (result.valid) {
                expect(result.board).not.toBeNull();
            }
        }
    })

    it("should generate a valid puzzle with 25 digits", () => {
        const puzzle = generateRandomPuzzle(9, 25)

        expect(puzzle).not.toBe(null)
        if (!puzzle) return

        const result = trySolveSudoku(puzzle);

        expect(result.valid, (!result.valid ? result.reason : "")).toBe(true);
        
        if (result.valid) {
            expect(result.board).not.toBeNull();
        }
    })
})