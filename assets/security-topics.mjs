// Editorial topic labels are additive: retain each event's existing sector.
// Historical assignments were reviewed against the stored bilingual records.
const historicalDroneAttacks = new Set([
 '2026-12-02-russia-azov-anchorage-vessels-damaged',
 '2026-12-01-hormuz-mt-leader-crew-safety',
 '2026-12-02-kuwait-shuaiba-inquiry-preparedness',
 '2026-11-19-mali-africa-corps-lancet-strikes',
 '2026-11-17-004','2026-11-15-001','2026-11-15-004','2026-11-15-005',
 '2026-11-13-008','2026-11-12-004','2026-11-09-004',
 '2026-10-31-019','2026-10-31-025','2026-10-31-026','2026-10-31-027',
 '2026-10-31-028','2026-10-31-034','2026-10-31-055','2026-10-30-005'
]);
export function isDroneAttack(event) {
 return event.incidentTypes?.includes('drone-attack') === true || historicalDroneAttacks.has(event.slug);
}
export function matchesEventCategory(event, category) {
 return !category || (category === 'drone' ? isDroneAttack(event) : event.category === category);
}
// Discovery signal only; an editor must establish actual attack/claim before tagging.
export function droneAttackLead(title = '') {
 return /(?:drone|uav|shahed|lancet)[\s\S]{0,70}(?:attack|strike|hit|kill|intercept|damage)|(?:attack|strike|hit|kill|intercept)[\s\S]{0,70}(?:drone|uav|shahed|lancet)|无人机.{0,30}(?:袭击|攻击|空袭|拦截)|(?:袭击|攻击|空袭).{0,30}无人机|attaque.{0,30}drone|drone.{0,30}(?:frappe|attaque)|ataque.{0,30}dron/iu.test(title);
}
