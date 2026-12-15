import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const migrationsDir = fileURLToPath(
	new URL('../../db/migrations', import.meta.url)
)

async function main(): Promise<void> {
	await pool.query(`
		CREATE TABLE IF NOT EXISTS schema_migrations (
			name varchar(255) PRIMARY KEY,
			applied_at timestamptz NOT NULL DEFAULT now()
		)
	`)

	const files = (await readdir(migrationsDir))
		.filter(file => file.endsWith('.sql'))
		.sort()

	for (const file of files) {
		const applied = await pool.query(
			'SELECT 1 FROM schema_migrations WHERE name = $1',
			[file]
		)
		if (applied.rowCount) {
			console.log(`skip ${file}`)
			continue
		}

		const sql = await readFile(`${migrationsDir}/${file}`, 'utf-8')
		const client = await pool.connect()
		try {
			await client.query('BEGIN')
			await client.query(sql)
			await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [
				file
			])
			await client.query('COMMIT')
			console.log(`applied ${file}`)
		} catch (error) {
			await client.query('ROLLBACK')
			throw error
		} finally {
			client.release()
		}
	}
}

main()
	.catch(error => {
		console.error(error)
		process.exitCode = 1
	})
	.finally(() => pool.end())
