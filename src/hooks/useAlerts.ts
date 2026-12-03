import { useState } from "react";
import { type AlertState } from "../components/AlertBannerList/AlertBannerList";

export function useAlerts() {
    const [ alerts, setAlerts ] = useState<AlertState[]>([])

    function addAlert(alert: Omit<AlertState, "onClose" | "id" | "onExpire">) {
        setAlerts(prev => [... prev, {
            message: alert.message,
            type: alert.type,
            onClose: (a: AlertState) => removeAlert(a),
            onExpire: (a: AlertState) => removeAlert(a),
            id: crypto.randomUUID()
        }])
    }

    function removeAlert(alert: AlertState) {
        setAlerts(prev => prev.filter(a => a !== alert))
    }

    return {
        alerts,
        addAlert: addAlert,
        removeAlert: removeAlert,
    }
}