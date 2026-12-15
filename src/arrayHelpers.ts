export function tryRemoveElement<T>(array: T[], element: T): boolean {
    const index = array.indexOf(element);
    if (index !== -1) {
        array.splice(index, 1);
    }

    return index !== -1
}

export function get2DArray<T>(length: number, height: number, value: T): T[][] {
    const arr: T[][] = []

    for (let y = 0; y < height; y++) {
        arr.push([])
        for (let x = 0; x < length; x++) {
            arr[y].push(value)
        }
    }

    return arr
}

export function get2DCopy<T>(arr: T[][]): T[][] {
    return arr.map(row => [...row])
}

export function shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
}

export function matrixForEach<T>(matrix: T[][], callback: (item: T, x: number, y: number) => void): void {
    for (let y = 0; y < matrix.length; y++) {
        const width = matrix[y].length
        for (let x = 0; x < width; x++) {
            callback(matrix[y][x], x, y)
        }
    }
}

export function matrixMap<T, TOut>(matrix: T[][], callback: (item: T, x: number, y: number) => TOut): TOut[][] {
    const mapped: TOut[][] = []
    for (let y = 0; y < matrix.length; y++) {
        mapped.push([])
        const width = matrix[y].length
        for (let x = 0; x < width; x++) {
            mapped[y].push(callback(matrix[y][x], x, y))
        }
    }
    return mapped
}

export function matrixFilter<T>(matrix: T[][], callback: (item: T, x: number, y: number) => boolean): T[] {
    const filtered: T[] = []
    for (let y = 0; y < matrix.length; y++) {
        const width = matrix[y].length
        for (let x = 0; x < width; x++) {
            if (callback(matrix[y][x], x, y)) {
                filtered.push(matrix[y][x])
            }
        }
    }
    return filtered
}