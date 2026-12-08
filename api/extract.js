import { auth, send } from './_lib.js';

// Lecture d'un rapport de visite technique externe (PDF, photos, Word) par l'IA via Vercel AI Gateway.
// Le navigateur envoie le texte extrait et des images des pages ; on renvoie les données au format du CRM.
const MODEL = process.env.VT_MODEL || 'anthropic/claude-sonnet-5.5';
let GOOD_MODEL = '';
const FREE_FALLBACK = (process.env.VT_FREE_MODELS || 'anthropic/claude-haiku-5.5,google/gemini-3-flash,google/gemini-2.5-flash,google/gemini-3.1-flash-lite,google/gemini-2.5-flash-lite,alibaba/qwen3.5-flash').split(',').map(x => x.trim()).filter(Boolean);
const GATEWAY = process.env.VT_GATEWAY || 'https://ai-gateway.vercel.sh/v1/chat/completions';

const SCHEMA = `{
  "fiche": "IND-BA-110 si bâtiment industriel / usine, BAT-TH-142 si tertiaire (commerce, sport, loisirs, entrepôt tertiaire), sinon vide",
  "visite": { "date": "AAAA-MM-JJ", "technicien": "", "societe": "société qui a réalisé la visite", "contactNom": "", "contactFonction": "", "contactTel": "", "contactEmail": "" },
  "entreprise": { "raison": "raison sociale du client", "siret": "14 chiffres sans espace", "siren": "", "naf": "", "tva": "", "dirigeant": "", "siege": "adresse complète du siège", "adresse": "rue des travaux (sans CP ni ville)", "cp": "", "ville": "", "siretEtab": "SIRET de l'établissement des travaux s'il diffère" },
  "cells": [ {
    "nom": "nom de la cellule / zone / bâtiment",
    "L": "longueur en m", "l": "largeur en m", "surface": "surface au sol en m² (seulement si L et l inconnus)",
    "hFaitage": "hauteur sous plafond ou au faîtage en m", "hBas": "hauteur au point bas en m",
    "sStock": "surface de stockage / racks à déduire en m²", "sExclu": "autre surface exclue en m²",
    "niveaux": "", "closChauffe": "oui|non", "consigne": "température de consigne en °C",
    "tSol": "température mesurée au sol °C", "tPlafond": "température mesurée en plafond °C",
    "cta": "oui|non (centrale de traitement d'air)", "pontRoulant": "oui|non", "pontH": "hauteur du pont roulant en m",
    "thermostat": "oui|non", "destratExist": "oui|non (déstratificateurs déjà présents)",
    "modes": ["modes de chauffage tels qu'écrits"],
    "generateurs": [ { "type": "conv pour convectif (aérotherme, chaudière, rooftop, air pulsé, radiateur) | rad pour radiatif (tubes ou panneaux radiants)", "designation": "", "marque": "", "modele": "", "nb": "nombre", "valeur": "puissance unitaire en kW", "unite": "kW", "lisible": "oui|non (plaque signalétique lisible)", "centrale": "oui si chaudière centrale sinon non" } ],
    "notes": "précisions utiles sur la cellule"
  } ],
  "site": { "compteurs": "", "puissanceSouscrite": "kVA", "pdl": "", "tableau": "", "acces": "nacelle, échafaudage…", "sol": "", "horaires": "", "creneaux": "", "contraintes": "", "observations": "" },
  "manquants": ["informations importantes absentes du rapport pour un dossier CEE de déstratification (hauteur, puissances, plaques…)"]
}`;

