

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

export function matrixForEach<T>(matrix: T[][], callback: (item: T, x: number, y: number) => void): void {
    for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
            callback(matrix[y][x], x, y)
        }
    }
}

export function matrixMap<T, TOut>(matrix: T[][], callback: (item: T, x: number, y: number) => TOut): TOut[][] {
    const mapped: TOut[][] = []
    for (let y = 0; y < matrix.length; y++) {
        mapped.push([])
        for (let x = 0; x < matrix[y].length; x++) {
            mapped[y].push(callback(matrix[y][x], x, y))
        }
    }
    return mapped
}

export function matrixFilter<T>(matrix: T[][], callback: (item: T, x: number, y: number) => boolean): T[] {
    const filtered: T[] = []
    for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
            if (callback(matrix[y][x], x, y)) {
                filtered.push(matrix[y][x])
            }
        }
    }
    return filtered
}