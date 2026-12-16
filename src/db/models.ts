import { type SudokuBoard } from "../models";

export interface Game {
    id: string
    name: string
    board: SudokuBoard
    solution: number[][] | null
    timer: number
    createdAt: number
    updatedAt: number
}

export interface Settings {
    currentGameID: string
    autoCheckAnswers: boolean
    autoSave: boolean
}