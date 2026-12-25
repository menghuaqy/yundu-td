const options = () => (g.draft ? g.offerIds.slice() : []);
function draw(a, reroll = false) {
  const i = drafts.indexOf(a.w),
    base = [0, 1, 2].map((n) => 3 * i + n);
  if (!i || a.draftPolicy !== 'random') return base;
  let x = (a.seed ^ Math.imul(a.w, 0x9e3779b9) ^ (reroll ? 0xa32be521 : 0)) >>> 0 || 1;
  function pick(list) {
    for (let j = list.length - 1; j > 0; j--) {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      x >>>= 0;
      const k = x % (j + 1);
      [list[j], list[k]] = [list[k], list[j]];
    }
    return list[0];
  }
  const all = manuals
    .filter(
      (v) =>
        (a.skills.includes('star') || ![3, 12, 33].includes(v.id)) && v.eligible(a) && !a.boons.includes(v.id)
    )
    .map((v) => v.id);
  const result = [],
    old = reroll ? draw(a) : [];
  for (const group of [base, all.filter((id) => id >= 18 && id < 30), all.filter((id) => id >= 30)]) {
    const remaining = all.filter((id) => !result.includes(id)),
      unused = remaining.filter((id) => !old.includes(id));
    const pool = unused.length ? unused : remaining;
    result.push(pick(pool.filter((id) => group.includes(id))) ?? pick(pool));
  }
  return result;
}
function openDraft() {
  g.draft = true;
  g.rerolledThisDraft = false;
  g.offerIds = draw(g);
}
function rerollDraft() {
  if (!g.draft || g.w === 3 || g.rerolledThisDraft || g.draftPolicy !== 'random' || !g.rerollsLeft)
    return false;
  const next = draw(g, true);
  if (next.filter((v) => !g.offerIds.includes(v)).length < 2) return false;
  g.rerollsLeft--;
  g.rerolledThisDraft = true;
  g.offerIds = next;
  return true;
}
function takeGift(i) {
  if (!options().includes(i) || has(i)) return false;
  g.boons.push(i);
  g.draft = false;
  g.offerIds = [];
  g.rerolledThisDraft = false;
  if (g.draftPolicy === 'legacy') g.draftPolicy = 'random';
  if (i === 10 || i === 17) g.hp = Math.min(rule().life, g.hp + (i === 10 ? 5 : 6));
  if (i === 3) g.cooldowns.star = Math.min(g.cooldowns.star, 23);
  return true;
}
function validDraft(a, old) {
  if (
    !['random', 'legacy'].includes(a.draftPolicy) ||
    !Array.isArray(a.offerIds) ||
    ![0, 1, 2].includes(a.rerollsLeft) ||
    typeof a.rerolledThisDraft !== 'boolean'
  )
    return false;
  const fixed = old || a.draftPolicy === 'legacy';
  if ((a.draftPolicy === 'legacy' && !a.draft) || new Set(a.boons).size !== a.boons.length) return false;
  if (
    !a.boons.every(
      (id, i) =>
        Number.isInteger(id) &&
        manuals[id] &&
        (fixed ? Math.floor(id / 3) === i : manuals[id].wave <= drafts[i])
    )
  )
    return false;
  const used = 2 - a.rerollsLeft;
  if (
    used >
      drafts.slice(1).filter((w) => w < a.w || (w === a.w && (!a.draft || a.rerolledThisDraft))).length ||
    (fixed && used) ||
    (a.rerolledThisDraft && (!a.draft || a.w === 3 || !used))
  )
    return false;
  const expected = a.draft ? draw(a, a.rerolledThisDraft) : [];
  return JSON.stringify(expected) === JSON.stringify(a.offerIds);
}
