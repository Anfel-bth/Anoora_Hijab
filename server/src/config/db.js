import pg from "pg";

const { Pool } = pg;

// One shared pool for the whole app
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Prevents the server from crashing if an idle connection drops
pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

export default pool;
