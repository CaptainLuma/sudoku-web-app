import { forwardRef, useEffect } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import style from "./AlertBannerList.module.css"
import imageClose from "../../assets/close-ellipse.svg"

export type AlertType = "info" | "success" | "danger" | "warn"

export interface AlertState {
    message: string
    type: AlertType
    onClose: (alert: AlertState) => void
    onExpire: (alert: AlertState) => void
    id: string
}

interface Props {
    alerts: AlertState[]
}

interface AlertBannerProps {
    alert: AlertState
}

const expireTime = 6000 // milliseconds

const AlertBanner = forwardRef<HTMLDivElement, AlertBannerProps>(function AlertBanner({ alert }, ref) {
    useEffect(() => {
        const timeoutId = window.setTimeout(() => alert.onExpire(alert), expireTime)

        return () => window.clearTimeout(timeoutId)
    }, [alert])

    let classList = [style.alertBanner]

    classList.push(
        alert.type == "info" ? style.info :
        alert.type == "success" ? style.success :
        alert.type == "danger" ? style.danger :
        alert.type == "warn" ? style.warn : ""
    )

    return <motion.div
        ref={ref}
        className={classList.join(" ")}
        layout="position"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
        transition={{ layout: { duration: 0.25, ease: "easeOut" } }}
    >
        <img
            src={imageClose}
            alt="close"
            onClick={() => alert.onClose(alert)}
        />
        <p>{alert.message}</p>
    </motion.div>
})

export default function AlertBannerList({ alerts }: Props) {
    return <MotionConfig reducedMotion="user">
        <div className={style.alertList}>
            <AnimatePresence mode="popLayout">
                {alerts.map(alert =>
                    <AlertBanner key={alert.id} alert={alert} />
                )}
            </AnimatePresence>
        </div>
    </MotionConfig>
}