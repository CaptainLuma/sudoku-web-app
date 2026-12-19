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

export interface CellChange {
    cellX: number,
    cellY: number,
    originalCellState: SudokuCell
}

export type HistoryEntry = {
    changes: CellChange[]
    changeType: "digit" | "corner" | "center" | "hybrid" // the type of change that was made (NOT the original state)
    solution: number[][] | null
}