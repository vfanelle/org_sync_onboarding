// Load environment variables from parent .env file
import { config } from 'dotenv'
import { join } from 'path'

// Load parent .env file
config({ path: join(process.cwd(), '../.env') })
