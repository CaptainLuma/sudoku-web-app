import { useEffect, useEffectEvent } from "react"

interface UseWindowKeyboardOptions {
    onKeyDown: (event: KeyboardEvent) => void
    onKeyUp: (event: KeyboardEvent) => void
    onWindowBlur?: () => void
}

export function useWindowKeyboard({
    onKeyDown,
    onKeyUp,
    onWindowBlur
}: UseWindowKeyboardOptions) {
    const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (event.isComposing) return

        const target = event.target
        if (
            target instanceof HTMLElement &&
            (target.isContentEditable || target.closest("input, textarea, select"))
        ) {
            return
        }

        onKeyDown(event)
    })
    const handleKeyUp = useEffectEvent(onKeyUp)
    const handleWindowBlur = useEffectEvent(() => onWindowBlur?.())

    useEffect(() => {
        const keyDownListener = (event: KeyboardEvent) => handleKeyDown(event)
        const keyUpListener = (event: KeyboardEvent) => handleKeyUp(event)
        const blurListener = () => handleWindowBlur()

        window.addEventListener("keydown", keyDownListener)
        window.addEventListener("keyup", keyUpListener)
        window.addEventListener("blur", blurListener)

        return () => {
            window.removeEventListener("keydown", keyDownListener)
            window.removeEventListener("keyup", keyUpListener)
            window.removeEventListener("blur", blurListener)
        }
    }, [])
}