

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