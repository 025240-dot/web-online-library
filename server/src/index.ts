import { app } from './app.js'
import { config } from './config/index.js'
import { pool } from './db/pool.js'

try {
	await pool.query('SELECT 1')
} catch (error) {
	console.error('Cannot connect to the database. Is docker compose up?', error)
	process.exit(1)
}

const server = app.listen(config.port, error => {
	if (error) {
		throw error
	}
	console.log(`API is running on http://localhost:${config.port}/api/v1`)
})

async function shutdown(): Promise<void> {
	server.close()
	await pool.end()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
