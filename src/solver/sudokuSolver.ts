import { type Vector2 } from "../models";
import { get2DArray, get2DCopy, matrixForEach } from "../arrayHelpers";

const allDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const maxSolveCalls = 10000;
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
} | {
    valid: false
    reason: "max calls exceeded"
}

interface CellData {
    value: number,
    possibleDigits: Set<number>,
    x: number,
    y: number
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

                if (!possibleDigits.has(digit)) {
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

/**
 * Attempts to solves a sudoku board. Assumes the incoming board doesn't already have conflicting digits
 * @param board the board to be solved (is not modified)
 * @param cellOrder the order in which to traverse the cells
 * @param startIndex the index 
 * @param checkMultipleSolutions 
 * @param emptyCellsData 
 * @param indexOfLastSolve 
 * @returns 
 */
export function trySolve(board: number[][], cellOrder: Vector2[], startIndex: number, checkMultipleSolutions: boolean, emptyCellsData?: CellData[], indexOfLastSolve?: number, totalCalls?: { current: number }): TrySolveResult {
    if (totalCalls) {
        totalCalls.current++
        if (totalCalls.current > maxSolveCalls) {
            return {
                valid: false,
                reason: "max calls exceeded"
            }
        }
    } else {
        totalCalls = { current: 1 }
    }

    let emptyCells: CellData[] = []
    if (!emptyCellsData) {
        for (let i = startIndex; i < cellOrder.length; i++) {
            const pos = cellOrder[i]

            if (board[pos.y][pos.x] > 0) continue // skip filled cells

            const possibleDigits = getPossibleDigitsForCell(board, pos.x, pos.y)

            if (possibleDigits.size == 0) {
                // no possible digits for this cell. Board is invalid
                return {
                    valid: false,
                    reason: "no solution",
                    board: board
                }
            }

            emptyCells.push({
                value: board[pos.y][pos.x],
                possibleDigits: possibleDigits,
                x: pos.x,
                y: pos.y
            })
        }
    } else {
        if (indexOfLastSolve == undefined) {
            throw new Error("Must provide the index of the last solved cell if emptyCellData is provided")
        }

        const lastSolvedCell = emptyCellsData[indexOfLastSolve]

        // perform a deep copy
        emptyCells = emptyCellsData
            .map(cell => ({
                ...cell,
                possibleDigits: new Set(cell.possibleDigits)
            }))

        // remove the last solved cell from the emptyCells array
        emptyCells.splice(indexOfLastSolve, 1);

        const seenCells = getCellsSeenByCell(board.length, lastSolvedCell.x, lastSolvedCell.y)

        // update the possible digits ONLY for the cells seen by the last solved cell
        for (const cell of emptyCells) {
            if (seenCells[cell.y][cell.x]) {
                // cell.possibleDigits = cell.possibleDigits.filter(d => d != board[lastSolvedCell.y][lastSolvedCell.x])
                cell.possibleDigits.delete(board[lastSolvedCell.y][lastSolvedCell.x])
                if (cell.possibleDigits.size == 0) {
                    // no possible digits for this cell. Board is invalid
                    return {
                        valid: false,
                        reason: "no solution",
                        board: board
                    }
                }
            }
        }
    }
 
    // sort from fewest possible digits to most
    emptyCells.sort(
        (a, b) => a.possibleDigits.size - b.possibleDigits.size
    );

    for (let i = 0; i < emptyCells.length; i++) {
        const cellData = emptyCells[i]

        let validResult: TrySolveResult | null = null
        for (let digit of cellData.possibleDigits) {
            let boardCopy = get2DCopy(board)

            boardCopy[cellData.y][cellData.x] = digit
            
            let result = trySolve(boardCopy, cellOrder, startIndex + 1, checkMultipleSolutions, emptyCells, i, totalCalls)

            if (result.valid == false && result.reason == "max calls exceeded") {
                return result
            }

            if (result.valid == false && result.reason == "multiple solutions found") {
                // if multiple solutions are found, return early to avoid potentially scouting through 1000's of solutions
                return result
            }

            if (result.valid) {
                if (!checkMultipleSolutions)
                    return result // return the valid result immediately if not checking mult solutions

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

    // no empty cells, board is complete
    return {
        valid: true,
        board: board
    }
}

export function getPossibleDigitsForCell(board: number[][], x: number, y: number): Set<number> {
    // get possible values for this cell
    const seenCells = getCellsSeenByCell(board.length, x, y)

    const seenDigits: Set<number> = new Set()
    matrixForEach(seenCells, (cellIsSeen, x, y) => {
        // if this cell is seen and the cell contains a digit,
        if (cellIsSeen && board[y][x] > 0) {
            seenDigits.add(board[y][x])
        }
    })

    let possibleDigits = allDigits.filter(d => !seenDigits.has(d))

    return new Set(possibleDigits)
}

const seenCellsCache = new Map<string, boolean[][]>();
export function getCellsSeenByCell(boardSize: number, cellXPos: number, cellYPos: number): boolean[][] {
    const key = `${boardSize},${cellXPos},${cellYPos}`;

    if (seenCellsCache.has(key)) {
        return seenCellsCache.get(key)!;
    }

    const seenCells: boolean[][] = get2DArray(boardSize, boardSize, false)

    // row
    for (let x = 0; x < boardSize; x++) {
        seenCells[cellYPos][x] = true
    }

    // column
    for (let y = 0; y < boardSize; y++) {
        seenCells[y][cellXPos] = true
    }

    // box
    const boxY = cellYPos - cellYPos % 3
    const boxX = cellXPos - cellXPos % 3

    for (let y = boxY; y < boxY + 3; y++) {
        for (let x = boxX; x < boxX + 3; x++) {
            seenCells[y][x] = true
        }
    }

    seenCellsCache.set(key, seenCells);

    return seenCells
}