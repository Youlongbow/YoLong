// Preserve article query parameters; remove only known tracking fields.
export function canonicalUrl(raw){
 try{const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;
 u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_/i.test(k)||/^(fbclid|gclid|msclkid|oc)$/i.test(k))u.searchParams.delete(k);
 u.searchParams.sort();return u.href;}catch{return null;}
}
// Cross-language signals are review suggestions, never proof of event identity.
export function eventSignals(title){
 const text=String(title).normalize('NFKC').toLowerCase();
 const concepts={strike:/\bstrike\b|\bgrève\b|\bhuelga\b|罢工/u,kidnap:/kidnap|abduct|enlèvement|secuestro|绑架|劫持/u,closure:/closure|shutdown|fermeture|cierre|关闭|停产|封路/u,attack:/attack|attaque|ataque|袭击/u};
 const places={simandou:/simandou|西芒杜/u,guinea:/guinea|guinée|几内亚/u,pakistan:/pakistan|巴基斯坦/u,balochistan:/balochistan|baloutchistan|俾路支/u,sudan:/sudan|soudan|苏丹/u,nigeria:/nigeria|nigéria|尼日利亚/u,ukraine:/ukraine|ucrania|乌克兰/u};
 return {concepts:Object.keys(concepts).filter(k=>concepts[k].test(text)),places:Object.keys(places).filter(k=>places[k].test(text))};
}
