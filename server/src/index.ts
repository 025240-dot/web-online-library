import { app } from './app.js'
import { config } from './config/index.js'

app.listen(config.port, error => {
	if (error) {
		throw error
	}
	console.log(`API is running on http://localhost:${config.port}/api/v1`)
})
