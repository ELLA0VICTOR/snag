import type { Label, Review, Theme } from "./rates";

const rules = [
  ["power-failure", "Stopped working", "The product failed to power on, shut off, stalled, or stopped working.", /\b(?:stopp(?:ed|ing) working|(?:won't|wouldn't|doesn't|didn't) (?:turn on|start|power on)|died|dead|shut(?:s|ting)? off|powered off|(?:randomly|suddenly) stop(?:s|ped)?|wheel error|(?:cannot|can't) move)\b/i],
  ["battery-or-charging", "Battery or charging", "The battery drains quickly or the device fails to charge.", /\b(?:stopp(?:ed|ing) charging|(?:won't|doesn't|wouldn't|didn't) charge|battery (?:died|drains?|life is (?:short|terrible|poor)|last(?:s|ed) (?:only|less))|(?:will not|won't) hold a charge|charging (?:port broke|failed)|issues? (?:with )?charging|not getting a full battery|doesn't (?:fully|completely) charge)\b/i],
  ["breakage", "Parts break or wear out", "Parts cracked, broke, tore, peeled, or wore out during use.", /\b(?:broke|broken|snapped|crack(?:ed|ing)|tore|ripped|fell apart|peel(?:ed|ing|s)|wore out|worn out|frayed|loose stitching)\b/i],
  ["poor-performance", "Poor performance", "The product failed at its main job during use.", /\b(?:weak suction|(?:los(?:t|es)|no|stop(?:ped)? having) suction|(?:doesn't|didn't|won't) (?:really )?(?:pick|blend|clean|cut|mix|heat|vacuum)|not picking up|uneven(?:ly)? (?:cook|heat)|(?:leaves?|left) (?:dirt|debris|chunks)|leak(?:s|ed|ing)|keeps? missing)\b/i],
  ["navigation-and-docking", "Navigation or docking", "An automated cleaner collided, got stuck, missed areas, or failed to dock.", /\b(?:g(?:ot|ets?) stuck on|gets? stuck everywhere|(?:bump(?:s|ed|ing)?|r[au]n(?:s|ning)?) into|hit everything|no (?:cleaning )?mapping|cleans? the same area|sensor issue|(?:won't|can't|couldn't) (?:find the dock|dock|climb)|stuck (?:on|under) (?:the )?(?:carpet|rug|furniture))\b/i],
  ["controls-and-connection", "Controls or connection", "Controls were unresponsive or the product had pairing, app, or connection failures.", /\b(?:unresponsive|freez(?:es|ing)|froze|crash(?:es|ed|ing)|(?:won't|wouldn't|cannot|can't|couldn't|doesn't|didn't) (?:pair|connect|sync|recognize)|disconnect(?:s|ed|ing)?|drops? (?:the )?connection|buttons? (?:stuck|unresponsive|stopped)|no way to control|requires a strong wi-?fi|start(?:s|ed)? when (?:it isn't|it's not) supposed to)\b/i],
  ["noise", "Excessive noise", "The product made loud, disruptive, or abnormal sounds during use.", /\b(?:too loud|extremely loud|very loud|(?:noise|sound) (?:is|was) (?:loud|terrible)|(?:grinding|rattling|squeaking|buzzing|screeching) (?:noise|sound)|squeak(?:s|ed|ing))\b/i],
  ["heat-and-smell", "Heat, smoke, or odor", "The product overheated, emitted smoke, or gave off a persistent unpleasant smell.", /\b(?:overheat(?:s|ed|ing)?|smok(?:es|ed|ing)|caught fire|burning smell|chemical (?:odor|smell)|smells? (?:burnt|bad|like (?:plastic|chemicals)))\b/i],
  ["fit-and-comfort", "Fit or comfort", "Fit, shape, or support caused discomfort in normal use.", /\b(?:uncomfortable|(?:too|very) (?:tight|narrow|wide|hard|small|large)|blisters?|hurts?|painful|poor (?:fit|support)|(?:run|runs) (?:small|large)|(?:no|little) (?:cushioning|lumbar support))\b/i],
  ["missing-contents", "Missing promised contents", "An included product part or accessory was missing.", /\b(?:missing (?:an? |the )?(?:part|screw|head|brush|piece|accessory|charger|cable)|(?:didn't|doesn't) (?:include|come with) (?:an? |the )?(?:part|charger|cable|brush|piece))\b/i],
] as const;

export const keywordThemes: Theme[] = rules.map(([id,label,description]) => ({ id,label,description }));

export function keywordLabel(review: Review, themes = keywordThemes): Label {
  const reported = (review.title + ". " + review.text).replace(/[’]/g,"'").split(/[.!?;\n]+|\bbut\b/i)
    .filter(clause => !/\b(?:if (?:it|they|the)|might|could be|worried|afraid|in case|shipping damage|damaged (?:in transit|by shipping)|arrived (?:broken|damaged)|seller|refund only)\b/i.test(clause));
  const found = rules.filter(([, , , pattern]) => reported.some(clause => {
    const hit = pattern.exec(clause);
    return hit && !/\b(?:no|never|not|without)\b[^,.]{0,16}$/i.test(clause.slice(0,hit.index));
  }));
  const themeIds = new Set<string>();
  for (const [id,label,description,pattern] of found) {
    const match = themes.find(theme => theme.id === id) ?? themes.find(theme => theme.id !== "other" && pattern.test(theme.label + " " + theme.description));
    if (match) themeIds.add(match.id);
    else {
      const words = new Set((label + " " + description).toLowerCase().match(/[a-z]{5,}/g));
      const scored = themes.filter(theme => theme.id !== "other").map(theme => ({ theme, score: [...words].filter(word => (theme.label + " " + theme.description).toLowerCase().includes(word)).length }));
      const best = scored.sort((a,b) => b.score - a.score)[0];
      if (best?.score >= 2) themeIds.add(best.theme.id);
    }
  }
  return { reviewId: review.id, themeIds: [...themeIds].slice(0,3) };
}
