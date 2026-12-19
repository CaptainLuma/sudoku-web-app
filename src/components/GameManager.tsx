import { useState, useEffect, useRef } from "react"
import { useWindowKeyboard } from "../hooks/useWindowKeyboard"
import SudokuBoardDisplay from "./SudokuBoardDisplay";
import { type CellChange, type HistoryEntry, type SudokuBoard, type Vector2 } from "../models";
import { checkSolved, getBoardCopy, getEmptyBoard, isBoardEmpty } from "../sudokuHelpers";
import { get2DArray, matrixFilter, matrixForEach, matrixMap } from "../arrayHelpers";
import { produce } from "immer";
import { trySolveSudoku } from "../solver/sudokuSolver";
import { generateRandomPuzzle } from "../generator/sudokuGenerator";
import style from "./GameManager.module.css"
import ConfirmModal from "./ConfirmModal/ConfirmModal";
import AlertBannerList from "./AlertBannerList/AlertBannerList";
import { AnimatePresence } from "motion/react";
import { getGame, putGame } from "../db/games";
import { type Game } from "../db/models";
import { useAlerts } from "../hooks/useAlerts";
import { useSettingsContext } from "../contexts/SettingsProvider";

const boardSize = 9
const maxUndoHistoryLength = 50 
const maxRedoHistoryLength = 50 

type PencilMode = "digit" | "corner" | "center"

interface CheckPuzzleResult {
    isCorrent: boolean,
    hasNewIncorrectDigits: boolean,
}

interface Props {
    onSettingsButtonPressed: () => void
}

