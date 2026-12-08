import 'dotenv/config'
import express from 'express'
import { sql } from './config/db.js'
import adminRoutes from './route.js'
import './config/cloudinary.js'
import { ensureRedis } from './redis.js'
import cors from 'cors'

const app = express()

app.use(cors())

app.use(express.json())

type ColumnSpec = Record<string, string>


const albumColumns: ColumnSpec = {
  title: "VARCHAR(255) NOT NULL DEFAULT ''",
  description: "VARCHAR(255) NOT NULL DEFAULT ''",
  thumbnail: "VARCHAR(255) NOT NULL DEFAULT ''",
  created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
}

const songColumns: ColumnSpec = {
  title: "VARCHAR(255) NOT NULL DEFAULT ''",
  description: "VARCHAR(255) NOT NULL DEFAULT ''",
  thumbnail: 'VARCHAR(255)',
  audio: "VARCHAR(255) NOT NULL DEFAULT ''",
  album_id: 'INTEGER REFERENCES albums(id) ON DELETE SET NULL',
  created_at: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
}


const legacyNames: Record<string, string[]> = {
  thumbnail: ['thumbnail_url', 'thumbnailurl', 'cover', 'cover_url', 'coverurl', 'image', 'image_url', 'img'],
  audio: ['audio_url', 'audiourl', 'src', 'file_url', 'url'],
  title: ['name', 'album_name', 'song_name'],
  description: ['desc', 'details'],
}

async function ensureColumns(table: 'albums' | 'songs', required: ColumnSpec) {
  const rows = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = ${table}
  `

  const existing = new Set<string>(rows.map((r) => String(r.column_name)))

  for (const [name, definition] of Object.entries(required)) {
    if (existing.has(name)) continue

    await sql.unsafe(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${name} ${definition}`)
    existing.add(name)
    console.log(`🛠  Added missing column ${table}.${name}`)


    const old = (legacyNames[name] ?? []).find((c) => existing.has(c))

    if (old) {
      await sql.unsafe(
        `UPDATE ${table} SET ${name} = "${old}"::text WHERE ${name} IS NULL OR ${name} = ''`
      )
      console.log(`🛠  Copied ${table}.${old} -> ${table}.${name}`)
    }
  }


  const keep = new Set<string>(['id', ...Object.keys(required)])

  for (const col of existing) {
    if (keep.has(col)) continue

    await sql
      .unsafe(`ALTER TABLE ${table} ALTER COLUMN "${col.replace(/"/g, '""')}" DROP NOT NULL`)
      .catch(() => { })
  }
}

async function initDB() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS albums(
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description VARCHAR(255) NOT NULL,
        thumbnail VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `

    await sql`
      CREATE TABLE IF NOT EXISTS songs(
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description VARCHAR(255) NOT NULL,
        thumbnail VARCHAR(255),
        audio VARCHAR(255) NOT NULL,
        album_id INTEGER REFERENCES albums(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `


    await ensureColumns('albums', albumColumns)
    await ensureColumns('songs', songColumns)

    console.log('✅ Database initialized successfully')
  } catch (error) {
    console.error('❌ Error initDB:', error)
    throw error
  }
}

// ساخت جدول‌ها فقط یک بار برای هر اینستنس سرور انجام می‌شه (نه برای هر درخواست)
let dbReady: Promise<void> | null = null

const ensureDB = () => {
  if (!dbReady) {
    dbReady = initDB().catch((error) => {
      dbReady = null
      throw error
    })
  }
  return dbReady
}

app.get('/', (_req, res) => {
  res.status(200).send('TopMusic Admin Service is running!')
})

app.use(async (_req, res, next) => {
  try {
    await ensureDB()
    await ensureRedis()
    next()
  } catch (error) {
    console.error('Startup error:', error)
    res.status(503).json({ message: 'اتصال به دیتابیس برقرار نشد. کمی بعد دوباره تلاش کن.' })
  }
})

app.use('/api/v1', adminRoutes)

// روی ورسل app همین‌طور export می‌شه و ورسل خودش اجراش می‌کنه.
// فقط روی کامپیوتر خودت (npm run dev) سرور روی پورت اجرا می‌شه.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 4000

  ensureDB()
    .then(() => {
      app.listen(port, '0.0.0.0', () => {
        console.log(`✅ Admin server is running on port ${port}`)
      })
    })
    .catch((err) => {
      console.error('Failed to start server:', err)
      process.exit(1)
    })
}

export default app
