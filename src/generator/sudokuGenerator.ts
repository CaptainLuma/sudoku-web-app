import { type Vector2 } from "../models"
import { get2DArray, matrixFilter, shuffleArray, get2DCopy, matrixMap } from "../arrayHelpers"
import { trySolve, trySolveSudoku } from "../solver/sudokuSolver"
import { randomInt } from "../helpers"

export function getValidFilledSudoku(size: number): number[][] {
    const emptyBoard = get2DArray(size, size, 0)
    
    const positions: Vector2[][] = []
    for (let y = 0; y < size; y++) {
        positions.push([])
        for (let x = 0; x < size; x++) {
            positions[y].push({x: x, y: y})
        }
    }
    const positionsInRandomOrder: Vector2[][] = []
    for (let y = 0; y < size; y++) {
        positionsInRandomOrder[y] = shuffleArray(positions[y])
    }

    const result = trySolve(emptyBoard, positionsInRandomOrder.flat(), 0, false)

    if (result.valid == false) {
        throw new Error("Failed to create valid filled sudoku grid. Reason: " + result.reason)
    }

    return result.board
}

export function generateRandomPuzzle(size: number, desiredNumDigits: number, board?: number[][], numDigitsInBoard?: number): number[][] | null {
    if (desiredNumDigits < 25) {
        throw new Error("this function hasn't been optimized for puzzle with less then 25 given digits.")
    }

    if (!board) {
        // initialize to a completely filled valid board
        board = getValidFilledSudoku(size)
        numDigitsInBoard = size * size
    }

    if (!numDigitsInBoard) {
        numDigitsInBoard = matrixFilter(board, c => c > 0).length
    }

    if (numDigitsInBoard <= desiredNumDigits) {
        return board
    }

    const boardCopy = get2DCopy(board)

    // get non empty digits
    const nonEmptyPositions = matrixMap(board, (value, x, y) => ({ value: value, x: x, y: y })).flat().filter(item => item.value > 0)
    if (nonEmptyPositions.length == 0) {
        throw new Error("Somehow reached empty board state??")
    }
    const nonEmptyPositionsShuffled = shuffleArray(nonEmptyPositions)

    for (let i = 0; i < nonEmptyPositionsShuffled.length; i++) {
        // remove digit from board
        const pos = nonEmptyPositionsShuffled[i]
        const digitRemoved = boardCopy[pos.y][pos.x]
        boardCopy[pos.y][pos.x] = 0

        // check that board is still solvable
        const solveResult = trySolveSudoku(boardCopy, false)
        if (solveResult.valid) {
            // continue with this branch
            const b = generateRandomPuzzle(size, desiredNumDigits, boardCopy, numDigitsInBoard - 1)
            if (b) {
                return b
            }
        }

        // place digit back
        boardCopy[pos.y][pos.x] = digitRemoved
    }

    // can't reach desired digit count
    return null
}