
const allDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// numbers less than 1 are considered empty

type TrySolveResult = {
    valid: true
    board: number[][]
} | {
    valid: false
    reason: "no solution" | "multiple solutions found"
    board: number[][] | null
}

function get2DCopy<T>(arr: T[][]): T[][] {
    return arr.map(row => [...row]);
}

export function trySolve(board: number[][], rowStart: number = 0): TrySolveResult {
    for (let y = rowStart; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            if (board[y][x] < 1) {
                // recursively attempt to solve this digit
                let possibleDigits = getPossibleDigitsForCell(board, x, y)

                if (possibleDigits.length == 0) {
                    // no possible digits for this cell. Board is invalid
                    return {
                        valid: false,
                        reason: "no solution",
                        board: null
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
                                board: null,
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
                    board: null
                }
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