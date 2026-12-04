import { describe, expect, it } from "vitest";
import {
    trySolve,
    getDigitsInBox,
    getDigitsInColumn,
    getDigitsInRow,
    getPossibleDigitsForCell,
    trySolveSudoku,
} from "../src/solver/sudokuSolver";

function parseSudokuBoard(input: string): number[][] {
    return input
        .trim()
        .split("\n")
        .map(row =>
            [...row.trim()].map(char =>
                char === "." ? 0 : Number(char)
            )
        );
}

function getStringRep(board: number[][]): string {
    let strBoard = "";

    for (let y = 0; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            const c = board[y][x] > 0 ? String(board[y][x]) : "."

            strBoard += c;
        }

        strBoard += '\n';
    }

    return strBoard;
}

describe("getDigitsInRow", () => {
    it("returns every digit found in the requested row", () => {
        const board = parseSudokuBoard(`
            .........
            .........
            1...5...9
            .........
            .........
            .........
            .........
            .........
            .........
        `);

        expect(getDigitsInRow(board, 2)).toEqual(new Set([1, 5, 9]));
    });

    it("returns an empty set of meaningful digits when the row is empty", () => {
        const board = parseSudokuBoard(`
            .........
            .........
            .........
            .........
            .........
            .........
            .........
            .........
            .........
        `);

        expect(getDigitsInRow(board, 6)).toEqual(new Set());
    });
});

describe("getDigitsInColumn", () => {
    it("returns every digit found in the requested column", () => {
        const board = parseSudokuBoard(`
            .........
            ...2.....
            .........
            .........
            .........
            ...6.....
            .........
            .........
            ...8.....
        `);

        expect(getDigitsInColumn(board, 3)).toEqual(new Set([2, 6, 8]));
    });

    it("returns an empty set of meaningful digits when the column is empty", () => {
        const board = parseSudokuBoard(`
            .........
            .........
            .........
            .........
            .........
            .........
            .........
            .........
            .........
        `);

        expect(getDigitsInColumn(board, 7)).toEqual(new Set());
    });
});

describe("getDigitsInBox", () => {
    it("returns digits from the top-left 3 by 3 box", () => {
        const board = parseSudokuBoard(`
            1........
            ..4......
            .7.......
            .........
            .........
            .........
            .........
            .........
            .........
        `);

        expect(getDigitsInBox(board, 2, 2)).toEqual(new Set([1, 4, 7]));
    });

    it("returns digits from the correct box based on x when y is in the same 3-row band", () => {
        const board = parseSudokuBoard(`
            .........
            .........
            .........
            ...2.....
            .....5...
            ....8....
            .........
            .........
            .........
        `);

        expect(getDigitsInBox(board, 5, 4)).toEqual(new Set([2, 5, 8]));
    });
});

describe("getPossibleDigitsForCell", () => {
    it("excludes digits already present in the row, column, and box", () => {
        const board = parseSudokuBoard(`
            ....3....
            .........
            ....4....
            ...5.....
            1.2......
            .....6...
            .........
            .........
            .........
        `);

        expect(getPossibleDigitsForCell(board, 4, 4)).toEqual([7, 8, 9]);
    });

    it("returns all digits 1 through 9 for an empty board cell", () => {
        const board = parseSudokuBoard(`
            .........
            .........
            .........
            .........
            .........
            .........
            .........
            .........
            .........
        `);

        expect(getPossibleDigitsForCell(board, 8, 8)).toEqual([1,2,3,4,5,6,7,8,9]);
    });
});

describe("trySolve", () => {
    const testCasesValid = [
        {
            board: `
                6..1....2
                8.1.9....
                .75.84...
                43..2.5.1
                5..7..4.9
                .9641.3..
                ....7....
                .6..31.5.
                7.25..6.3
            `,
            solution: `
                649157832
                821396745
                375284196
                437928561
                518763429
                296415378
                153672984
                964831257
                782549613
            `
        },
        {
            board: `
                .3....7..
                ...3..54.
                1..7.....
                4...86.3.
                2.......4
                .7.43...9
                .....8..3
                .62..5...
                ..4....1.
            `,
            solution: `
                536814792
                827369541
                149752386
                495286137
                213597864
                678431259
                951678423
                362145978
                784923615
            `
        },
        {
            board: `
                ....8..1.
                7....1.2.
                .8...23..
                ..5...4.9
                2.1..987.
                ..9....3.
                ...69....
                ....7..83
                ...4.....
            `,
            solution: `
                923786514
                754931628
                186542397
                835217469
                241369875
                679854231
                518693742
                462175983
                397428156
            `
        },
    ]

    it.each(testCasesValid)("should solve valid board.", ({ board, solution }) => {
        const inputBoard = parseSudokuBoard(board)
        const expectedBoard = parseSudokuBoard(solution)

        const result = trySolveSudoku(inputBoard);

        // console.log("returned board:")
        // console.log(result.board ? getStringRep(result.board) : "no board returned")
        // console.log("expected board:")
        // console.log(getStringRep(expectedBoard))

        expect(result.valid, (!result.valid ? result.reason : "")).toBe(true);
        
        if (result.valid) {
            expect(result.board).not.toBeNull();
            expect(result.board).toEqual(expectedBoard);
        }
    });

    const testCasesMultSolutions = [
        {
            board: `
                .3....7..
                ...3...4.
                1..7.....
                .......3.
                ........4
                .7.......
                .....8..3
                .6...5...
                .........
            `
        },
        {
            board: `
                .........
                .........
                .........
                .........
                .........
                .........
                .........
                .........
                .........
            `
        }, 
        {
            board: `
                2........
                .3......6
                ......4..
                .........
                .........
                .........
                .......2.
                .7.......
                ..5......
            `
        }
    ]

    it.each(testCasesMultSolutions)("should reject board with multiple solutions.", ({ board }) => {
        const inputBoard = parseSudokuBoard(board)

        const result = trySolveSudoku(inputBoard);

        // console.log("returned board:")
        // console.log(result.board ? getStringRep(result.board) : "no board returned")

        expect(result.valid).toBe(false);

        if (!result.valid) {
            expect(result.reason).toBe("multiple solutions found")
        }
    });
})