import { db } from "./database";
import { type Game } from "./models";

export async function putGame(game: Game) {
    return await db.games.put(game);
}

export async function getGame(id: string) {
    return await db.games.get(id);
}

export async function deleteGame(id: string) {
    return await db.games.delete(id);
}