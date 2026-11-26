import style from "./SudokuBoardDisplay.module.css"
import { type SudokuBoard, type Vector2 } from "../models";

interface Props {
    board: SudokuBoard;
    activeCell: Vector2 | null;
    onKeyPressed: (event: React.KeyboardEvent) => void;
    onCellClicked: (x: number, y: number) => void;
}

export default function SudokuBoardDisplay({ board, activeCell, onKeyPressed, onCellClicked }: Props) {
    return (<>
        <div
            className={style.sudokuBoard}
            onKeyDown={(event) => onKeyPressed(event)}
            tabIndex={0}
        >
            {board.map((row, y) => 
                row.map((cell, x) => {
                    let classes: string[] = [style.sudokuCell]

                    if (x == activeCell?.x && y == activeCell?.y) {
                        classes.push(style.activeCell)
                    }
                    if (cell.isStatic) {
                        classes.push(style.staticDigit)
                    }
                    if (cell.isIncorrect) {
                        classes.push(style.incorrectCell)
                    }

                    return <div
                        key={`${x}-${y}`}
                        className={classes.join(" ")}
                        onClick={() => onCellClicked(x, y)}
                    >
                        <p className={style.digit}>
                            {cell.value != null ? cell.value : ""}
                        </p>
                    </div>
                })
            )}
        </div>
    </>)
}