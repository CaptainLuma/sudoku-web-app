import { type Vector2 } from "../models";

const allDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// numbers less than 1 are considered empty

type TrySolveResult = {
    valid: true
    board: number[][]
} | {
    valid: false
    reason: "no solution" | "multiple solutions found"
} | {
    valid: false
    reason: "contains conflicting digits"
    conflictingDigits: Vector2[]
}

function get2DCopy<T>(arr: T[][]): T[][] {
    return arr.map(row => [...row]);
}

/**
 * Attempts to solves a sudoku board. Validates the incoming board first
 * @param board the board to be solved (is not modified)
 * @returns a valid result and the solution if only one solution was found, or a non-valid result if multiple or no solutions were found, or if the incoming board contains conflicting digits
 */
export function trySolveSudoku(board: number[][]): TrySolveResult {
    const boardCopy = get2DCopy(board) // don't modify incoming board
    // verify that their are no conflicting digits in the puzzle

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

    // the initial puzzle has been verified, now check if there is only one solution
    return trySolve(boardCopy)
}

/**
 * Attempts to solves a sudoku board. Assumes the incoming board doesn't already have conflicting digits
 * @param board the board to be solved (is not modified)
 * @param rowStart the row to begin searching at (leave blank unless calling from self)
 * @returns a valid result and the solution if only one solution was found, or a non-valid result if multiple or no solutions were found
 */
export function trySolve(board: number[][], rowStart: number = 0): TrySolveResult {
    for (let y = rowStart; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            if (board[y][x] > 0) continue
                
            // recursively attempt to solve this digit
            const possibleDigits = getPossibleDigitsForCell(board, x, y)

            if (possibleDigits.length == 0) {
                // no possible digits for this cell. Board is invalid
                return {
                    valid: false,
                    reason: "no solution",
                }
            }

            let validResult: TrySolveResult | null = null
            for (let digit of possibleDigits) {
                let boardCopy = get2DCopy(board)

                boardCopy[y][x] = digit
                
                let result = trySolve(boardCopy, rowStart)

                if (result.valid == false && result.reason == "multiple solutions found") {
                    // if multiple solutions are found, return early to avoid potentially scouting through 1000's of solutions
                    return result
                }

                if (result.valid) {
                    if (validResult != null) {
                        // multiple solutions found
                        return {
                            valid: false,
                            reason: "multiple solutions found",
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