import { useState } from "react"
import SudokuBoardDisplay from "./SudokuBoardDisplay";
import { type SudokuBoard, type Vector2 } from "../models";
import { getBoardCopy, getEmptyBoard, parseSudokuBoard, getStringRep } from "../sudokuHelpers";
import { produce } from "immer";
import { trySolve } from "../solver/sudokuSolver";
import style from "./GameManager.module.css"

const boardSize = 9

const validBoardString = parseSudokuBoard(`
    ....8..1.
    7....1.2.
    .8...23..
    ..5...4.9
    2.1..987.
    ..9....3.
    ...69....
    ....7..83
    ...4.....
`)

type PencilMode = "digit" | "corner" | "center"

export default function GameManager() {
    const [ board, setBoard ] = useState<SudokuBoard>(getEmptyBoard(boardSize))
    const [ activeCell, setActiveCell ] = useState<Vector2 | null>(null)
    const [ solution, setSolution ] = useState<number[][] | null>(null)
    const [ pencilMode, setPencilMode ] = useState<PencilMode>("digit");

    function setCurrentAsPuzzle(): void {
        let boardCopy = produce(board, draft => {
            for (let y = 0; y < draft.length; y++) {
                for (let x = 0; x < draft[y].length; x++) {
                    if (draft[y][x].value != null) {
                        draft[y][x].isStatic = true
                    }
                }
            }
        })

        // verify puzzle
        let result = trySolve(boardCopy.map(row => row.map(cell => cell.value ?? 0)))

        if (!result.valid) {
            console.log(`This puzzle is not valid. Reason: ${result.reason}`) // TODO display on app
            return
        }

        console.log("Puzzle verified. Solution attained.") // TODO display on app

        setSolution(result.board)
        setBoard(boardCopy)
    }

    function checkPuzzle() {
        if (solution == null) {
            console.log("a solution has not been set for this puzzle") // TODO display on app
            return
        }

        let boardCopy = getBoardCopy(board)

        let correct = true
        for (let y = 0; y < solution.length; y++) {
            for (let x = 0; x < solution[y].length; x++) {
                if (boardCopy[y][x].value == null) {
                    // only check filled in cells (obviously empty cells would be incorrect, but were only check what the user has filled in)
                    continue 
                }

                if (boardCopy[y][x].value != solution[y][x]) {
                    // signal to user that this cell is not correct
                    boardCopy[y][x].isIncorrect = true
                    correct = false
                }
            }
        }

        // TODO: display on app
        if (correct) {
            console.log("Your on the right track!")
        } else {
            console.log("That doesn't look right...")
        }

        setBoard(boardCopy)
    }

    function onCellClicked(x: number, y: number): void {
        // set cell as active
        if (x == activeCell?.x && y == activeCell?.y) {
            setActiveCell(null)
        } else {
            setActiveCell({ x: x, y: y })
        }
    }

    function handleBackSpacePressedOnCell(cellX: number, cellY: number) {
        // let valueExists = 
        //     pencilMode == "digit" ? board[cellY][cellX].value != null : 
        //     pencilMode == "corner" ? Array.from(board[cellY][cellX].cornerPencilMarks).length > 0 :
        //     pencilMode == "center" ? Array.from(board[cellY][cellX].centerPencilMarks).length > 0 : 
        //     false

        let nextBoard: SudokuBoard = board

        // if (valueExists) {
            // clear the existing value
        if (pencilMode == "digit" && board[cellY][cellX].value != null) {
            nextBoard = produce(board, draft => {
                draft[cellY][cellX].value = null
                draft[cellY][cellX].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
            })
        } else if (pencilMode == "corner" && Array.from(board[cellY][cellX].cornerPencilMarks).length > 0) {
            nextBoard = produce(board, draft => {
                draft[cellY][cellX].cornerPencilMarks = new Set()
            })
        } else if (pencilMode == "center" && Array.from(board[cellY][cellX].centerPencilMarks).length > 0) {
            nextBoard = produce(board, draft => {
                draft[cellY][cellX].centerPencilMarks = new Set()
            })
            // }
        } else {
            // clear remaining values
            nextBoard = produce(board, draft => {
                draft[cellY][cellX].value = null
                draft[cellY][cellX].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
                draft[cellY][cellX].cornerPencilMarks = new Set()
                draft[cellY][cellX].centerPencilMarks = new Set()
            })
        }

        setBoard(nextBoard)
    }

    function enterDigitIntoCell(cellX: number, cellY: number, digit: number) {
        let nextBoard: SudokuBoard = board

        if (pencilMode == "digit") {
            nextBoard = produce(board, draft => {
                draft[cellY][cellX].value = digit
                draft[cellY][cellX].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
            })

        } else if (pencilMode == "corner") {
            let newPencilMarks = new Set(board[cellY][cellX].cornerPencilMarks)

            if (digit == null) {
                newPencilMarks = new Set()
            } else if (board[cellY][cellX].cornerPencilMarks.has(digit)) {
                newPencilMarks.delete(digit)
            } else {
                newPencilMarks.add(digit)
            }

            nextBoard = produce(board, draft => {
                draft[cellY][cellX].cornerPencilMarks = newPencilMarks
            })

        } else if (pencilMode == "center") {
            let newPencilMarks = new Set(board[cellY][cellX].centerPencilMarks)

            if (digit == null) {
                newPencilMarks = new Set()
            } else if (board[cellY][cellX].centerPencilMarks.has(digit)) {
                newPencilMarks.delete(digit)
            } else {
                newPencilMarks.add(digit)
            }

            nextBoard = produce(board, draft => {
                draft[cellY][cellX].centerPencilMarks = newPencilMarks
            })
        }

        setBoard(nextBoard)
    }

    function onKeyPressed(event: React.KeyboardEvent) {
        // shortcuts
        if (event.key == "d") {
            setPencilMode("digit")
            return
        } 
        if (event.key == "r") {
            setPencilMode("corner")
            return
        }
        if (event.key == "c") {
            setPencilMode("center")
            return
        }

        // enter digit in active cell
        if (!activeCell) return

        if (board[activeCell.y][activeCell.x].isStatic) return // cannot modify static cells

        if (event.key == "Backspace") {
            handleBackSpacePressedOnCell(activeCell.x, activeCell.y)
            return
        }
        
        // check if the key pressed is a valid digit
        if (event.key.length !== 1 || event.key < "1" || event.key > "9") return
        
        enterDigitIntoCell(activeCell.x, activeCell.y, Number(event.key))        
    }

    return (<div 
        className={style.content}
        onKeyDown={(event) => onKeyPressed(event)}
    >
        <div className={style.boardContainer}>
            <SudokuBoardDisplay 
                board={board}
                activeCell={activeCell}
                onCellClicked={onCellClicked}
            />
        </div>

        <div className={style.controlButtons}>
            <div className={style.buttonGroup}>
                <button 
                    className={pencilMode == "digit" ? style.activePencilButton : style.inactivePencilButton}
                    onClick={() => setPencilMode("digit")}
                >D</button>
                <button 
                    className={pencilMode == "corner" ? style.activePencilButton : style.inactivePencilButton}
                    onClick={() => setPencilMode("corner")}
                >P</button>
                <button 
                    className={pencilMode == "center" ? style.activePencilButton : style.inactivePencilButton}
                    onClick={() => setPencilMode("center")}
                >PC</button>
            </div>
            <div className={style.buttonGroup}>
                <button
                    onClick={setCurrentAsPuzzle}
                >Set as Puzzle</button>
                <button
                    onClick={checkPuzzle}
                >Check Puzzle</button>

                <button
                    onClick={() => {
                        let validBoard = getEmptyBoard(boardSize)

                        for (let y = 0; y < boardSize; y++) {
                            for (let x = 0; x < boardSize; x++) {
                                validBoard[y][x].value = validBoardString[y][x] > 0 ? validBoardString[y][x] : null
                            }
                        }

                        setBoard(validBoard)
                    }}
                >Load Valid Puzzle</button>
            </div>
            <div className={style.buttonGroup}>
                <button
                    onClick={() => {
                        // Open modal to confirm with user
                    }}
                >Clear</button>
            </div>
        </div>
    </div>)
}