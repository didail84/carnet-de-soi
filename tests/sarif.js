/* Lit les résultats CodeQL (SARIF) : affiche chaque alerte, échoue s'il y a une alerte de niveau « erreur ». */
'use strict';
const fs = require('fs'), path = require('path');
const dossier = process.argv[2] || 'sarif-resultats';
let erreurs = 0, autres = 0;
for (const f of fs.readdirSync(dossier).filter((x) => x.endsWith('.sarif'))) {
  const s = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8'));
  for (const run of s.runs || []) {
    const regles = {};
    ((run.tool && run.tool.driver && run.tool.driver.rules) || []).forEach((r) => { regles[r.id] = r; });
    for (const r of run.results || []) {
      const regle = regles[r.ruleId] || {}, niveau = r.level || (regle.defaultConfiguration && regle.defaultConfiguration.level) || 'warning';
      const lieu = r.locations && r.locations[0] && r.locations[0].physicalLocation;
      const ou = lieu ? lieu.artifactLocation.uri + ':' + ((lieu.region && lieu.region.startLine) || '?') : '?';
      console.log((niveau === 'error' ? '✘ ' : '· ') + '[' + niveau + '] ' + r.ruleId + ' — ' + ou + ' — ' + ((r.message && r.message.text) || '').slice(0, 200));
      if (niveau === 'error') erreurs++; else autres++;
    }
  }
}
console.log(erreurs ? '❌ CodeQL : ' + erreurs + ' alerte(s) graves, ' + autres + ' autre(s)' : '✅ CodeQL : aucune alerte grave (' + autres + ' remarque(s))');
process.exit(erreurs ? 1 : 0);
