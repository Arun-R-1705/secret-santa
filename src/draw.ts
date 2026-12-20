// excluded: ["Ravi:Priya", ...] இந்த ஜோடிகள் வரக்கூடாது (ஜோடிகள், சகோதரர்கள் போன்றவர்கள்)
export function drawNames(
  people: string[],
  excluded: string[] = []
): Record<string, string> | null {
  const banned = new Set(excluded);

  for (let attempt = 0; attempt < 1000; attempt++) {
    const receivers = [...people].sort(() => Math.random() - 0.5);
    const ok = people.every(
      (giver, i) =>
        giver !== receivers[i] && !banned.has(`${giver}:${receivers[i]}`)
    );
    if (ok) {
      return Object.fromEntries(people.map((p, i) => [p, receivers[i]]));
    }
  }
  return null; // valid draw சாத்தியம் இல்லை
}
export function handleDropout(
  assignment: Record<string, string>,
  dropped: string,
  excluded: string[] = []
): Record<string, string> | null {
  const banned = new Set(excluded);
  const ok = (g: string, r: string) => g !== r && !banned.has(`${g}:${r}`);

  const giver = Object.keys(assignment).find((g) => assignment[g] === dropped);
  const receiver = assignment[dropped];
  const next = { ...assignment };
  delete next[dropped];

  if (!giver) return next;

  // Case 1: dropped person oda receiver-a giver-ke kudukkalam
  if (ok(giver, receiver)) {
    next[giver] = receiver;
    return next;
  }

  // Case 2: vera oruthar kooda swap pannalam
  for (const p of Object.keys(next)) {
    if (p === giver) continue;
    if (ok(giver, next[p]) && ok(p, receiver)) {
      const temp = next[p];
      next[p] = receiver;
      next[giver] = temp;
      return next;
    }
  }
  return null;
}