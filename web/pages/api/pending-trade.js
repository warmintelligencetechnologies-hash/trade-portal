import supabase from '../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  if (req.headers['x-api-key'] !== process.env.EA_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const symbol = req.query.symbol?.toUpperCase?.() || null;

  let query = supabase
    .from('trades')
    .select('id, symbol, direction, entry_price, sl, tp, lot_size')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(1);

  if (symbol) query = query.eq('symbol', symbol);

  const { data, error } = await query.single();

  if (error || !data) {
    return res.status(200).json({});
  }

  return res.status(200).json(data);
}
