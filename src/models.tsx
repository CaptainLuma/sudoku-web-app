export interface Vector2 {
    x: number,
    y: number,
}

type SudokuCell = {
    value: number | null;
    isStatic: boolean;
    isIncorrect: boolean;
}

export type SudokuBoard = SudokuCell[][]