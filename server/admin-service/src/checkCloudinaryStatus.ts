import "dotenv/config";
import { sql } from "./config/db.js";

const run = async () => {
  const albums = await sql`
    SELECT
      COUNT(*) AS total,
      COUNT(*) FILTER (
        WHERE thumbnail LIKE 'https://res.cloudinary.com/%'
      ) AS cloudinary,
      COUNT(*) FILTER (
        WHERE thumbnail IS NOT NULL
        AND thumbnail NOT LIKE 'https://res.cloudinary.com/%'
      ) AS non_cloudinary
    FROM albums
  `;

  const songs = await sql`
    SELECT
      COUNT(*) AS total,
      COUNT(*) FILTER (
        WHERE thumbnail LIKE 'https://res.cloudinary.com/%'
      ) AS cloudinary_thumbnails,
      COUNT(*) FILTER (
        WHERE audio LIKE 'https://res.cloudinary.com/%'
      ) AS cloudinary_audio,
      COUNT(*) FILTER (
        WHERE thumbnail IS NOT NULL
        AND thumbnail NOT LIKE 'https://res.cloudinary.com/%'
      ) AS other_thumbnails,
      COUNT(*) FILTER (
        WHERE audio IS NOT NULL
        AND audio NOT LIKE 'https://res.cloudinary.com/%'
      ) AS other_audio
    FROM songs
  `;

  console.log("ALBUMS:");
  console.table(albums);

  console.log("SONGS:");
  console.table(songs);

  await sql.end();
};

run().catch(async (error) => {
  console.error(error);
  await sql.end();
  process.exit(1);
});