const SYSTEM = `Tu lis des rapports de visite technique pour des chantiers de déstratification d'air (fiches CEE IND-BA-110 et BAT-TH-142), rédigés par des sociétés différentes avec des mises en page différentes.
Tu en extrais les données et tu réponds UNIQUEMENT par un objet JSON valide, sans texte autour, au format suivant :
${SCHEMA}
Règles :
- Ne jamais inventer : une valeur absente du rapport reste "" (ou [] pour une liste).
- Nombres avec un point décimal, sans unité (ex. "7.5"). Convertis en kW une puissance donnée en W, kcal/h (÷ 860) ou th/h (÷ 860).
- Une ligne de générateur par modèle d'appareil identique, avec le nombre d'appareils dans "nb".
- Une cellule par volume chauffé distinct décrit dans le rapport ; s'il n'y en a qu'un, une seule cellule.
- Si le rapport donne une puissance totale sans détail, une seule ligne avec nb "1" et cette puissance.`;

// rapports pour toute autre opération CEE (PAC, isolation, équilibrage, ECS…) : bâtiment et chaufferie, pas de cellules
const SCHEMA_GEN = `{
  "fiche": "fiche CEE du dossier si le rapport la confirme, sinon vide",
  "visite": { "date": "AAAA-MM-JJ", "technicien": "", "societe": "", "contactNom": "", "contactFonction": "", "contactTel": "", "contactEmail": "" },
  "entreprise": { "raison": "bénéficiaire : syndic, copropriété, bailleur, société ou particulier", "siret": "", "siren": "", "naf": "", "tva": "", "dirigeant": "", "siege": "", "adresse": "rue des travaux (sans CP ni ville)", "cp": "", "ville": "", "siretEtab": "" },
  "batiment": { "type": "immeuble résidentiel, maison, bureaux, école, EHPAD…", "nbBatiments": "", "nbLogements": "", "surface": "surface chauffée en m²", "niveaux": "", "annee": "année de construction", "observations": "" },
  "chauffage": {
    "chaudieres": [ { "marque": "", "modele": "", "puissance": "puissance utile unitaire en kW", "nb": "", "energie": "gaz|fioul|electricite|bois|reseau|autre", "annee": "", "etat": "" } ],
    "regime": "température de départ d'eau en °C", "emetteurs": "radiateurs, plancher chauffant…", "ecs": "production d'eau chaude sanitaire", "besoin": "besoin ou déperditions en kW", "tbase": "température extérieure de base en °C",
    "pompes": "circulateurs et vannes d'équilibrage", "regulation": "", "local": "chaufferie : accès, emplacement possible d'une PAC, place disponible", "observations": ""
  },
  "isolation": { "description": "parois, réseaux, points singuliers à isoler avec quantités" },
  "site": { "compteurs": "", "puissanceSouscrite": "kVA", "pdl": "", "acces": "", "contraintes": "", "observations": "" },
  "manquants": ["informations importantes absentes du rapport pour monter le dossier CEE de cette fiche"]
}`;
const sysGen = fiche => `Tu lis des rapports de visite technique pour des opérations d'économies d'énergie (CEE), rédigés par des sociétés différentes avec des mises en page différentes. ${fiche ? `L'opération du dossier est la fiche ${fiche} : lis le rapport en fonction de cette fiche (ne parle pas de déstratification si ce n'est pas la fiche).` : ''}
Tu en extrais les données et tu réponds UNIQUEMENT par un objet JSON valide, sans texte autour, au format suivant :
${SCHEMA_GEN}
Règles :
- Ne jamais inventer : une valeur absente du rapport reste "" (ou [] pour une liste).
- Nombres avec un point décimal, sans unité. Convertis en kW une puissance donnée en W, kcal/h (÷ 860) ou th/h (÷ 860).
- Une ligne par modèle de chaudière identique, avec le nombre dans "nb".`;
const isDestrat = f => /^(IND-BA-110|BAT-TH-142)$/.test(String(f || ''));

