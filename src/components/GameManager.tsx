import { useState, useEffect, useRef } from "react"
import { useWindowKeyboard } from "../hooks/useWindowKeyboard"
import SudokuBoardDisplay from "./SudokuBoardDisplay";
import { type HistoryEntry, type SudokuBoard, type Vector2 } from "../models";
import { checkSolved, getBoardCopy, getEmptyBoard, isBoardEmpty, parseSudokuBoard } from "../sudokuHelpers";
import { get2DArray, matrixFilter, matrixForEach, matrixMap } from "../arrayHelpers";
import { produce } from "immer";
import { trySolveSudoku } from "../solver/sudokuSolver";
import { generateRandomPuzzle, getValidFilledSudoku } from "../generator/sudokuGenerator";
import style from "./GameManager.module.css"
import ConfirmModal from "./ConfirmModal/ConfirmModal";
import AlertBannerList from "./AlertBannerList/AlertBannerList";
import { AnimatePresence } from "motion/react";
import { getSettings, updateSettings } from "../db/settings";
import { getGame, putGame } from "../db/games";
import { type Game, type Settings } from "../db/models";
import { useAlerts } from "../hooks/useAlerts";

const boardSize = 9
const maxUndoHistoryLength = 50 
const maxRedoHistoryLength = 50 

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

// const validBoardString = parseSudokuBoard(`
//     649157832
//     821396745
//     375284196
//     437928561
//     518763429
//     296415378
//     153672984
//     964831257
//     78254961.
// `)

type PencilMode = "digit" | "corner" | "center"

