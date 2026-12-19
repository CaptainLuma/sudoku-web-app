import { useSettingsContext } from "../contexts/SettingsProvider"
import style from "./SettingsPage.module.css"
import { motion } from "motion/react"
import SwitchInput from "./SwitchInput"

interface Props {
    onClose: () => void
}

export default function SettingsPage({ onClose }: Props) {
    const settingsContext = useSettingsContext()

    if (!settingsContext.settings) {
        return (<>
            <p>Expected Settings to be initialized</p>
        </>)
    }

    return <motion.div
        className={style.background}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.1 }}
    >
        <div className={style.modal}>
            <div className={style.header}>
                <h2>Settings</h2>
                <div className={style.headerButtons}>
                    {/* <button
                        className={style.saveButton}
                        onClick={onApply}
                    >Apply</button> */}
                    <button 
                        className={style.closeButton}
                        onClick={onClose}
                    >Close</button>
                </div>
            </div>
            <hr />
            <div className={style.content}>
                {/* <div className={style.settingGroup}>
                    <SwitchInput 
                        checked={settingsContext.settings.autoSave}
                        onChange={(value) => settingsContext.setSettings(currentSettings => {
                            console.log("changed!")
                            if (currentSettings == null) return null
                            return {
                                ...currentSettings,
                                autoSave: value
                            }
                        })}
                    />
                    <p>Auto Save</p>
                </div> */}
                <div className={style.settingGroup}>
                    <SwitchInput 
                        checked={settingsContext.settings.autoCheckAnswers}
                        onChange={(value) => settingsContext.setSettings(currentSettings => {
                            console.log("changed!")
                            if (currentSettings == null) return null
                            return {
                                ...currentSettings,
                                autoCheckAnswers: value
                            }
                        })}
                    />
                    <p>Auto Check Answers</p>
                </div>
            </div>
        </div>
    </motion.div>
}