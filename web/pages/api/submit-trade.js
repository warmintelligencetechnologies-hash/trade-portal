import supabase from '../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { symbol, direction, entry_price, sl, tp, lot_size } = req.body;

  if (!symbol || !direction || !entry_price || !sl || !tp || !lot_size) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  if (!['BUY', 'SELL'].includes(direction)) {
    return res.status(400).json({ error: 'Direction must be BUY or SELL.' });
  }

  const sym = symbol.toUpperCase().trim();

  // Block if a pending trade already exists for this symbol
  const { data: existing, error: checkErr } = await supabase
    .from('trades')
    .select('id')
    .eq('symbol', sym)
    .eq('status', 'pending')
    .limit(1);

  if (checkErr) {
    console.error('Supabase check error:', checkErr);
    return res.status(500).json({ error: 'Database error.' });
  }

  if (existing && existing.length > 0) {
    return res.status(409).json({ error: `A pending trade for ${sym} already exists. Wait for it to execute.` });
  }

  const { data, error } = await supabase
    .from('trades')
    .insert({
      symbol: sym,
      direction,
      entry_price: parseFloat(entry_price),
      sl: parseFloat(sl),
      tp: parseFloat(tp),
      lot_size: parseFloat(lot_size),
      status: 'pending',
    })
    .select('id')
    .single();

  if (error) {
    console.error('Supabase insert error:', error);
    return res.status(500).json({ error: 'Failed to queue trade.' });
  }

  return res.status(200).json({ id: data.id });
}
