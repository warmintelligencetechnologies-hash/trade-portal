import supabase from '../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (req.headers['x-api-key'] !== process.env.EA_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { id, status } = req.body;

  if (!id || !['executed', 'failed'].includes(status)) {
    return res.status(400).json({ error: 'id and status (executed|failed) are required.' });
  }

  const { error } = await supabase
    .from('trades')
    .update({ status, executed_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'pending');

  if (error) {
    console.error('Supabase update error:', error);
    return res.status(500).json({ error: 'Database error.' });
  }

  return res.status(200).json({ ok: true });
}
