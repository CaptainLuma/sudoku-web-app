import { type Vector2 } from "../models";
import { get2DCopy } from "../arrayHelpers";

const allDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// numbers less than 1 are considered empty

type TrySolveResult = {
    valid: true
    board: number[][]
} | {
    valid: false
    reason: "no solution" | "multiple solutions found"
    board?: number[][]
} | {
    valid: false
    reason: "contains conflicting digits"
    conflictingDigits: Vector2[]
    board?: number[][]
}

/**
 * Attempts to solves a sudoku board. Validates the incoming board first
 * @param board the board to be solved (is not modified)
 * @returns a valid result and the solution if only one solution was found, or a non-valid result if multiple or no solutions were found, or if the incoming board contains conflicting digits
 */
export function trySolveSudoku(board: number[][], checkInitialDigits = true): TrySolveResult {
    const boardCopy = get2DCopy(board) // don't modify incoming board
    // verify that their are no conflicting digits in the puzzle

    if (checkInitialDigits) {
        const conflictingDigits: Vector2[] = []
        for (let y = 0; y < boardCopy.length; y++) {
            for (let x = 0; x < boardCopy[y].length; x++) {
                const digit = boardCopy[y][x]
                if (digit < 1) continue

                // to see if this digit is contained in the row, column, or box, we must first remove the digit (because the function searches the entire row/column/box including this cell)
                boardCopy[y][x] = 0
                const possibleDigits = getPossibleDigitsForCell(boardCopy, x, y)

                if (!possibleDigits.includes(digit)) {
                    conflictingDigits.push({x: x, y: y})
                }

                // place digit back
                boardCopy[y][x] = digit
            }
        }

        if (conflictingDigits.length > 0) {
            return {
                valid: false,
                reason: "contains conflicting digits",
                conflictingDigits
            }
        }
    }

    const positions: Vector2[] = []
    for (let y = 0; y < boardCopy.length; y++) {
        for (let x = 0; x < boardCopy[y].length; x++) {
            positions.push({x: x, y: y})
        }
    }

    // the initial puzzle has been verified, now check if there is only one solution
    return trySolve(boardCopy, positions, 0, true)
}

/**
 * Attempts to solves a sudoku board. Assumes the incoming board doesn't already have conflicting digits
 * @param board the board to be solved (is not modified)
 * @param rowStart the row to begin searching at (leave blank unless calling from self)
 * @returns a valid result and the solution if only one solution was found, or a non-valid result if multiple or no solutions were found
 */
export function trySolve(board: number[][], cellOrder: Vector2[], startIndex: number, checkMultipleSolutions: boolean): TrySolveResult {
    for (let i = startIndex; i < cellOrder.length; i++) {
        const pos = cellOrder[i]

        if (board[pos.y][pos.x] > 0) continue // skip filled cells
            
        // recursively attempt to solve this digit
        const possibleDigits = getPossibleDigitsForCell(board, pos.x, pos.y)

        if (possibleDigits.length == 0) {
            // no possible digits for this cell. Board is invalid
            return {
                valid: false,
                reason: "no solution",
                board: board
            }
        }

        let validResult: TrySolveResult | null = null
        for (let digit of possibleDigits) {
            let boardCopy = get2DCopy(board)

            boardCopy[pos.y][pos.x] = digit
            
            let result = trySolve(boardCopy, cellOrder, startIndex, checkMultipleSolutions)

            if (result.valid == false && result.reason == "multiple solutions found") {
                // if multiple solutions are found, return early to avoid potentially scouting through 1000's of solutions
                return result
            }

            if (result.valid) {
                if (!checkMultipleSolutions)
                    return result

                if (validResult != null) {
                    // multiple solutions found
                    return {
                        valid: false,
                        reason: "multiple solutions found",
                        board: result.board
                    }
                }

                validResult = result
            }
        }

        if (validResult) {
            return validResult
        }

        // no valid results for each digit tried, the puzzle is invalid
        return {
            valid: false,
            reason: "no solution",
        }
    }

    // no empty cells, board is solved
    return {
        valid: true,
        board: board
    }
}

export function getPossibleDigitsForCell(board: number[][], x: number, y: number): number[] {
    // get possible values for this cell
    const digitsInRow = getDigitsInRow(board, y)
    const digitsInCol = getDigitsInColumn(board, x)
    const digitsInBox = getDigitsInBox(board, x, y)
    const seenDigits = new Set([ ...digitsInRow, ...digitsInCol, ...digitsInBox ])
    
    let possibleDigits = allDigits.filter(d => !seenDigits.has(d))

    return possibleDigits
}

export function getDigitsInRow(board: number[][], y: number): Set<number> {
    const digitsFound = new Set<number>()

    for (let x = 0; x < board[y].length; x++) {
        if (board[y][x] >= 1) {
            digitsFound.add(board[y][x])
        }
    }

    return digitsFound
}

export function getDigitsInColumn(board: number[][], x: number): Set<number> {
    const digitsFound = new Set<number>()

    for (let y = 0; y < board.length; y++) {
        if (board[y][x] >= 1) {
            digitsFound.add(board[y][x])
        }
    }

    return digitsFound
}

export function getDigitsInBox(board: number[][], cellXPos: number, cellYPos: number): Set<number> {
    const digitsFound = new Set<number>()

    const boxY = cellYPos - cellYPos % 3
    const boxX = cellXPos - cellXPos % 3

    for (let y = boxY; y < boxY + 3; y++) {
        for (let x = boxX; x < boxX + 3; x++) {
            if (board[y][x] >= 1) {
                digitsFound.add(board[y][x])
            }
        }
    }

    return digitsFound
}