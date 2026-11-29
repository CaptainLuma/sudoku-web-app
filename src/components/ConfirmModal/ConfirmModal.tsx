import style from "./ConfirmModal.module.css"

interface Props {
    message: string;
    subMessage?: string;
    onNo?: (() => void) | null;
    onYes: () => void;
    yesButtonText?: string;
    noButtonText?: string;
}

export default function ConfirmModal({ message, subMessage = "", onNo = null, onYes, noButtonText = "No", yesButtonText = "Yes" }: Props) {
    return (<>
        <div className={style.background}>
            <div className={style.modal}>
                <h3>{message}</h3>
                {subMessage && <p>{subMessage}</p>} 
                <div className={style.modalButtons}>
                    {onNo && <button onClick={onNo}>{noButtonText}</button>}
                    <button onClick={onYes}>{yesButtonText}</button>
                </div>
            </div>
        </div>
    </>)
}