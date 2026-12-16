import { useState } from "react"
import { AnimatePresence } from "motion/react"
import GameManager from "./components/GameManager"
import { SettingsProvider } from "./contexts/SettingsProvider"
import SettingsPage from "./components/SettingsPage"

export default function App() {
	const [ settingsPageOpen, setSettingsPageOpen ] = useState(false)

	return (<>
		<div className="main_content">
			<SettingsProvider>
				<GameManager
					onSettingsButtonPressed={() => setSettingsPageOpen(true)}
				/>

				<AnimatePresence>
					{ settingsPageOpen && 
						<SettingsPage
							onClose={() => setSettingsPageOpen(false)}
						/> 
					}
				</AnimatePresence>
			</SettingsProvider>
		</div>
	</>)
}