// Autorisations par utilisateur, comme dans Pixel : chaque rôle donne des valeurs par défaut,
// l'administrateur coche ou décoche ensuite case par case pour chaque compte.
export const PERM_KEYS = ['creer', 'modifier', 'annuler', 'supprimer', 'corbeille', 'finances', 'devis', 'vt', 'fichiers', 'fichiersSuppr', 'taches', 'prospection', 'parametres', 'utilisateurs'];
export const SCOPES = ['tous', 'miens', 'assignes', 'apporteur'];
export const SECTEURS = ['residentiel', 'tertiaire', 'industriel', 'reseaux', 'agricole', 'transport'];
const T = true, F = false;
export const DEFAULTS = {
  admin: { voir: 'tous', creer: T, modifier: T, annuler: T, supprimer: T, corbeille: T, finances: T, devis: T, vt: T, fichiers: T, fichiersSuppr: T, taches: T, prospection: T, parametres: T, utilisateurs: T },
  commercial: { voir: 'tous', creer: T, modifier: T, annuler: T, supprimer: F, corbeille: F, finances: T, devis: T, vt: T, fichiers: T, fichiersSuppr: T, taches: T, prospection: T, parametres: F, utilisateurs: F },
  technicien: { voir: 'assignes', creer: F, modifier: F, annuler: F, supprimer: F, corbeille: F, finances: F, devis: F, vt: F, fichiers: T, fichiersSuppr: F, taches: T, prospection: F, parametres: F, utilisateurs: F },
  apporteur: { voir: 'apporteur', creer: F, modifier: F, annuler: F, supprimer: F, corbeille: F, finances: F, devis: F, vt: F, fichiers: F, fichiersSuppr: F, taches: F, prospection: F, parametres: F, utilisateurs: F }
};
// nettoie ce que l'administrateur a envoyé
export function cleanPerms(p) {
  if (!p || typeof p !== 'object') return null;
  const o = {};
  PERM_KEYS.forEach(k => { if (typeof p[k] === 'boolean') o[k] = p[k]; });
  if (SCOPES.includes(p.voir)) o.voir = p.voir;
  if (Array.isArray(p.secteurs)) o.secteurs = p.secteurs.filter(s => SECTEURS.includes(s));
  if (typeof p.fiches === 'string') o.fiches = p.fiches.toUpperCase().split(/[\s,;]+/).filter(x => /^[A-Z]{2,4}(-[A-Z]{2,3}(-\d{3})?)?$/.test(x)).slice(0, 40).join(', ');
  return o;
}
export function permsOf(role, custom) {
  const base = Object.assign({ secteurs: [], fiches: '' }, DEFAULTS[role] || DEFAULTS.apporteur);
  return Object.assign(base, cleanPerms(custom) || {});
}
const PREFIX_SECT = { BAR: 'residentiel', BAT: 'tertiaire', IND: 'industriel', RES: 'reseaux', AGRI: 'agricole', TRA: 'transport' };
export function secteurOf(d) {
  if (d.typeOp && SECTEURS.includes(d.typeOp)) return d.typeOp;
  const p = String(d.fiche || '').split('-')[0];
  if (PREFIX_SECT[p]) return PREFIX_SECT[p];
  if (d.secteur === 'maison' || d.secteur === 'residentiel') return 'residentiel';
  return SECTEURS.includes(d.secteur) ? d.secteur : '';
}
// le dossier passe-t-il les filtres de secteurs et de fiches du compte ? (une fiche client sans opération passe toujours)
export function filtreOk(p, d) {
  if (p.secteurs && p.secteurs.length) { const s = secteurOf(d); if (s && !p.secteurs.includes(s)) return false; }
  if (p.fiches) { const f = String(d.fiche || '').toUpperCase(); if (f && !p.fiches.split(/,\s*/).some(x => f.startsWith(x))) return false; }
  return true;
}
