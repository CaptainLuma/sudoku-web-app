import style from "./SudokuBoardDisplay.module.css"
import { type SudokuBoard, type Vector2 } from "../models";

const pencilMarkPositions = [
    style.pencilMarkTopLeft,
    style.pencilMarkTopRight,
    style.pencilMarkBottomLeft,
    style.pencilMarkBottomRight,
    style.pencilMarkTop,
    style.pencilMarkLeft,
    style.pencilMarkRight,
    style.pencilMarkBottom,
]

interface Props {
    board: SudokuBoard;
    activeCell: Vector2 | null;
    onCellClicked: (x: number, y: number) => void;
}

export default function SudokuBoardDisplay({ board, activeCell, onCellClicked }: Props) {
    return (<>
        <div
            className={style.sudokuBoard}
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

                    const cornerPencilMarks = [...cell.cornerPencilMarks]
                        .sort((a, b) => a - b)
                        .slice(0, pencilMarkPositions.length)

                    return <div // this div contains the contents of a sudoku cell
                        key={`${x}-${y}`}
                        className={classes.join(" ")}
                        onMouseDown={() => onCellClicked(x, y)}
                    >
                        <p className={style.digit}>
                            {cell.value != null ? cell.value : ""}
                        </p>

                        {cell.value == null && cornerPencilMarks.map((digit, index) => (
                            <span
                                key={digit}
                                className={`${style.pencilMark} ${pencilMarkPositions[index]}`}
                            >
                                {digit}
                            </span>
                        ))}

                        {cell.value == null && <span
                            className={style.centerPencilMark}
                        >
                            {[...cell.centerPencilMarks].sort().join("")}
                        </span>}
                    </div>
                })
            )}
        </div>
    </>)
}