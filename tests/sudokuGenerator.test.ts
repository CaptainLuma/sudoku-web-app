import { describe, expect, it } from "vitest";
import { generateRandomPuzzle, getValidFilledSudoku } from "../src/generator/sudokuGenerator"
import { trySolveSudoku } from "../src/solver/sudokuSolver";

describe("getValidFilledSudoku", () => {
    it("should return a non-empty board", () => {
        for (let i = 0; i < 250; i++) {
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
    it("should generate a valid puzzle with 30 desired digits", () => {
        const desiredNumDigits = 30
        const numTimesToTest = 25
        for (let i = 0; i < numTimesToTest; i++) {
            const puzzle = generateRandomPuzzle(9, desiredNumDigits)

            expect(puzzle).not.toBe(null)
            if (!puzzle) return

            const result = trySolveSudoku(puzzle);

            expect(result.valid, (!result.valid ? result.reason : "")).toBe(true);
            
            if (result.valid) {
                expect(result.board).not.toBeNull();
            }

            const numDigits = puzzle.flat().reduce((total, digit) => {
                if (digit > 0) return total + 1
                return total
            }, 0)
            console.log(`generated puzzle. Desired digits: ${desiredNumDigits}. \tRecieved: ${numDigits}`)
        }
    })

    it("should generate a valid puzzle with 25 desired digits", () => {
        const desiredNumDigits = 25
        const numTimesToTest = 25
        for (let i = 0; i < numTimesToTest; i++) {
            const puzzle = generateRandomPuzzle(9, desiredNumDigits)

            expect(puzzle).not.toBe(null)
            if (!puzzle) return

            const result = trySolveSudoku(puzzle);

            expect(result.valid, (!result.valid ? result.reason : "")).toBe(true);
            
            if (result.valid) {
                expect(result.board).not.toBeNull();
            }

            const numDigits = puzzle.flat().reduce((total, digit) => {
                if (digit > 0) return total + 1
                return total
            }, 0)
            console.log(`generated puzzle. Desired digits: ${desiredNumDigits}. \tRecieved: ${numDigits}`)
        }
    })

    it("should generate a valid puzzle with no set desired digits", () => {
        const numTimesToTest = 25
        for (let i = 0; i < numTimesToTest; i++) {
            const puzzle = generateRandomPuzzle(9)

            expect(puzzle).not.toBe(null)
            if (!puzzle) return

            const result = trySolveSudoku(puzzle);

            expect(result.valid, (!result.valid ? result.reason : "")).toBe(true);
            
            if (result.valid) {
                expect(result.board).not.toBeNull();
            }

            const numDigits = puzzle.flat().reduce((total, digit) => {
                if (digit > 0) return total + 1
                return total
            }, 0)
            console.log(`generated puzzle. Desired digits: least. \tRecieved: ${numDigits}`)
        }
    })
})