function extractJSON(t) {
  t = String(t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch (_) { }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('Réponse illisible');
}

export default async function handler(req, res) {
  if (req.method === 'GET' && req.query && req.query.diag) {
    // vérification de la configuration, sans donnée sensible
    const t = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
    let gateway = 0; if (t) { try { gateway = (await fetch('https://ai-gateway.vercel.sh/v1/credits', { headers: { Authorization: 'Bearer ' + t } })).status; } catch (_) { gateway = -1; } }
    return send(res, 200, { key: !!process.env.AI_GATEWAY_API_KEY, oidcHeader: !!req.headers['x-vercel-oidc-token'], oidcEnv: !!process.env.VERCEL_OIDC_TOKEN, gateway });
  }
  const me = await auth(req);
  if (!me || !['admin', 'commercial'].includes(me.role)) return send(res, 401, { error: 'Accès refusé' });
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  const akey = process.env.ANTHROPIC_API_KEY;
  if (!token && !akey) return send(res, 500, { error: 'Lecture automatique non configurée (aucune clé IA)' });
  if (req.method !== 'POST') return send(res, 405, { error: 'POST' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const text = String(body.text || '').slice(0, 120000);
  const fiche = String(body.fiche || '').slice(0, 40), sysPrompt = isDestrat(fiche) ? SYSTEM : sysGen(fiche);
  const images = (Array.isArray(body.images) ? body.images : []).filter(u => /^data:image\/(png|jpe?g|webp);base64,/.test(u)).slice(0, 10);
  if (!text.trim() && !images.length) return send(res, 400, { error: 'Document vide' });

  const content = [{ type: 'text', text: `Rapport de visite technique « ${String(body.name || 'document').slice(0, 120)} ».` + (text.trim() ? `\n\nTexte extrait du document :\n${text}` : '\n\nLe document n\'a pas de texte : lis les images des pages.') + (images.length ? `\n\nCi-dessous ${images.length} image(s) des pages ou photos du rapport, pour les tableaux, plaques signalétiques et valeurs manuscrites.` : '') }];
  images.forEach(u => content.push({ type: 'image_url', image_url: { url: u } }));

  // clé Anthropic directe (variable ANTHROPIC_API_KEY) : prioritaire sur AI Gateway
  if (akey) {
    try {
      const blocks = content.map(c => c.type === 'text' ? { type: 'text', text: c.text } : (() => { const m = c.image_url.url.match(/^data:(image\/[a-z]+);base64,(.*)$/); return m ? { type: 'image', source: { type: 'base64', media_type: m[1].replace('jpg', 'jpeg'), data: m[2] } } : null; })()).filter(Boolean);
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': akey, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: process.env.VT_ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: 8000, temperature: 0, system: sysPrompt, messages: [{ role: 'user', content: blocks }] })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return send(res, 502, { error: 'Lecture IA indisponible (Anthropic) : ' + ((d.error && (d.error.message || d.error.type)) || r.status) });
      return send(res, 200, { ok: true, data: extractJSON((d.content || []).filter(b => b.type === 'text').map(b => b.text).join('')), model: 'anthropic' });
    } catch (e) { return send(res, 500, { error: String(e && e.message || e) }); }
  }
  // modèle demandé, puis modèles ouverts au crédit gratuit d'AI Gateway si le compte est au niveau gratuit
  const chain = [GOOD_MODEL || MODEL, ...FREE_FALLBACK].filter((m, i, a) => m && a.indexOf(m) === i);
  try {
    let lastErr = '';
    for (const model of chain) {
      const r = await fetch(GATEWAY, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: 8000, temperature: 0, messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content }] })
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { GOOD_MODEL = model; return send(res, 200, { ok: true, data: extractJSON(d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content), model }); }
      lastErr = String((d.error && (d.error.message || d.error)) || r.status);
      if (/credit card/i.test(lastErr)) return send(res, 402, { error: 'Lecture IA non activée : Vercel AI Gateway demande une carte bancaire sur le compte Vercel (crédit gratuit mensuel ensuite).' });
      if (!/free tier|not have access|not eligible|rate limit|429/i.test(lastErr) && r.status !== 403 && r.status !== 429) break;
    }
    return send(res, 502, { error: 'Lecture IA indisponible : ' + (/free tier/i.test(lastErr) ? 'aucun modèle de lecture ouvert au crédit gratuit pour le moment.' : lastErr) });
  } catch (e) {
    return send(res, 500, { error: String(e && e.message || e) });
  }
}
