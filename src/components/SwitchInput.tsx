import style from "./SwitchInput.module.css"

interface Props {
    checked: boolean
    onChange: (checked: boolean) => void
}

export default function SwitchInput({ checked, onChange }: Props) {
    return (
        <label className={style.switch}>
            <input
                type="checkbox"
                checked={checked}
                onChange={event => onChange(event.currentTarget.checked)}
            />
            <span className={[style.slider, style.round].join(" ")}></span>
        </label>
    )
}