// Keep session association private: diagnostics are global and exposed separately.
export function walletLedger() {
  const rows = [];
  let epoch = 0;
  function record(sessionId, item, usage) {
    const { requestId, model, effort } = item;
    if (requestId) {
      // A repeated server ID is ambiguous even when the other call had no session.
      for (const row of rows) if (row.requestId === requestId) row.duplicate = true;
    }
    if (!sessionId && !requestId) return;
    rows.push({ sessionId, requestId, duplicate: !!requestId && rows.some(row => row.requestId === requestId),
      local: { model, effort, ...usage } });
    if (rows.length > 8192) rows.shift();
  }
  function snapshot(sessionId) {
    const generation = epoch;
    const selected = rows.filter(row => row.sessionId === sessionId).reverse();
    const eligible = selected.filter(row => row.requestId && !row.duplicate);
    const ids = eligible.map(row => row.requestId);
    return {
      ids,
      current() {
        return generation === epoch && rows.findLast(row => row.sessionId === sessionId) === selected[0]
          && !eligible.some(row => row.duplicate) && (!selected.length || rows.includes(selected.at(-1)));
      },
      summary({ state, byId, today, month }) {
        const wallet = { state, matched: 0, total: selected.length, today, month };
        const last = selected[0];
        if (last) wallet.latest = { ...last.local };
        let quota = 0;
        for (const row of eligible) {
          const bill = byId.get(row.requestId);
          if (row === last && bill?.room) wallet.latest.room = bill.room;
          if (!Number.isFinite(bill?.fee) || bill.fee < 0) continue;
          if (row === last) wallet.latest.fee = bill.fee;
          quota += Math.round(bill.fee * 500000);
          wallet.matched++;
        }
        if (wallet.matched && Number.isSafeInteger(quota)) wallet.session = quota / 500000;
        return wallet;
      },
    };
  }
  return { record, snapshot, clear() { rows.length = 0; epoch++; } };
}

export function tokenCounts(usage) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const fields = {};
  const input = usage?.input_tokens, cached = usage?.input_tokens_details?.cached_tokens;
  if (count(input)) fields.input = input;
  if (input > 0 && count(input) && count(cached) && cached <= input) fields.cached = cached;
  if (count(usage?.output_tokens)) fields.output = usage.output_tokens;
  return fields;
}
