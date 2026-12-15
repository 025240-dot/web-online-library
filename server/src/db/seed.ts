import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const seedFile = fileURLToPath(new URL('../../db/seed.sql', import.meta.url))

async function main(): Promise<void> {
	const sql = await readFile(seedFile, 'utf-8')
	const client = await pool.connect()
	try {
		await client.query('BEGIN')
		await client.query(sql)
		await client.query('COMMIT')
		console.log('Seed data loaded')
	} catch (error) {
		await client.query('ROLLBACK')
		throw error
	} finally {
		client.release()
	}
}

main()
	.catch(error => {
		console.error(error)
		process.exitCode = 1
	})
	.finally(() => pool.end())
