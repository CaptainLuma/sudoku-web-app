import { type SudokuBoard } from "./models";

export function getEmptyBoard(boardSize: number): SudokuBoard {
    const board: SudokuBoard = []

    for (let y = 0; y < boardSize; y++) {
        board.push([])
        for (let x = 0; x < boardSize; x++) {
            board[y].push({
                value: null,
                isStatic: false,
                isIncorrect: false,
                cornerPencilMarks: new Set(),
                centerPencilMarks: new Set()
            })
        }
    }

    return board
}

export function getBoardCopy(board: SudokuBoard): SudokuBoard {
    const copy: SudokuBoard = []

    for (let y = 0; y < board.length; y++) {
        copy.push([])
        for (let x = 0; x < board[y].length; x++) {
            copy[y].push({
                value: board[y][x].value,
                isStatic: board[y][x].isStatic,
                isIncorrect: board[y][x].isIncorrect,
                cornerPencilMarks: new Set(board[y][x].cornerPencilMarks),
                centerPencilMarks: new Set(board[y][x].centerPencilMarks)
            })
        }
    }

    return copy
}

export function parseSudokuBoard(input: string): number[][] {
    return input
        .trim()
        .split("\n")
        .map(row =>
            [...row.trim()].map(char =>
                char === "." ? 0 : Number(char)
            )
        );
}

export function getStringRep(board: SudokuBoard): string {
    let strBoard = "";

    for (let y = 0; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            const c = board[y][x].value == null ? "." :
                board[y][x].value! > 0 ? String(board[y][x].value) : "."
            strBoard += c;
        }
        strBoard += '\n';
    }

    return strBoard;
}

export function checkSolved(board: SudokuBoard, solution: number[][]): boolean {
    for (let y = 0; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            if (board[y][x].value != solution[y][x]) 
                return false
        }
    }
    return true
}

export function isBoardEmpty(board: SudokuBoard): boolean {
    for (let y = 0; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            if (board[y][x].value != null) 
                return false
        }
    }
    return true
}