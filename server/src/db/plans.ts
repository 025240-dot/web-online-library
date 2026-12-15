import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const plansFile = fileURLToPath(new URL('../../db/plans.sql', import.meta.url))

async function main(): Promise<void> {
	const sql = await readFile(plansFile, 'utf-8')
	const results = await pool.query(sql)
	const queries = Array.isArray(results) ? results : [results]

	for (const result of queries) {
		if (!result.rows.length) {
			continue
		}
		const lines = result.rows.map((row: Record<string, unknown>) => {
			const plan = row['QUERY PLAN']
			return typeof plan === 'string'
				? plan
				: String((row as { step?: string }).step ?? '')
		})
		console.log(lines.join('\n'))
		console.log('')
	}
}

main()
	.catch(error => {
		console.error(error)
		process.exitCode = 1
	})
	.finally(() => pool.end())
