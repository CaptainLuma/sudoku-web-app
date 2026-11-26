import { useState } from "react"
import SudokuBoardDisplay from "./SudokuBoardDisplay";
import { type SudokuBoard, type Vector2 } from "../models";
import { getBoardCopy, getEmptyBoard, parseSudokuBoard, getStringRep } from "../sudokuHelpers";
import { produce } from "immer";
import { trySolve } from "../solver/sudokuSolver";

const boardSize = 9

export default function GameManager() {
    const [ board, setBoard ] = useState<SudokuBoard>(getEmptyBoard(boardSize))
    const [ activeCell, setActiveCell ] = useState<Vector2 | null>(null)
    const [ solution, setSolution ] = useState<number[][] | null>(null)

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

    function onKeyPressed(event: React.KeyboardEvent) {
        // enter digit in active cell
        if (!activeCell) return

        if (board[activeCell.y][activeCell.x].isStatic) return // cannot modify static cells

        let digit: number | null
        if (event.key == "Backspace") {
            digit = null
        } else {
            // check that the key pressed is a valid digit
            if (event.key.length !== 1 || event.key < "1" || event.key > "9") return
            digit = Number(event.key)
        } 

        // console.log(`entering digit ${digit} in cell ${activeCell.x}, ${activeCell.y}`)

        setBoard(prevBoard => produce(prevBoard, draft => {
            draft[activeCell.y][activeCell.x].value = digit
            draft[activeCell.y][activeCell.x].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
        }))
    }

    return (<>
        <SudokuBoardDisplay 
            board={board}
            activeCell={activeCell}
            onCellClicked={onCellClicked}
            onKeyPressed={onKeyPressed}
        />

        <button
            onClick={setCurrentAsPuzzle}
        >Set as Puzzle</button>
        <button
            onClick={checkPuzzle}
        >Check Puzzle</button>

        <button
            onClick={() => {
                console.log("loading valid puzzle")

                let validBoardString = parseSudokuBoard(`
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

                let validBoard = getEmptyBoard(boardSize)

                for (let y = 0; y < boardSize; y++) {
                    for (let x = 0; x < boardSize; x++) {
                        validBoard[y][x].value = validBoardString[y][x] > 0 ? validBoardString[y][x] : null
                    }
                }

                console.log(getStringRep(validBoard))

                setBoard(validBoard)
            }}
        >Load Valid Puzzle</button>
    </>)
}