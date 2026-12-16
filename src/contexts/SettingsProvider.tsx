import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { type Settings } from "../db/models";
import { getSettings, updateSettings } from "../db/settings";

interface SettingsContextType {
    settings: Settings | null
    setSettings: React.Dispatch<React.SetStateAction<Settings | null>>
}

export const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

interface Props {
    children: ReactNode
}

export function SettingsProvider({ children }: Props) {
    const [ settings, setSettings ] = useState<Settings | null>(null)

    // run on first mount
    useEffect(() => {
        async function loadSaveData() {
            console.log("loading saved data.")

            // load user settings
            const theSettings = await getSettings() ?? null
            if (!theSettings) {
                console.log("no save data found.")
                // initialize user settings
                setSettings({
                    currentGameID: crypto.randomUUID(),
                    autoSave: true,
                    autoCheckAnswers: true
                })

                return // user has no save data
            } else {
                setSettings({
                    ...theSettings,
                    autoSave: theSettings.autoSave ?? true,
                    autoCheckAnswers: theSettings.autoCheckAnswers ?? true
                })
            }
        }

        loadSaveData()
    }, [])

    useEffect(() => {
        // settings modified, save the settings to DB
        if (settings == null) return
        updateSettings(settings)
    }, [settings])

    return (<>
        <SettingsContext.Provider value={{
            settings: settings,
            setSettings: setSettings
        }}>
            { children }
        </SettingsContext.Provider>
    </>)
}

export function useSettingsContext() {
    const settings = useContext(SettingsContext);

    if (settings == undefined) {
        throw new Error("useSettingsContext must be used within a SettingsContext Provider")
    }

    return settings
}