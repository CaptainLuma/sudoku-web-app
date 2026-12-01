import Dexie, { type Table } from "dexie";
import { type Game, type Settings } from "./models";


class SudokuDatabase extends Dexie {
    games!: Table<Game, string>
    settings!: Table<Settings, string>

    constructor() {
        super("sudoku-v2-DB");

        this.version(1).stores({
            games: "id, updatedAt",
            settings: ""
        });
    }
}

export const db = new SudokuDatabase()