export default function GameManager({ onSettingsButtonPressed }: Props) {
    const mouseDownRef = useRef(false)
    const mouseWentDownOnBoardRef = useRef(false)
    const shiftDownRef = useRef(false)
    const ctrlDownRef = useRef(false)
    const cellMouseIsOverRef = useRef<Vector2 | null>(null)
    const highlightModeRef = useRef<"highlight" | "erase">("highlight")
    const lastChangeTypeRef = useRef<PencilMode | "hybrid">("digit") // is used to determine when to check the puzzle (potentialy could be removed for simplicity)
    const changeHistoryRef = useRef<HistoryEntry[]>([])
    const redoHistoryRef = useRef<HistoryEntry[]>([])
    const puzzleSolvedRef = useRef(false)
    // const automaticChecks = useRef(false)
    const currentBoardHasBeenChecked = useRef(false)
    const settingsLoaded = useRef(false)
    const userMadeChanges = useRef(false)

    const [ board, setBoard ] = useState<SudokuBoard>(getEmptyBoard(boardSize))
    const [ highlightedCells, setHighlightedCells ] = useState<boolean[][]>(get2DArray(boardSize, boardSize, false))
    const [ solution, setSolution ] = useState<number[][] | null>(null)
    const [ pencilMode, setPencilMode ] = useState<PencilMode>("digit");

    // modals and alerts
    const [ confirmClearModalOpen, setConfirmClearModalOpen ] = useState<boolean>(false)
    const [ winModalOpen, setwinModalOpen ] = useState<boolean>(false)
    const [ confirmSetPuzzleModalOpen, setConfirmSetPuzzleModalOpen ] = useState<boolean>(false)
    const [ confirmGenerateModalOpen, setConfirmGenerateModalOpen ] = useState<boolean>(false)
    // const [ alerts, setAlerts ] = useState<AlertState[]>([])
    const { alerts, addAlert } = useAlerts()

    const settingsContext = useSettingsContext()

    // get user settings to load their last played game
    useEffect(() => { // on settings changed
        if (settingsContext.settings == null) {
            return
        }

        // load last played game (only run on first settings load, not settings changed)
        if (!settingsLoaded.current) {
            getGame(settingsContext.settings.currentGameID).then(game => {
                if (!game) {
                    // game id not found
                    console.log("failed to fetch last played game (id not found).")
                    return
                }

                loadGame(game)
            })
        }
        settingsLoaded.current = true
    }, [settingsContext])

    // on board change
    useEffect(() => {
        if (solution && lastChangeTypeRef.current == "digit") {
            // check for incorrect digits
            if (settingsContext.settings?.autoCheckAnswers && !currentBoardHasBeenChecked.current) {
                const checkResult = checkPuzzle()
                currentBoardHasBeenChecked.current = true
                if (checkResult.hasNewIncorrectDigits) {
                    addAlert({
                        message: "That doesn't look right...",
                        type: "danger"
                    })
                }
            }

            // check if board is solved
            if (checkSolved(board, solution)) {
                if (!puzzleSolvedRef.current) setwinModalOpen(true)
                puzzleSolvedRef.current = true
            } else {
                puzzleSolvedRef.current = false
            }
        }
    }, [board, settingsContext])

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
        if (settingsContext.settings == null) {
            console.log("User settings was never initialized. Creating new user settings.")
            // TODO initialize settings (expose a function through the settingsContext for initializing settings)
            return
        }

        const game: Game = {
            id: settingsContext.settings.currentGameID,
            name: "New Puzzle",
            board: board,
            solution: solution,
            timer: 0, // TODO: add timer to app
            createdAt: Date.now(),
            updatedAt: Date.now()
        }

        try {
            await putGame(game)
            addAlert({
                message: `Game saved. You may close this tab.`,
                type: "success"
            })
        } catch (error) {
            // TODO
            addAlert({
                message: "An error occured trying to save the game.",
                type: "danger"
            })
        }
    }

    function getNumHighlightedCells(): number {
        return matrixFilter(highlightedCells, c => c).length
    }

    function generatePuzzle(forceGenerate?: boolean) {
        if (userMadeChanges.current && !forceGenerate) {
            // the user has made changes. Confirm with the user before overriding them
            setConfirmGenerateModalOpen(true)
            return
        }

        const puzzle = generateRandomPuzzle(boardSize)

        if (!puzzle) {
            addAlert({
                message: "Failed to generate puzzle",
                type: "danger",
            })
            return
        }

        const puzzleBoard = getEmptyBoard(boardSize)
        for (let y = 0; y < boardSize; y++) {
            for (let x = 0; x < boardSize; x++) {
                puzzleBoard[y][x].value = puzzle[y][x] > 0 ? puzzle[y][x] : null
                puzzleBoard[y][x].isStatic = puzzle[y][x] > 0
            }
        }

        const solveResult = trySolveSudoku(puzzle)

        if (!solveResult.valid) {
            addAlert({
                message: "Something went wrong while generating the puzzle. Please try again.",
                type: "danger"
            })
            return
        }

        // save change history
        let historyEntry: HistoryEntry = {
            changes: matrixMap(board, (cell, x, y) => ({ 
                cellX: x,
                cellY: y,
                originalCellState: cell,
            })).flat(),
            changeType: "hybrid",
            solution: solution
        }
        changeHistoryRef.current.push(historyEntry)
    
        setBoard(puzzleBoard)
        setSolution(solveResult.board)

        lastChangeTypeRef.current = "digit"
        currentBoardHasBeenChecked.current = false
        userMadeChanges.current = false
    }

    function setCurrentAsPuzzle(): void {
        if (isBoardEmpty(board)) {
            addAlert({
                message: "Enter a puzzle first to begin solving.",
                type: "warn"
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
            } else if (result.reason == "max calls exceeded") {
                addAlert({
                    message: "Could not set the puzzle because it could not be solved.",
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
                    if (board[y][x].value != null) {
                        draft[y][x].isStatic = true
                        draft[y][x].isIncorrect = false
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

    function checkPuzzle(): CheckPuzzleResult {
        if (solution == null) return {
            isCorrent: true,
            hasNewIncorrectDigits: false,
        }

        let boardCopy = getBoardCopy(board)
        let correct = true
        let hasNewIncorrectDigits = false
        for (let y = 0; y < solution.length; y++) {
            for (let x = 0; x < solution[y].length; x++) {
                if (board[y][x].value == null) {
                    // only check filled in cells (obviously empty cells would be incorrect, but were only check what the user has filled in)
                    continue 
                }

                if (board[y][x].value != solution[y][x]) {
                    correct = false
                    if (!board[y][x].isIncorrect) {
                        // this digit hasn't been marked as incorrect yet
                        boardCopy[y][x].isIncorrect = true
                        hasNewIncorrectDigits = true
                    }
                }
            }
        }

        setBoard(boardCopy)
        return {
            isCorrent: correct,
            hasNewIncorrectDigits: hasNewIncorrectDigits
        }
    }

    function CheckPuzzleManualy() {
        if (solution == null) {
            addAlert({
                message: "A solution has not been set for this puzzle",
                type: "danger"
            })
            return
        }

        const checkresult = checkPuzzle()
        if (checkresult.isCorrent) {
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
            changes: [],
            changeType: reversion.changeType,
            solution: solution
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
        setSolution(reversion.solution)

        // save redo history
        redoHistoryRef.current.push(redoEntry)
        while (redoHistoryRef.current.length > maxRedoHistoryLength) {
            redoHistoryRef.current.shift()
        }

        lastChangeTypeRef.current = reversion.changeType
        currentBoardHasBeenChecked.current = false
    }

    function redo() {
        const reversion = redoHistoryRef.current.pop()

        if (!reversion) {
            return // nothing left to redo, or maximum redos exceeded
        }

        const undoEntry: HistoryEntry = {
            changes: [],
            changeType: reversion.changeType,
            solution: solution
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
        setSolution(reversion.solution)

        // save undo history
        changeHistoryRef.current.push(undoEntry)
        while (changeHistoryRef.current.length > maxUndoHistoryLength) {
            changeHistoryRef.current.shift()
        }

        lastChangeTypeRef.current = reversion.changeType
        currentBoardHasBeenChecked.current = false
    }

    function enterDigitIntoHighlightedCells(digit: number | null) {
        let numCellsChanged = 0
        let changes: CellChange[] = []

        const nextBoard = produce(board, draft => {
            for (let y = 0; y < board.length; y++) {
                for (let x = 0; x < board[y].length; x++) {
                    if (!highlightedCells[y][x]) continue
                    if (board[y][x].isStatic) continue

                    numCellsChanged++
                    changes.push({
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

        setBoard(nextBoard)

        if (numCellsChanged > 0) {
            // save undo history
            const changeType = pencilMode
            const historyEntry: HistoryEntry = {
                changes: changes,
                changeType: pencilMode,
                solution: solution
            }
            changeHistoryRef.current.push(historyEntry)
            redoHistoryRef.current = []
            while (changeHistoryRef.current.length > maxUndoHistoryLength) {
                changeHistoryRef.current.shift()
            }

            lastChangeTypeRef.current = changeType
            currentBoardHasBeenChecked.current = false
            userMadeChanges.current = true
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

        if (event.key == "ArrowLeft") {
            shiftHighlighted(-1, 0)
            return
        }
        if (event.key == "ArrowRight") {
            shiftHighlighted(1, 0)
            return
        }
        if (event.key == "ArrowUp") {
            shiftHighlighted(0, -1)
            return
        }
        if (event.key == "ArrowDown") {
            shiftHighlighted(0, 1)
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

    function shiftHighlighted(xChange: number, yChange: number) {
        const shifted = get2DArray(boardSize, boardSize, false)

        matrixForEach(highlightedCells, (isHighlighted, x, y) => {
            if (!isHighlighted) return

            const xPos = x + xChange
            const yPos = y + yChange

            if (xPos < 0 || xPos >= boardSize || yPos < 0 || yPos >= boardSize) return

            shifted[yPos][xPos] = true
        })

        setHighlightedCells(shifted)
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
            }).flat(),
            changeType: "hybrid",
            solution: solution
        }
        changeHistoryRef.current.push(change)

        setBoard(getEmptyBoard(boardSize))
        setHighlightedCells(get2DArray(boardSize, boardSize, false))
        setSolution(null)

        currentBoardHasBeenChecked.current = false
        lastChangeTypeRef.current = "digit"
        userMadeChanges.current = false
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

        {/* control buttons */}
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
                    onClick={() => generatePuzzle()}
                >Generate puzzle</button>

                <button
                    onClick={() => {
                        if (solution) {
                            setConfirmSetPuzzleModalOpen(true)
                        } else {
                            setCurrentAsPuzzle()
                        }
                    } }
                >Set current as puzzle</button>

                <button
                    className={solution ? "" : style.disabledButton}
                    disabled={solution == null}
                    onClick={CheckPuzzleManualy}
                >Check answers</button>
            </div>
            <div className={style.buttonGroup}>
                <button
                    className={style.settingsButton}
                    onClick={onSettingsButtonPressed}
                >
                    <svg width="800px" height="800px" viewBox="0 0 24 24" fill="none">
                        <path fillRule="evenodd" clipRule="evenodd" d="M12.7848 0.449982C13.8239 0.449982 14.7167 1.16546 14.9122 2.15495L14.9991 2.59495C15.3408 4.32442 17.1859 5.35722 18.9016 4.7794L19.3383 4.63233C20.3199 4.30175 21.4054 4.69358 21.9249 5.56605L22.7097 6.88386C23.2293 7.75636 23.0365 8.86366 22.2504 9.52253L21.9008 9.81555C20.5267 10.9672 20.5267 13.0328 21.9008 14.1844L22.2504 14.4774C23.0365 15.1363 23.2293 16.2436 22.7097 17.1161L21.925 18.4339C21.4054 19.3064 20.3199 19.6982 19.3382 19.3676L18.9017 19.2205C17.1859 18.6426 15.3408 19.6754 14.9991 21.405L14.9122 21.845C14.7167 22.8345 13.8239 23.55 12.7848 23.55H11.2152C10.1761 23.55 9.28331 22.8345 9.08781 21.8451L9.00082 21.4048C8.65909 19.6754 6.81395 18.6426 5.09822 19.2205L4.66179 19.3675C3.68016 19.6982 2.59465 19.3063 2.07505 18.4338L1.2903 17.1161C0.770719 16.2436 0.963446 15.1363 1.74956 14.4774L2.09922 14.1844C3.47324 13.0327 3.47324 10.9672 2.09922 9.8156L1.74956 9.52254C0.963446 8.86366 0.77072 7.75638 1.2903 6.8839L2.07508 5.56608C2.59466 4.69359 3.68014 4.30176 4.66176 4.63236L5.09831 4.77939C6.81401 5.35722 8.65909 4.32449 9.00082 2.59506L9.0878 2.15487C9.28331 1.16542 10.176 0.449982 11.2152 0.449982H12.7848ZM12 15.3C13.8225 15.3 15.3 13.8225 15.3 12C15.3 10.1774 13.8225 8.69998 12 8.69998C10.1774 8.69998 8.69997 10.1774 8.69997 12C8.69997 13.8225 10.1774 15.3 12 15.3Z" fill="currentColor"/>
                    </svg>
                </button>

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
                key="confirmClear"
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

            {confirmSetPuzzleModalOpen && <ConfirmModal
                key="confirmSetPuzzle"
                message="A Puzzle has already been set. Do you want to set it again."
                onYes={() => {
                    setCurrentAsPuzzle()
                    setConfirmSetPuzzleModalOpen(false)
                }}
                onNo={() => {
                    setConfirmSetPuzzleModalOpen(false)
                }}
            />}

            {confirmGenerateModalOpen && <ConfirmModal 
                key="confirmGenerate"
                message="Unsaved Changes"
                subMessage="Do you wish to discard your changes and generate a new puzzle?"
                onYes={() => {
                    generatePuzzle(true)
                    setConfirmGenerateModalOpen(false)
                }}
                onNo={() => {
                    setConfirmGenerateModalOpen(false)
                }}
            />}
        </AnimatePresence>
    </div>)
}