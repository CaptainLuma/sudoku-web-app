import style from "./SudokuBoardDisplay.module.css"
import { type SudokuBoard } from "../models";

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
    highlightedCells: boolean[][]
    onMouseOverCell: (x: number, y: number) => void;
    onMouseLeave: () => void;
}

export default function SudokuBoardDisplay({ board, highlightedCells, onMouseOverCell, onMouseLeave }: Props) {
    return (<>
        <div
            className={style.sudokuBoard}
            tabIndex={0}
            onMouseLeave={onMouseLeave}
        >
            {board.map((row, y) => 
                row.map((cell, x) => {
                    let classes: string[] = [style.sudokuCell]

                    if (highlightedCells[y][x]) {
                        classes.push(style.highlightedCell)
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
                        onMouseEnter={() => onMouseOverCell(x, y)}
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
            <div className={style.highlightLayer}>
                {highlightedCells.map((row, y) =>
                    row.map((highlighted, x) => highlighted && (
                        <div
                            key={`${x}-${y}`}
                            className={style.highlight}
                            style={{ gridColumn: x + 1, gridRow: y + 1 }}
                        />
                    ))
                )}
            </div>
        </div>
    </>)
}