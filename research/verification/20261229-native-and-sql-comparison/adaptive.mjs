// Fixed-view account lookup: avoid reconstruction when reuse is too low.
// This does NOT establish the frozen-view precondition.
export function planKeys(keys, mode, trustedFrozenView) {
  if (mode === 'stock') return {requested:keys, restore:false};
  if (mode !== 'adaptive') throw new Error('unsupported mode');
  if (!trustedFrozenView) throw new Error('untrusted view');
  if (keys.length < 2) return {requested:keys,restore:false};
  const unique = new Set(keys);
  // A conservative policy: only coalesce when at least 25% of inputs repeat.
  // No per-key Map, output copy, or deduplicated array on the bypass.
  if (unique.size * 4 > keys.length * 3) return {requested:keys,restore:false};
  return {requested:[...unique],restore:true};
}
export function restoreKeys(keys, plan, values) {
  if (values.length !== plan.requested.length) throw new Error('cardinality mismatch');
  if (!plan.restore) return values;
  const byKey = new Map(plan.requested.map((key,i)=>[key,values[i]]));
  return keys.map(k=>{
    if (!byKey.has(k)) throw new Error('missing key');
    return byKey.get(k);
  });
}
