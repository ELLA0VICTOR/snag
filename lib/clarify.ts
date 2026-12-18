const kitchen = ["air fryer","portable blender","robot vacuums"];
const home = ["robot vacuums","office chair","kids tablet","wireless earbuds"];
const general = ["air fryer","wireless earbuds","robot vacuums","running shoes"];

export function clarifyOptions(question: string, saved: { category: string }[]) {
  const choices = /\b(kitchen|cook|smoothie|meal)\b/i.test(question) ? kitchen
    : /\b(home|room|desk)\b/i.test(question) ? home : general;
  return choices.map(category => ({ category, instant:saved.some(row => row.category === category) }));
}
