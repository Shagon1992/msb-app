// api/ping.js
export default async function handler(req, res) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: 'Supabase env not set' });
  }

  try {
    // Query ringan ke tabel songs (limit 1). Ini aktivitas database nyata.
    const response = await fetch(`${supabaseUrl}/rest/v1/songs?select=id&limit=1`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });

    if (!response.ok) {
      // Tetap return 200 agar cron tidak dianggap gagal total,
      // tapi catat statusnya.
      console.warn('Supabase ping status:', response.status);
    }

    return res.status(200).json({ ok: true, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('Ping error:', error);
    return res.status(500).json({ error: 'Ping failed' });
  }
}