export default function GameManager() {
    const mouseDownRef = useRef(false)
    const mouseWentDownOnBoardRef = useRef(false)
    const shiftDownRef = useRef(false)
    const ctrlDownRef = useRef(false)
    const cellMouseIsOverRef = useRef<Vector2 | null>(null)
    const highlightModeRef = useRef<"highlight" | "erase">("highlight")
    const lastChangeTypeRef = useRef<PencilMode>("digit")
    const userSettingsRef = useRef<Settings | null>(null)
    const changeHistoryRef = useRef<HistoryEntry[]>([])
    const redoHistoryRef = useRef<HistoryEntry[]>([])
    const puzzleSolvedRef = useRef(false)

    const [ board, setBoard ] = useState<SudokuBoard>(getEmptyBoard(boardSize))
    const [ highlightedCells, setHighlightedCells ] = useState<boolean[][]>(get2DArray(boardSize, boardSize, false))
    const [ solution, setSolution ] = useState<number[][] | null>(null)
    const [ pencilMode, setPencilMode ] = useState<PencilMode>("digit");

    // modals and alerts
    const [ confirmClearModalOpen, setConfirmClearModalOpen ] = useState<boolean>(false)
    const [ winModalOpen, setwinModalOpen ] = useState<boolean>(false)
    // const [ alerts, setAlerts ] = useState<AlertState[]>([])
    const { alerts, addAlert } = useAlerts()

    // run on first mount
    useEffect(() => {
        async function loadSaveData() {
            console.log("loading saved data.")

            // load user settings
            userSettingsRef.current = await getSettings() ?? null
            if (!userSettingsRef.current) {
                console.log("no save data found.")
                // initialize user settings
                userSettingsRef.current = {
                    currentGameID: crypto.randomUUID()
                }
                return // user has no save data
            }

            // load last played game
            const game = await getGame(userSettingsRef.current.currentGameID)
            if (!game) {
                // game id not found
                console.log("failed to fetch last played game (id not found).")
                return
            }

            loadGame(game)
        }

        loadSaveData()
    }, [])

    useEffect(() => {
        if (solution && lastChangeTypeRef.current == "digit") {
            // check if board is solved
            if (checkSolved(board, solution)) {
                if (!puzzleSolvedRef.current) setwinModalOpen(true)
                puzzleSolvedRef.current = true
            } else {
                puzzleSolvedRef.current = false
            }
        }
    }, [board])

    useWindowKeyboard({
        onKeyDown: onKeyPressed,
        onKeyUp: onKeyReleased,
        onWindowBlur: () => {
            shiftDownRef.current = false
            ctrlDownRef.current = false
        }
    })

    function loadGame(game: Game) {
        setBoard(game.board)
        setSolution(game.solution)
        // TODO: set other saved properties like timer

        if (game.solution) {
            if (checkSolved(game.board, game.solution)) {
                puzzleSolvedRef.current = true // prevents the win modal from appearing when a game with an already completed board is loaded
            }
        }

        // TODO: this code can potentially trigger twice on site load. Uncommented until fix is found
        // addAlert({
        //     message: "Loaded prevous game.",
        //     type: "info"
        // })
    }

    async function saveGame() {
        if (userSettingsRef.current == null) {
            console.log("User settings was never initialized. Creating new user settings.")
            userSettingsRef.current = {
                currentGameID: crypto.randomUUID()
            }
        }

        const game: Game = {
            id: userSettingsRef.current.currentGameID,
            name: "New Puzzle",
            board: board,
            solution: solution,
            timer: 0, // TODO: add timer to app
            createdAt: Date.now(),
            updatedAt: Date.now()
        }

        try {
            await putGame(game)
            await updateSettings(userSettingsRef.current)
            addAlert({
                message: `game saved.`,
                type: "success"
            })
        } catch (error) {
            // TODO
            addAlert({
                message: "an error occured trying to save the game.",
                type: "danger"
            })
        }
    }

    function getNumHighlightedCells(): number {
        return matrixFilter(highlightedCells, c => c).length
    }

    function setCurrentAsPuzzle(): void {
        if (isBoardEmpty(board)) {
            addAlert({
                message: "Enter a puzzle first to begin solving.",
                type: "info"
            })
            return
        }

        // verify puzzle
        let result = trySolveSudoku(board.map(row => row.map(cell => cell.value ?? 0)))

        if (!result.valid) {
            if (result.reason == "no solution") {
                addAlert({
                    message: "Could not set the puzzle because this puzzle has no solution.",
                    type: "danger"
                })
            } else if (result.reason == "multiple solutions found") {
                // TODO: replace this with a modal asking the user if they would like to play the puzzle without validation
                addAlert({
                    message: "This puzzle has multiple solutions.",
                    type: "danger"
                })
            } else if (result.reason == "contains conflicting digits") {
                addAlert({
                    message: "Could not set the puzzle because it has conflicting digits.",
                    type: "danger"
                })
            } else {
                addAlert({
                    message: "The puzzle is invalid.",
                    type: "danger"
                })
            }

            setBoard(produce(board, draft => {
                matrixForEach(draft, cell => cell.isIncorrect = false)

                if (result.reason == "contains conflicting digits") {
                    result.conflictingDigits.forEach(pos => {
                        draft[pos.y][pos.x].isIncorrect = true
                    })
                }
            }))
            
            return
        }

        let boardCopy = produce(board, draft => {
            for (let y = 0; y < draft.length; y++) {
                for (let x = 0; x < draft[y].length; x++) {
                    if (draft[y][x].value != null) {
                        draft[y][x].isStatic = true
                    }
                }
            }
        })

        addAlert({
            message: "Puzzle verified. Solution obtained.",
            type: "success"
        })

        setSolution(result.board)
        setBoard(boardCopy)
    }

    function checkPuzzle() {
        if (solution == null) {
            addAlert({
                message: "A solution has not been set for this puzzle",
                type: "danger"
            })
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
            addAlert({
                message: "You're on the right track!",
                type: "success"
            })
        } else {
            addAlert({
                message: "That doesn't look right...",
                type: "danger"
            })
        }

        setBoard(boardCopy)
    }

    function onMouseOverCell(x: number, y: number): void {
        cellMouseIsOverRef.current = {x: x, y: y}

        if (mouseDownRef.current) {
            // highlight
            setHighlightedCells(produce(highlightedCells, draft => {
                draft[y][x] = highlightModeRef.current == "highlight"
            }))
        }
    }

    function onMouseDown() {
        // mouse was clicked
        if (!cellMouseIsOverRef.current) {
            // mouse is not on the board
            mouseWentDownOnBoardRef.current = false
            return 
        }
        mouseWentDownOnBoardRef.current = true

        if (shiftDownRef.current) {
            // set highlight mode based on the current cell
            highlightModeRef.current = highlightedCells[cellMouseIsOverRef.current.y][cellMouseIsOverRef.current.x] ? "erase" : "highlight"

            setHighlightedCells(produce(highlightedCells, draft => {
                draft[cellMouseIsOverRef.current!.y][cellMouseIsOverRef.current!.x] = highlightModeRef.current == "highlight"
            }))
        } else {
            if (highlightedCells[cellMouseIsOverRef.current.y][cellMouseIsOverRef.current.x] && getNumHighlightedCells() == 1) {
                // if the only cell that is highlighted is clicked, un-highlight it
                highlightModeRef.current = "erase"
                setHighlightedCells(produce(highlightedCells, draft => {
                    draft[cellMouseIsOverRef.current!.y][cellMouseIsOverRef.current!.x] = highlightModeRef.current == "highlight"
                }))
            } else {
                // if mouse was clicked on the board and multiple cells are highlighted, unhighlight all cells, and highlight the cell that was clicked
                highlightModeRef.current = "highlight"
                let nextHighlightedCells = get2DArray(boardSize, boardSize, false)
                nextHighlightedCells[cellMouseIsOverRef.current.y][cellMouseIsOverRef.current.x] = highlightModeRef.current == "highlight"
                setHighlightedCells(nextHighlightedCells)
            }
        }

        mouseDownRef.current = true
    }

    function onMouseUp() {
        mouseDownRef.current = false
    }

    function onBoardContainerClicked() {
        if (cellMouseIsOverRef.current == null && !mouseWentDownOnBoardRef.current && !shiftDownRef.current) {
            // the user clicked off of the board, un-highlight all cells
            setHighlightedCells(get2DArray(boardSize, boardSize, false))
        }
    }

    function undo() {
        const reversion = changeHistoryRef.current.pop()

        if (!reversion) {
            return // nothing left to undo, or maximum undos exceeded
        }

        const redoEntry: HistoryEntry = {
            changes: []
        }

        setBoard(produce(board, draft => {
            reversion?.changes.forEach(change => {
                redoEntry.changes.push({
                    cellX: change.cellX,
                    cellY: change.cellY,
                    originalCellState: board[change.cellY][change.cellX]
                })

                // revert cell to previous state
                draft[change.cellY][change.cellX] = change.originalCellState
            })
        }))

        // save redo history
        redoHistoryRef.current.push(redoEntry)
        while (redoHistoryRef.current.length > maxRedoHistoryLength) {
            redoHistoryRef.current.shift()
        }
    }

    function redo() {
        const reversion = redoHistoryRef.current.pop()

        if (!reversion) {
            return // nothing left to redo, or maximum redos exceeded
        }

        const undoEntry: HistoryEntry = {
            changes: []
        }

        setBoard(produce(board, draft => {
            reversion?.changes.forEach(change => {
                undoEntry.changes.push({
                    cellX: change.cellX,
                    cellY: change.cellY,
                    originalCellState: board[change.cellY][change.cellX]
                })

                // revert cell to previous state
                draft[change.cellY][change.cellX] = change.originalCellState
            })
        }))

        // save undo history
        changeHistoryRef.current.push(undoEntry)
        while (changeHistoryRef.current.length > maxUndoHistoryLength) {
            changeHistoryRef.current.shift()
        }
    }

    function enterDigitIntoHighlightedCells(digit: number | null) {
        let numCellsChanged = 0
        const historyEntry: HistoryEntry = {
            changes: []
        }

        const nextBoard = produce(board, draft => {
            for (let y = 0; y < board.length; y++) {
                for (let x = 0; x < board[y].length; x++) {
                    if (!highlightedCells[y][x]) continue
                    if (board[y][x].isStatic) continue

                    numCellsChanged++
                    historyEntry.changes.push({
                        cellX: x,
                        cellY: y,
                        originalCellState: board[y][x]
                    })

                    if (digit == null) {
                        // backspace
                        if (pencilMode == "digit" && board[y][x].value != null) {
                            draft[y][x].value = null
                            draft[y][x].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
                        } else if (pencilMode == "corner" && Array.from(board[y][x].cornerPencilMarks).length > 0 && board[y][x].value == null) {
                            draft[y][x].cornerPencilMarks = new Set()
                        } else if (pencilMode == "center" && Array.from(board[y][x].centerPencilMarks).length > 0 && board[y][x].value == null) {
                            draft[y][x].centerPencilMarks = new Set()
                        } else {
                            // clear remaining values
                            draft[y][x].value = null
                            draft[y][x].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
                            draft[y][x].cornerPencilMarks = new Set()
                            draft[y][x].centerPencilMarks = new Set()
                        }
                    } else {
                        // enter digit
                        if (pencilMode == "digit") {
                            if (board[y][x].value == digit) {
                                draft[y][x].value = null
                            } else {
                                draft[y][x].value = digit
                                draft[y][x].isIncorrect = false // if the user changes an incorrect digit, it should no longer display as incorrect
                            }
                        } else if (pencilMode == "corner") {
                            if (board[y][x].value != null) continue // don't add pencil marks to cells that already contain digits

                            let newPencilMarks = new Set(board[y][x].cornerPencilMarks)
                            
                            if (board[y][x].cornerPencilMarks.has(digit)) {
                                newPencilMarks.delete(digit)
                            } else {
                                newPencilMarks.add(digit)
                            }
                            draft[y][x].cornerPencilMarks = newPencilMarks
                        } else if (pencilMode == "center") {
                            if (board[y][x].value != null) continue // don't add pencil marks to cells that already contain digits

                            let newPencilMarks = new Set(board[y][x].centerPencilMarks)

                            if (board[y][x].centerPencilMarks.has(digit)) {
                                newPencilMarks.delete(digit)
                            } else {
                                newPencilMarks.add(digit)
                            }
                            draft[y][x].centerPencilMarks = newPencilMarks
                        }
                    }
                }
            }
        })

        lastChangeTypeRef.current = pencilMode

        setBoard(nextBoard)

        // save undo history
        if (numCellsChanged > 0) {
            changeHistoryRef.current.push(historyEntry)
            redoHistoryRef.current = []
            while (changeHistoryRef.current.length > maxUndoHistoryLength) {
                changeHistoryRef.current.shift()
            }
        }
    }

    function onKeyPressed(event: KeyboardEvent) {
        if (event.key == "Shift") {
            shiftDownRef.current = true
            return
        }
        if (event.key == "Control") {
            ctrlDownRef.current = true
            return
        }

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
        if (event.key == "z" && ctrlDownRef.current) {
            undo()
            return
        }
        if (event.key == "y" && ctrlDownRef.current) {
            redo()
            return
        }
        if (event.key == "Backspace") {
            enterDigitIntoHighlightedCells(null)
            return
        }
        
        // check if the key pressed is a valid digit
        if (event.key.length !== 1 || event.key < "1" || event.key > "9") return
        
        enterDigitIntoHighlightedCells(Number(event.key))        
    }

    function onKeyReleased(event: KeyboardEvent) {
        if (event.key == "Shift") {
            shiftDownRef.current = false
        } else if (event.key == "Control") {
            ctrlDownRef.current = false
        }
    }

    function clearBoard() {
        // add board to undo history
        const change: HistoryEntry = {
            changes: matrixMap(board, (cell, x, y) => {
                return { 
                    cellX: x,
                    cellY: y,
                    originalCellState: cell
                }
            }).flat()
        }
        changeHistoryRef.current.push(change)

        setBoard(getEmptyBoard(boardSize))
        setHighlightedCells(get2DArray(boardSize, boardSize, false))
        setSolution(null)
    }

    return (<div 
        className={style.content}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
    >
        <div 
            className={style.boardContainer}
            onClick={onBoardContainerClicked}
        >
            <SudokuBoardDisplay 
                board={board}
                highlightedCells={highlightedCells}
                onMouseOverCell={onMouseOverCell}
                onMouseLeave={() => cellMouseIsOverRef.current = null}
            />
        </div>

        <div className={style.controlButtons}>
            <div className={style.buttonGroup}>
                <button 
                    className={[pencilMode == "digit" ? style.activePencilButton : style.inactivePencilButton, style.pencilButton].join(" ")}
                    onClick={() => setPencilMode("digit")}
                >
                    <svg className={style.pencilModeButtonImage} fill="currentColor" width="800px" height="800px" viewBox="0 0 32 32" id="icon">
                        <title>{"Digit mode [D]"}</title>
                        <rect x="1" y="1" width="30" height="30" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6"/>
                        <path d="M16,10V22h0V10m1-1H12v2h3V21H12v2h8V21H17V9Z" transform="translate(-6, -6) scale(1.4)"/>
                    </svg>
                </button>
                <button 
                    className={[pencilMode == "corner" ? style.activePencilButton : style.inactivePencilButton, style.pencilButton].join(" ")}
                    onClick={() => setPencilMode("corner")}
                >
                    <svg className={style.pencilModeButtonImage} fill="currentColor" width="800px" height="800px" viewBox="0 0 32 32" id="icon">
                        <title>{"Corner pencil mark mode - [R]"}</title>
                        <rect x="1" y="1" width="30" height="30" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6"/>
                        <path d="M16,10V22h0V10m1-1H12v2h3V21H12v2h8V21H17V9Z" transform="translate(-3, -2) scale(0.6)"/>
                    </svg>
                </button>
                <button 
                    className={[pencilMode == "center" ? style.activePencilButton : style.inactivePencilButton, style.pencilButton].join(" ")}
                    onClick={() => setPencilMode("center")}
                >
                    <svg className={style.pencilModeButtonImage} fill="currentColor" width="800px" height="800px" viewBox="0 0 32 32" id="icon">
                        <title>{"Center pencil mark mode - [C]"}</title>
                        <rect x="1" y="1" width="30" height="30" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6"/>
                        <path d="M16,10V22h0V10m1-1H12v2h3V21H12v2h8V21H17V9Z" transform="translate(6.5, 6.5) scale(0.6)"/>
                    </svg>
                </button>
            </div>
            <div className={style.buttonGroup}>
                <button
                    // onClick={loadPuzzle}
                >Load Puzzle</button>
                <button
                    onClick={setCurrentAsPuzzle}
                >Set as puzzle</button>
                <button
                    className={solution ? "" : style.disabledButton}
                    disabled={solution == null}
                    onClick={checkPuzzle}
                >Check answers</button>
                <button
                    onClick={() => {
                        // load valid puzzle (temp)
                        let filled = getValidFilledSudoku(boardSize)
                        let nextBoard = getEmptyBoard(boardSize)

                        for (let y = 0; y < boardSize; y++) {
                            for (let x = 0; x < boardSize; x++) {
                                nextBoard[y][x].value = filled[y][x] > 0 ? filled[y][x] : null
                            }
                        }
                        
                        setBoard(nextBoard)
                        setSolution(null)
                    }}
                >Get Filled Grid</button>
                <button
                    onClick={() => {
                        let puzzle = generateRandomPuzzle(boardSize, 30)

                        if (!puzzle) {
                            addAlert({
                                message: "Failed to generate puzzle.",
                                type: "danger"
                            })
                            return
                        }

                        let nextBoard = getEmptyBoard(boardSize)

                        for (let y = 0; y < boardSize; y++) {
                            for (let x = 0; x < boardSize; x++) {
                                nextBoard[y][x].value = puzzle[y][x] > 0 ? puzzle[y][x] : null
                            }
                        }
                        
                        setBoard(nextBoard)
                        setSolution(null)
                    }}
                >Generate Puzzle</button>
                {/* <button
                    onClick={() => {
                        // load valid puzzle (temp)
                        let validBoard = getEmptyBoard(boardSize)
                        for (let y = 0; y < boardSize; y++) {
                            for (let x = 0; x < boardSize; x++) {
                                validBoard[y][x].value = validBoardString[y][x] > 0 ? validBoardString[y][x] : null
                            }
                        }
                        setBoard(validBoard)
                        setSolution(null)
                    }}
                >Load Valid Puzzle</button> */}
            </div>
            <div className={style.buttonGroup}>
                
                <button // temp, replace with autosave
                    className={style.infoButton}
                    onClick={saveGame}
                >Save</button>

                <button
                    className={style.dangerButton}
                    onClick={() => {
                        // Open modal to confirm with user
                        setConfirmClearModalOpen(true)
                    }}
                >Clear</button>
            </div>
        </div>

        {/* alert */}
        <AlertBannerList
            alerts={alerts}
        />

        {/* modals */}
        <AnimatePresence>
            {confirmClearModalOpen && <ConfirmModal
                key="clear"
                message="Are you sure you want to clear the board?"
                onYes={() => {
                    clearBoard()
                    setConfirmClearModalOpen(false)
                }}
                onNo={() => {
                    setConfirmClearModalOpen(false)
                }}
            />}

            {winModalOpen && <ConfirmModal
                key="win"
                message="Congratulations, you completed the puzzle!"
                subMessage="clear time: __:__" // TODO
                onYes={() => {
                    setwinModalOpen(false)
                }}
                yesButtonText="Return"
            />}
        </AnimatePresence>
    </div>)
}