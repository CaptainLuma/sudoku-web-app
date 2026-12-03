export interface Vector2 {
    x: number,
    y: number,
}

type SudokuCell = {
    value: number | null;
    isStatic: boolean;
    isIncorrect: boolean;
    cornerPencilMarks: Set<number>
    centerPencilMarks: Set<number>
}

export type SudokuBoard = SudokuCell[][]

interface CellChange {
    cellX: number,
    cellY: number,
    originalCellState: SudokuCell
}

export type HistoryEntry = {
    changes: CellChange[]
}