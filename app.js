/* ==========================================================================
   Moteur de la fresque : dessin, loupe, zoom, animations.
   Pour changer le CONTENU du site, il n'y a rien à toucher ici :
   tout se passe dans evenements.js.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- Outils ---------- */
  const JOUR = 86400000;
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactile = window.matchMedia('(hover: none)').matches;
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const doux = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const amorti = (k, dt) => 1 - Math.pow(1 - k, dt / 16.67);
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function alerte(msg) {
    const el = $('#erreur');
    const p = document.createElement('p');
    p.textContent = msg;
    el.appendChild(p);
    el.hidden = false;
  }

  /* ---------- Lecture des données (evenements.js) ---------- */
  let LISTE = null, PERS = {}, CALS = {};
  try { LISTE = EVENEMENTS; } catch (e) { /* géré plus bas */ }
  try { PERS = PERSONNE || {}; } catch (e) { /* facultatif */ }
  try { CALS = Object.assign({}, CALQUES); } catch (e) { /* facultatif */ }
  if (!Array.isArray(LISTE)) {
    if ($('#erreur').hidden) alerte('Impossible de lire la liste EVENEMENTS dans evenements.js.');
    return;
  }
  if (!Object.keys(CALS).length) CALS = { perso: { nom: 'Ma vie', couleur: '#ff7a93' } };
  const ordreCalques = Object.keys(CALS);
  ordreCalques.forEach((id) => { CALS[id].on = true; CALS[id].couleur = CALS[id].couleur || '#ffffff'; });

  const auj = (() => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / JOUR; })();

  function lireDate(v) {
    if (v == null || v === '') return null;
    const s = String(v).trim().toLowerCase();
    if (/^(aujourd'?hui|aujourd’hui|maintenant|en cours)$/.test(s)) return { t: auj, prec: 'jour', enCours: true };
    let m, y, mo = null, d = null;
    if ((m = s.match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/))) {
      y = +m[1]; mo = m[2] ? +m[2] : null; d = m[3] ? +m[3] : null;
    } else if ((m = s.match(/^(?:(\d{1,2})\/)?(\d{1,2})\/(\d{4})$/))) {
      d = m[1] ? +m[1] : null; mo = +m[2]; y = +m[3];
    } else return undefined;
    if ((mo && (mo < 1 || mo > 12)) || (d && (d < 1 || d > 31))) return undefined;
    const prec = d ? 'jour' : mo ? 'mois' : 'annee';
    const t = Date.UTC(y, (mo || 7) - 1, d || (mo ? 15 : 1)) / JOUR;
    return { t, prec, y, mo, d };
  }

  function texteDate(p, court) {
    if (!p) return '';
    if (p.enCours) return "aujourd'hui";
    const mois = court ? MOIS_C : MOIS;
    if (p.prec === 'jour') return `${p.d === 1 ? '1er' : p.d} ${mois[p.mo - 1]} ${p.y}`;
    if (p.prec === 'mois') return `${mois[p.mo - 1]} ${p.y}`;
    return String(p.y);
  }

  function duree(t0, t1) {
    const mois = Math.max(0, Math.round((t1 - t0) / 30.44));
    const a = Math.floor(mois / 12), m = mois % 12;
    const ta = a ? `${a} an${a > 1 ? 's' : ''}` : '';
    const tm = m ? `${m} mois` : '';
    return ta && tm ? `${ta} et ${tm}` : ta || tm || "moins d'un mois";
  }

  /* ---------- Préparation des événements ---------- */
  const evts = [];
  LISTE.forEach((e, i) => {
    if (!e || typeof e !== 'object') return;
    const nom = e.titre || `n°${i + 1}`;
    const d = lireDate(e.date);
    if (!d) { alerte(`Le moment « ${nom} » a une date illisible (« ${e.date} »). Format attendu : 2013-07-05, 2013-07 ou 2013.`); return; }
    let f = null;
    if (e.fin) {
      f = lireDate(e.fin);
      if (!f) alerte(`Le moment « ${nom} » a une date de fin illisible (« ${e.fin} »).`);
      else if (f.t <= d.t) { alerte(`Le moment « ${nom} » finit avant d'avoir commencé.`); f = null; }
    }
    let cal = e.calque;
    if (!CALS[cal]) {
      if (cal) alerte(`Le calque « ${cal} » (utilisé par « ${nom} ») n'existe pas dans CALQUES.`);
      cal = ordreCalques[0];
    }
    evts.push({
      id: i,
      t: d.t,
      t1: f ? f.t : null,
      d, f,
      titre: e.titre || 'Sans titre',
      description: e.description || '',
      icone: e.icone || '✦',
      calque: cal,
      bas: !!CALS[cal].enDessous,
      photos: [].concat(e.photo || [], e.photos || []),
      lien: e.lien || null,
      lieu: e.lieu || '',
      pays: e.pays || null,
      v: 0, vv: 0, y: null, xs: 0, xu: 0, m: 1, niv: 0, el: null, lane: 0, laneCible: 0,
    });
  });

  const naiss = lireDate(PERS.naissance);
  const tNaiss = naiss ? naiss.t : (evts.length ? Math.min(...evts.map((e) => e.t)) : auj - 3650);
  // Les événements « du monde » d'avant la naissance sont masqués.
  for (let i = evts.length - 1; i >= 0; i--) if (evts[i].bas && evts[i].t < tNaiss) evts.splice(i, 1);
  evts.sort((a, b) => a.t - b.t);

  /* ---------- Voyages (carte) ---------- */
  const carteOk = !!(window.CarteVoyages && window.CarteVoyages.disponible());
  const maison = carteOk && PERS.maison ? window.CarteVoyages.paysDe(PERS.maison)[0] || null : null;
  const voyages = [];
  if (carteOk) {
    for (const e of evts) {
      const pays = window.CarteVoyages.paysDe(e.pays, e.lieu).filter((f) => f !== maison || e.pays);
      if (pays.length) { e.voyage = { evt: e, pays }; voyages.push(e.voyage); }
    }
  }

  const tMax = Math.max(auj, ...evts.map((e) => e.t1 || e.t));
  const etendue = Math.max(365, tMax - tNaiss);
  const tDebut = tNaiss - etendue * 0.035;
  const tFin = tMax + etendue * 0.06;

  // Les moments ponctuels, plus les périodes qui ont une icône (affichée au milieu de la période)
  const ponctuels = evts.filter((e) => e.t1 == null || e.icone !== '✦');
  // L'icône d'une période se place là où elle gêne le moins : le plus loin possible des moments précis.
  const datesPrecises = evts.filter((e) => e.t1 == null).map((e) => e.t);
  for (const e of ponctuels) {
    if (e.t1 == null) { e.tm = e.t; continue; }
    let meilleur = (e.t + e.t1) / 2, ecartMax = -1;
    for (let i = 0; i <= 12; i++) {
      const tc = e.t + (e.t1 - e.t) * (0.2 + 0.6 * (i / 12));
      const ecart = Math.min(...datesPrecises.map((d) => Math.abs(d - tc)), 1e9) - Math.abs(i - 6) * 3; // léger biais vers le milieu
      if (ecart > ecartMax) { ecartMax = ecart; meilleur = tc; }
    }
    e.tm = meilleur;
  }
  ponctuels.sort((a, b) => a.tm - b.tm);
  const periodes = evts.filter((e) => e.t1 != null);
  const haut = ponctuels.filter((e) => !e.bas);
  const bas = ponctuels.filter((e) => e.bas);

  /* ---------- Textes de la page ---------- */
  const titre = PERS.titre || (PERS.prenom ? `La fresque de ${PERS.prenom}` : 'Ma timeline');
  document.title = titre;
  $('#titre').textContent = titre;
  $('#sous-titre').textContent = PERS.sousTitre || '';
  $('#astuce').textContent = tactile
    ? 'Glisse le doigt sur la frise pour la loupe · pince pour zoomer · touche un moment'
    : 'Survole la fresque pour la loupe · molette pour zoomer · glisse pour te déplacer · clique sur un moment';

  /* ---------- Géométrie ---------- */
  const scene = $('#scene');
  const canvas = $('#fresque');
  const ctx = canvas.getContext('2d');
  const loupeEl = $('#loupe');
  const loupeDate = $('#loupe-date');
  const geo = { W: 0, H: 0, dpr: 1, Y: 0, Ycible: 0, cx: 0, cxCible: 0, mobile: false, Rc: 140 };
  const vue = { centre: 0, echelle: 1 };   // ce qui est affiché
  const cible = { centre: 0, echelle: 1 }; // où l'on va
  let ancre = null;      // point fixe pendant un zoom
  let vitesse = 0;       // inertie après un glissé
  let sel = null;        // moment sélectionné
  let memo = null;       // vue avant sélection
  let survolP = null;    // période survolée

  const NIV_HAUT = [62, 108, 154, 200];
  const NIV_HAUT_M = [50, 88, 126, 164];
  const NIV_BAS = [74, 116];

  function largeurDispo() { return geo.W; }
  function echelleTout() { return (largeurDispo() * (geo.mobile ? 0.88 : 0.84)) / (tFin - tDebut); }
  function limiterEchelle(s) { return clamp(s, echelleTout() * 0.75, 160); }

  function limiterCentre() {
    const demi = largeurDispo() / 2 / cible.echelle;
    if (demi * 2 >= tFin - tDebut) cible.centre = clamp(cible.centre, tFin - demi, tDebut + demi);
    else cible.centre = clamp(cible.centre, tDebut + demi * 0.4, tFin - demi * 0.4);
  }

  function majCibles() {
    geo.cxCible = geo.W / 2;
    geo.Ycible = geo.H * (geo.mobile ? 0.46 : 0.56);
  }

  function voirTout(immediat) {
    ancre = null;
    vitesse = 0;
    cible.echelle = echelleTout();
    cible.centre = (tDebut + tFin) / 2;
    if (immediat) { vue.echelle = cible.echelle; vue.centre = cible.centre; }
  }

  function mesurer() {
    const toutVu = vue.echelle > 0 && Math.abs(Math.log(cible.echelle / echelleTout())) < 0.06;
    geo.W = window.innerWidth;
    geo.H = window.innerHeight;
    geo.mobile = geo.W < 720;
    geo.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(geo.W * geo.dpr);
    canvas.height = Math.round(geo.H * geo.dpr);
    geo.Rc = geo.mobile ? clamp(geo.W * 0.42, 130, 175) : clamp(Math.min(geo.W * 0.16, geo.H * 0.25), 120, 215);
    majCibles();
    if (!geo.cx) { geo.cx = geo.cxCible; geo.Y = geo.Ycible; }
    if (toutVu) voirTout(false);
    loupeEl.style.width = loupeEl.style.height = `${geo.Rc * 2}px`;
    loupeEl.style.setProperty('--d', `${geo.Rc * 2}px`);
  }

  /* ---------- Loupe (déformation « œil de poisson ») ---------- */
  const loupe = { x: -1e4, px: -1e4, force: 0, cible: 0, vue: false };
  const DISTORSION = 4.2;

  function poisson(x) {
    const d = DISTORSION * loupe.force;
    if (d < 0.02) return x;
    const R = geo.Rc * 1.7;
    const dx = x - loupe.x, ad = Math.abs(dx);
    if (ad >= R || ad < 1e-6) return x;
    const e = Math.exp(d);
    const z = ((e / (e - 1)) * R * (1 - Math.exp(-ad * d / R))) / ad * 0.75 + 0.25;
    return loupe.x + dx * z;
  }
  const grossi = (xu) => poisson(xu + 0.5) - poisson(xu - 0.5);
  const versEcran = (t) => geo.cx + (t - vue.centre) * vue.echelle;
  const X = (t) => poisson(versEcran(t));

  let nCouloirs = 1, nCouloirsAnim = 1;
  const H0 = () => clamp(10 + nCouloirsAnim * 7, 18, 46);
  function hBande(xs) {
    const u = Math.abs(xs - loupe.x) / (geo.Rc * 1.2);
    const b = u < 1 ? 1 - doux(0.38, 1, u) : 0;   // dessus plat, bords arrondis
    const h0 = H0();
    const gonfle = loupe.force * (0.12 + 0.88 * contenuA); // presque plate s'il n'y a rien à montrer
    return h0 + (geo.Rc * (geo.mobile ? 1.05 : 1.12) - h0) * b * gonfle;
  }
  const PAD = 0.15;
  const hCouloir = (h) => (h * (1 - 2 * PAD)) / Math.max(1, nCouloirsAnim);

  function calculerCouloirs() {
    let n = 0;
    for (const id of ordreCalques) {
      if (!CALS[id].on) continue;
      const ps = periodes.filter((p) => p.calque === id);
      if (!ps.length) continue;
      const fins = [];
      for (const p of ps) {
        let i = fins.findIndex((f) => f <= p.t);
        if (i < 0) { i = fins.length; fins.push(0); }
        fins[i] = p.t1;
        p.laneCible = n + i;
      }
      n += fins.length;
    }
    nCouloirs = Math.max(1, n);
  }

  /* ---------- Marqueurs (DOM) ---------- */
  const couche = $('#marqueurs');
  let glisse = 0;
  for (const e of ponctuels) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'marqueur' + (e.bas ? ' bas' : '');
    b.style.setProperty('--c', CALS[e.calque].couleur);
    b.style.visibility = 'hidden';
    const pastille = document.createElement('span');
    pastille.className = 'pastille';
    pastille.textContent = e.icone;
    const et = document.createElement('span');
    et.className = 'etiquette';
    const st = document.createElement('strong');
    st.textContent = e.titre;
    const em = document.createElement('em');
    em.textContent = e.f ? `${texteDate(e.d, true)} → ${texteDate(e.f, true)}` : texteDate(e.d, true);
    et.append(st, em);
    if (e.description || e.photos.length) {
      const plus = document.createElement('span');
      plus.className = 'etiquette-plus';
      if (e.photos.length) {
        const img = document.createElement('img');
        img.src = e.photos[0];
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => img.remove();
        plus.appendChild(img);
      }
      if (e.description) {
        const tx = document.createElement('span');
        tx.className = 'etiquette-texte';
        tx.textContent = String(e.description).replace(/\s+/g, ' ').trim();
        plus.appendChild(tx);
      }
      plus.appendChild(el('span', 'etiquette-voir', 'Voir le souvenir →'));
      et.appendChild(plus);
    }
    e.etiquette = et;
    b.append(pastille, et);
    b.setAttribute('aria-label', `${e.titre}, ${texteDate(e.d)}`);
    b.addEventListener('click', () => { if (glisse < 8) selectionner(e); });
    couche.appendChild(b);
    e.el = b;
  }

  function ressort(e, but, dt) {
    if (reduit) { e.v = but; return; }
    const f = Math.min(3, dt / 16.67);
    e.vv += (but - e.v) * 0.085 * f;
    e.vv *= Math.pow(0.76, f);
    e.v += e.vv * f;
    if (but === 0 && e.v < 0.001) { e.v = 0; e.vv = 0; }
  }

  function placer(liste, cote, niveaux, ecart, k, revealX, dt) {
    const dern = niveaux.map(() => -1e9);
    const zoomRelatif = doux(2.2, 3.5, vue.echelle / echelleTout());
    const actifs = [];
    for (const e of liste) {
      e.xu = versEcran(e.tm);
      e.xs = poisson(e.xu);
      e.m = grossi(e.xu);
      const visible = CALS[e.calque].on && e.xs < revealX;
      ressort(e, visible ? 1 : 0, dt);
      if (e.v <= 0.001 && !visible) { if (e.el.style.visibility !== 'hidden') e.el.style.visibility = 'hidden'; continue; }
      let niv = dern.findIndex((x) => e.xu - x >= ecart);
      if (niv < 0) niv = dern.indexOf(Math.min(...dern));
      dern[niv] = e.xu;
      e.niv = niv;
      // Sous la loupe, les icônes s'effacent : la loupe affiche elle-même le contenu.
      e.cache = loupe.force * (1 - doux(geo.Rc * 0.8, geo.Rc * 1.02, Math.abs(e.xs - loupe.x)));
      actifs.push(e);
    }
    for (const e of actifs) {
      const etir = 1 + (e.m - 1) * 0.28;
      const yc = geo.Y + cote * (hBande(e.xs) / 2 + niveaux[e.niv] * etir);
      e.y = e.y == null ? yc : lerp(e.y, yc, k);
    }
    // Place disponible pour l'étiquette (voisins au même niveau ou juste au-dessus).
    for (const e of actifs) {
      let place = 1e9, placeGrand = 1e9;
      for (const o of actifs) {
        if (o === e || o.cache > 0.9) continue;
        const d = Math.abs(o.xs - e.xs);
        if (o.niv === e.niv || o.niv === e.niv + 1) place = Math.min(place, d);
        if (o.niv >= e.niv) placeGrand = Math.min(placeGrand, d);
      }
      // Les étiquettes proches de la loupe s'effacent pour ne pas la chevaucher.
      const presLoupe = loupe.force * (1 - doux(geo.Rc * 1.05, geo.Rc * 1.6, Math.abs(e.xs - loupe.x)));
      const l = sel === e ? 1 : doux(140, 160, place) * clamp(e.v, 0, 1) * (1 - presLoupe);
      // Une fois zoomé, s'il y a de la place, l'étiquette se déplie (texte + photo).
      const l2 = doux(270, 340, placeGrand) * l * zoomRelatif;
      const s = Math.max(0, e.v);
      const el = e.el;
      const horsEcran = e.xs < -90 || e.xs > geo.W + 90;
      el.style.visibility = horsEcran ? 'hidden' : 'visible';
      if (horsEcran) continue;
      el.style.transform = `translate3d(${e.xs.toFixed(1)}px, ${e.y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
      el.style.opacity = (clamp(e.v, 0, 1) * (1 - e.cache)).toFixed(3);
      el.style.setProperty('--l', l.toFixed(3));
      el.style.setProperty('--l2', l2.toFixed(3));
      // Empêche l'étiquette de dépasser du bord de l'écran.
      if (!e.lw || (l > 0.01 && Math.abs(l2 - (e.l2mesure || 0)) > 0.05)) { e.lw = e.etiquette.offsetWidth || 120; e.l2mesure = l2; }
      const demi = (e.lw * s) / 2 + 8;
      const dx = e.xs - demi < 0 ? demi - e.xs : e.xs + demi > geo.W ? geo.W - demi - e.xs : 0;
      el.style.setProperty('--dx', `${(dx / Math.max(s, 0.01)).toFixed(1)}px`);
      el.style.zIndex = l > 0.5 ? 3 : 1;
      el.style.pointerEvents = e.v > 0.4 && e.cache < 0.5 ? 'auto' : 'none';
      e.etiquette.style.pointerEvents = l > 0.6 && e.cache < 0.5 ? 'auto' : 'none'; // l'étiquette se clique aussi
      el.classList.toggle('actif', sel === e);
    }
    return actifs;
  }

  /* ---------- Dessin ---------- */
  let intro = reduit ? 1 : 0;
  let introDebut = null;

  function couleurA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  function cheminBande(a, b, debutVisible, finVisible) {
    const { Y } = geo;
    const p = new Path2D();
    const pas = 3;
    p.moveTo(a, Y - hBande(a) / 2);
    for (let x = a + pas; x < b; x += pas) p.lineTo(x, Y - hBande(x) / 2);
    p.lineTo(b, Y - hBande(b) / 2);
    if (finVisible) {
      const h = hBande(b);
      const ah = h * 0.55 + 7;
      p.lineTo(b, Y - h / 2 - ah);
      p.lineTo(b + ah * 1.5 + h * 0.3, Y);
      p.lineTo(b, Y + h / 2 + ah);
    }
    p.lineTo(b, Y + hBande(b) / 2);
    for (let x = b - pas; x > a; x -= pas) p.lineTo(x, Y + hBande(x) / 2);
    p.lineTo(a, Y + hBande(a) / 2);
    if (debutVisible) p.arc(a, Y, hBande(a) / 2, Math.PI / 2, Math.PI * 1.5);
    p.closePath();
    return p;
  }

  function graduations(revealX) {
    const { W, Y, cx } = geo;
    const ech = vue.echelle;
    const tA = Math.max(tNaiss, vue.centre + (-80 - cx) / ech);
    const tB = Math.min(tFin, vue.centre + (W + 80 - cx) / ech);
    if (tB <= tA) return [];
    const gMax = 1 + 1.65 * loupe.force;
    const traits = [];
    const libelles = [];
    const ajouter = (t, pasJ, grp, txt, poids) => {
      const xu = versEcran(t);
      if (xu < -80 || xu > W + 80) return;
      const xs = poisson(xu);
      if (xs > revealX) return;
      const m = grossi(xu);
      const a = doux(3, 12, pasJ * ech * m);
      if (a > 0.01) traits.push([xs, a * poids]);
      const seuil = txt.length * 6.5 + 18;
      const la = doux(seuil, seuil + 22, grp * ech * m);
      if (la > 0.01) libelles.push([xs, la, txt, m, poids]);
    };
    const yA = new Date(tA * JOUR).getUTCFullYear();
    const yB = new Date(tB * JOUR).getUTCFullYear();
    for (let y = yA; y <= yB + 1; y++) {
      const t = Date.UTC(y, 0, 1) / JOUR;
      if (t < tNaiss) continue;
      const grp = y % 10 === 0 ? 3652.5 : y % 5 === 0 ? 1826 : 365.25;
      ajouter(t, 365.25, grp, String(y), 1);
    }
    if (30.44 * ech * gMax >= 3 && (tB - tA) < 30.44 * 900) {
      const avecAnnee = 30.44 * ech > 110;
      for (let y = yA; y <= yB; y++) for (let mo = 1; mo < 12; mo++) {
        const t = Date.UTC(y, mo, 1) / JOUR;
        if (t < tA || t > tB) continue;
        ajouter(t, 30.44, mo % 3 === 0 ? 91.3 : 30.44, avecAnnee ? `${MOIS_C[mo]} ${y}` : MOIS_C[mo], 0.5);
      }
    }
    if (ech * gMax >= 3 && (tB - tA) < 2500) {
      for (let t = Math.ceil(tA); t <= tB; t++) {
        const dd = new Date(t * JOUR).getUTCDate();
        if (dd === 1) continue;
        ajouter(t, 1, dd === 8 || dd === 15 || dd === 22 ? 7 : 1, String(dd), 0.3);
      }
    }
    // Traits dans la bande
    ctx.lineWidth = 1;
    for (const [xs, a] of traits) {
      const h = hBande(xs);
      ctx.strokeStyle = `rgba(230,235,255,${(0.28 * a).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(xs, Y - h / 2 + 2);
      ctx.lineTo(xs, Y + h / 2 - 2);
      ctx.stroke();
    }
    return libelles;
  }

  function dessinerLibelles(libelles) {
    const { Y } = geo;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const [xs, a, txt, m, poids] of libelles) {
      const fs = (poids === 1 ? 12 : poids === 0.5 ? 11 : 10) * (1 + (m - 1) * 0.3);
      ctx.font = `${poids === 1 ? 600 : 500} ${fs.toFixed(1)}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = `rgba(232,236,255,${(a * (poids === 1 ? 0.85 : 0.6)).toFixed(3)})`;
      ctx.fillText(txt, xs, Y + hBande(xs) / 2 + 9);
    }
  }

  function dessinerPeriodes(revealX) {
    const { Y, W } = geo;
    for (const p of periodes) {
      if (p.v < 0.01) continue;
      const xa = X(p.t), xb = X(p.t1);
      if (xb < -10 || xa > W + 10 || xa > revealX) continue;
      const a = Math.max(xa, -10), b = Math.min(xb, W + 10, revealX);
      const coul = CALS[p.calque].couleur;
      const fort = p === sel || p === survolP || p === vise;
      const haut = (x) => { const h = hBande(x); return Y - h / 2 + h * PAD + p.lane * hCouloir(h) + 1; };
      const bas = (x) => haut(x) + hCouloir(hBande(x)) - 2;
      ctx.beginPath();
      ctx.moveTo(a, haut(a));
      for (let x = a + 3; x < b; x += 3) ctx.lineTo(x, haut(x));
      ctx.lineTo(b, haut(b));
      ctx.lineTo(b, bas(b));
      for (let x = b - 3; x > a; x -= 3) ctx.lineTo(x, bas(x));
      ctx.lineTo(a, bas(a));
      ctx.closePath();
      ctx.fillStyle = couleurA(coul, (fort ? 0.95 : 0.62) * p.v);
      ctx.fill();
      if (fort) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; ctx.stroke(); }
      // Nom de la période, si la barre est assez grande
      const xm = (Math.max(a, 0) + Math.min(b, W)) / 2;
      const hc = hCouloir(hBande(xm)) - 2;
      if (hc >= 11) {
        const fs = Math.min(hc * 0.62, 15);
        ctx.font = `600 ${fs.toFixed(1)}px Inter, system-ui, sans-serif`;
        const larg = ctx.measureText(p.titre).width;
        const dispo = Math.min(b, W) - Math.max(a, 0);
        if (larg + 14 < dispo) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = `rgba(14,16,34,${(0.9 * p.v * doux(11, 15, hc)).toFixed(3)})`;
          ctx.fillText(p.titre, xm, haut(xm) + hc / 2 + 0.5);
        }
      }
    }
  }

  // Fond de la bulle quand elle affiche un moment : on masque les traits, on met la photo et la couleur.
  const imagesBulle = new Map();
  function imageBulle(src) {
    if (!imagesBulle.has(src)) {
      const img = new Image();
      img.src = src;
      imagesBulle.set(src, img);
    }
    const img = imagesBulle.get(src);
    return img.complete && img.naturalWidth ? img : null;
  }

  function dessinerFondBulle() {
    if (contenuA < 0.01 || !viseAffiche) return;
    const { Y } = geo;
    const R = geo.Rc * 1.2, H = geo.Rc * 1.2;
    const x0 = loupe.x - R;
    const a = 0.97 * contenuA;
    const sombre = ctx.createLinearGradient(x0, 0, x0 + 2 * R, 0);
    sombre.addColorStop(0, 'rgba(13,15,34,0)');
    sombre.addColorStop(0.16, `rgba(13,15,34,${a})`);
    sombre.addColorStop(0.84, `rgba(13,15,34,${a})`);
    sombre.addColorStop(1, 'rgba(13,15,34,0)');
    ctx.fillStyle = sombre;
    ctx.fillRect(x0, Y - H, 2 * R, 2 * H);

    const photo = viseAffiche.photos[0] && imageBulle(viseAffiche.photos[0]);
    if (photo) {
      const h = hBande(loupe.x), w = R * 1.5;
      const ech = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
      const pw = photo.naturalWidth * ech, ph = photo.naturalHeight * ech;
      ctx.globalAlpha = 0.42 * contenuA;
      ctx.drawImage(photo, loupe.x - pw / 2, Y - ph / 2, pw, ph);
      ctx.globalAlpha = 1;
      const bords = ctx.createLinearGradient(loupe.x - w / 2, 0, loupe.x + w / 2, 0);
      bords.addColorStop(0, `rgba(13,15,34,${a})`);
      bords.addColorStop(0.3, 'rgba(13,15,34,0)');
      bords.addColorStop(0.7, 'rgba(13,15,34,0)');
      bords.addColorStop(1, `rgba(13,15,34,${a})`);
      ctx.fillStyle = bords;
      ctx.fillRect(loupe.x - w / 2, Y - H, w, 2 * H);
    }

    const teinte = ctx.createRadialGradient(loupe.x, Y, 0, loupe.x, Y, R);
    teinte.addColorStop(0, couleurA(CALS[viseAffiche.calque].couleur, 0.26 * contenuA));
    teinte.addColorStop(1, couleurA(CALS[viseAffiche.calque].couleur, 0));
    ctx.fillStyle = teinte;
    ctx.fillRect(x0, Y - H, 2 * R, 2 * H);
  }

  function dessiner(revealX, actifsHaut, actifsBas, temps) {
    const { W, H, Y, dpr } = geo;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const xs0 = X(tNaiss), xs1 = X(tFin), xAuj = X(auj);
    const a = Math.max(xs0, -40), b = Math.min(xs1, W + 40);

    ctx.save();
    ctx.beginPath();
    ctx.rect(-50, 0, revealX + 50, H);
    ctx.clip();

    // Faisceau vertical du moment sélectionné
    if (sel) {
      const xm = sel.t1 != null ? (X(sel.t) + X(sel.t1)) / 2 : X(sel.t);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, couleurA(CALS[sel.calque].couleur, 0));
      g.addColorStop(0.5, couleurA(CALS[sel.calque].couleur, 0.16));
      g.addColorStop(1, couleurA(CALS[sel.calque].couleur, 0));
      ctx.fillStyle = g;
      const larg = sel.t1 != null ? Math.max(4, X(sel.t1) - X(sel.t)) : 3;
      ctx.fillRect(xm - larg / 2, 0, larg, H);
    }

    if (b > a) {
      const chemin = cheminBande(a, b, xs0 > -40, xs1 < W + 40);
      const hMax = geo.Rc * 1.12;
      const grad = ctx.createLinearGradient(0, Y - hMax / 2, 0, Y + hMax / 2);
      grad.addColorStop(0, 'rgba(255,255,255,0.15)');
      grad.addColorStop(1, 'rgba(255,255,255,0.05)');

      // Passé : trait plein
      ctx.save();
      ctx.beginPath(); ctx.rect(-50, 0, xAuj + 50, H); ctx.clip();
      ctx.fillStyle = grad;
      ctx.fill(chemin);
      ctx.shadowColor = 'rgba(150,170,255,0.45)';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = 'rgba(235,238,255,0.7)';
      ctx.lineWidth = 1.4;
      ctx.stroke(chemin);
      ctx.restore();

      // Futur : pointillés
      ctx.save();
      ctx.beginPath(); ctx.rect(xAuj, 0, W + 100, H); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill(chemin);
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(235,238,255,0.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke(chemin);
      ctx.restore();

      // Contenu de la bande
      ctx.save();
      ctx.clip(chemin);
      const libelles = graduations(revealX);
      dessinerPeriodes(revealX);
      dessinerFondBulle();
      ctx.restore();
      dessinerLibelles(libelles); // sous la bande, hors du découpage
    }

    // Tiges et points des moments
    const tiges = (liste, cote) => {
      for (const e of liste) {
        if (e.v < 0.02 || e.xs < -60 || e.xs > W + 60) continue;
        const h = hBande(e.xs);
        const coul = CALS[e.calque].couleur;
        const s = e.v;
        const vis = clamp(e.v, 0, 1) * (1 - e.cache);
        if (vis < 0.02 && e !== vise) continue;
        const r = (e.bas ? 15 : 19) * s;
        const y0 = Y + cote * (h / 2 + (e.bas ? 26 : 0));
        const y1 = e.y - cote * r;
        if ((y1 - y0) * cote > 0) {
          ctx.strokeStyle = couleurA(coul, (e.bas ? 0.35 : 0.6) * vis);
          ctx.lineWidth = e === sel ? 2 : 1.2;
          if (e.bas) ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(e.xs, y0);
          ctx.lineTo(e.xs, y1);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (e === vise) {
          // Le moment visé : un point lumineux sur la flèche, relié au texte de la loupe
          const yb = e.bas ? Y + h / 2 : Y - h / 2;
          ctx.save();
          ctx.shadowColor = coul;
          ctx.shadowBlur = 16;
          ctx.fillStyle = coul;
          ctx.beginPath();
          ctx.arc(e.xs, yb, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (!e.bas) {
          ctx.fillStyle = couleurA(coul, Math.max(vis, 0.5 * clamp(e.v, 0, 1)));
          ctx.beginPath();
          ctx.arc(e.xs, Y - h / 2, 2.6 + (e.m - 1) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    tiges(actifsHaut, -1);
    tiges(actifsBas, 1);

    // Aujourd'hui
    if (xAuj > -20 && xAuj < W + 20 && xAuj < revealX) {
      const h = hBande(xAuj);
      const pouls = 0.5 + 0.5 * Math.sin(temps / 500);
      ctx.save();
      ctx.shadowColor = 'rgba(255,211,138,0.9)';
      ctx.shadowBlur = 12 + pouls * 10;
      ctx.strokeStyle = 'rgba(255,211,138,0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xAuj, Y - h / 2 - 8);
      ctx.lineTo(xAuj, Y + h / 2 + 8);
      ctx.stroke();
      ctx.fillStyle = '#ffd38a';
      ctx.beginPath();
      ctx.arc(xAuj, Y, 3.5 + pouls * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(255,211,138,0.95)';
      ctx.fillText("aujourd'hui", xAuj, Y - h / 2 - 12);
    }
    ctx.restore();
  }

  /* ---------- Boucle d'animation ---------- */
  let dernier = performance.now();
  let dateLoupe = '';

  function image(maintenant) {
    const dt = Math.min(50, maintenant - dernier);
    dernier = maintenant;
    const k = reduit ? 1 : amorti(0.16, dt);

    if (vitesse && !glisseEnCours) {
      cible.centre += vitesse * dt;
      vitesse *= Math.pow(0.92, dt / 16.67);
      limiterCentre();
      if (Math.abs(vitesse * vue.echelle) < 0.01) vitesse = 0;
    }

    const lsc = Math.log(cible.echelle);
    vue.echelle = Math.exp(lerp(Math.log(vue.echelle), lsc, k));
    geo.cx = lerp(geo.cx, geo.cxCible, k);
    geo.Y = lerp(geo.Y, geo.Ycible, k);
    if (ancre) {
      vue.centre = ancre.t - (ancre.px - geo.cx) / vue.echelle;
      if (Math.abs(Math.log(vue.echelle) - lsc) < 1e-4) { ancre = null; vue.centre = cible.centre; }
    } else vue.centre = lerp(vue.centre, cible.centre, k);

    nCouloirsAnim = lerp(nCouloirsAnim, nCouloirs, k);
    for (const p of periodes) {
      p.lane = lerp(p.lane, p.laneCible, k);
      ressort(p, CALS[p.calque].on && X(p.t) < revealCourant ? 1 : 0, dt);
    }

    loupe.force = lerp(loupe.force, loupe.cible, reduit ? 1 : amorti(loupe.cible ? 0.12 : 0.2, dt));
    loupe.x = loupe.vue ? lerp(loupe.x, loupe.px, reduit ? 1 : amorti(0.38, dt)) : loupe.px;
    if (loupe.force > 0.01) loupe.vue = true; else if (loupe.cible === 0) loupe.vue = false;

    // Intro : la flèche se dessine de gauche à droite
    if (intro < 1 && introDebut != null) intro = clamp((maintenant - introDebut) / 2200, 0, 1);
    const x0 = X(tNaiss) - 40;
    revealCourant = intro >= 1 ? 1e9 : lerp(x0, geo.W + 60, easeInOut(intro));

    const actifsHaut = placer(haut, -1, geo.mobile ? NIV_HAUT_M : NIV_HAUT, geo.mobile ? 40 : 46, k, revealCourant, dt);
    const actifsBas = placer(bas, 1, NIV_BAS, 36, k, revealCourant, dt);
    dessiner(revealCourant, actifsHaut, actifsBas, maintenant);

    majContenuLoupe();
    majEpoque(dt);

    // Loupe (cercle de verre)
    loupeEl.style.opacity = loupe.force.toFixed(3);
    loupeEl.style.transform = `translate3d(${(loupe.x - geo.Rc).toFixed(1)}px, ${(geo.Y - geo.Rc).toFixed(1)}px, 0) scale(${(0.8 + 0.2 * loupe.force).toFixed(3)})`;
    loupeEl.style.setProperty('--bande', `${hBande(loupe.x).toFixed(1)}px`);
    if (loupe.force > 0.05) {
      const t = vue.centre + (loupe.x - geo.cx) / vue.echelle;
      const dd = new Date(Math.round(t) * JOUR);
      const parJour = vue.echelle * grossi(loupe.x);
      const txt = t < tNaiss ? 'avant' : parJour > 14
        ? `${dd.getUTCDate()} ${MOIS_C[dd.getUTCMonth()]} ${dd.getUTCFullYear()}`
        : `${MOIS[dd.getUTCMonth()]} ${dd.getUTCFullYear()}`;
      if (txt !== dateLoupe) { dateLoupe = txt; loupeDate.textContent = txt; }
    }

    requestAnimationFrame(image);
  }
  let revealCourant = -1e9;

  /* ---------- Contenu affiché dans la loupe ---------- */
  const loupeInfo = $('#loupe-info');
  let vise = null;        // moment visé par la loupe
  let viseAffiche = null; // moment dont le contenu est affiché
  let contenuA = 0;       // opacité animée du contenu
  let curseurMain = false;

  function chercherVise() {
    if (loupe.force < 0.35 || sel || (glisseEnCours && glisse > 6) || pince) return vise && glisseEnCours && glisse <= 6 ? vise : null;
    const portee = geo.Rc * 0.8;
    // 1) Un moment précis (un jour, un mois…) tout proche a la priorité.
    let point = null, dPoint = Infinity;
    for (const e of ponctuels) {
      if (e.t1 != null || !CALS[e.calque].on || e.v < 0.5) continue;
      // Un peu d'« aimant » sur le moment déjà affiché, pour éviter que ça clignote.
      const d = Math.abs(e.xs - loupe.x) - (e === vise ? 12 : 0);
      if (d < dPoint) { dPoint = d; point = e; }
    }
    if (point && dPoint <= (geo.mobile ? 20 : 45)) return point;
    // 2) Sinon, la période survolée (la plus courte si plusieurs se chevauchent).
    let periode = null, duree = Infinity, dPeriode = Infinity, proche = null;
    for (const p of periodes) {
      if (p.v < 0.5 || !CALS[p.calque].on) continue;
      const xa = X(p.t), xb = X(p.t1);
      if (loupe.x >= xa && loupe.x <= xb) {
        if (p.t1 - p.t < duree) { duree = p.t1 - p.t; periode = p; }
      } else {
        const d = Math.min(Math.abs(loupe.x - xa), Math.abs(loupe.x - xb));
        if (d < dPeriode) { dPeriode = d; proche = p; }
      }
    }
    if (periode) return periode;
    // 3) Entre deux choses : ce qui est réellement le plus proche, période ou moment.
    if (proche && dPeriode < dPoint && dPeriode <= portee) return proche;
    return point && dPoint <= portee ? point : null;
  }

  function remplirLoupe(e) {
    loupeEl.style.setProperty('--c', CALS[e.calque].couleur);
    const infos = [e.f ? `${texteDate(e.d, true)} → ${texteDate(e.f, true)}` : texteDate(e.d)];
    const age = phraseAge(e);
    if (age) infos.push(age.replace(/^.* avait /, ''));
    const quand = el('p', 'loupe-quand', `${e.icone !== '✦' ? e.icone + '  ' : ''}${infos.join(' · ')}`);
    const morceaux = [quand, el('h3', null, e.titre)];
    if (e.description) morceaux.push(el('p', 'loupe-texte', String(e.description).replace(/\s+/g, ' ').trim()));
    morceaux.push(el('p', 'loupe-voir', tactile ? 'Touche pour ouvrir' : 'Clique pour ouvrir'));
    loupeInfo.replaceChildren(...morceaux);
    loupeInfo.classList.remove('neuf');
    void loupeInfo.offsetWidth;
    loupeInfo.classList.add('neuf');
    if (e.photos[0]) imageBulle(e.photos[0]); // précharge
  }

  function majContenuLoupe() {
    vise = chercherVise();
    if (vise) bulle.hidden = true;
    const main = !glisseEnCours && (!!vise || !!survolP);
    if (main !== curseurMain) { curseurMain = main; scene.classList.toggle('main', main); }
    if (vise && vise !== viseAffiche) { viseAffiche = vise; remplirLoupe(vise); }
    contenuA = sel ? 0 : lerp(contenuA, vise ? 1 : 0, reduit ? 1 : 0.2);
    loupeEl.style.setProperty('--contenu', contenuA.toFixed(3));
    if (contenuA < 0.01 && !vise) viseAffiche = null;
  }

  /* ---------- Sélection & panneau ---------- */
  const detail = $('#detail');
  const contenu = $('#detail-contenu');
  let focusAvant = null;
  $('#modale-fond').addEventListener('click', () => fermer());

  function ageA(t) {
    const d = new Date(t * JOUR), n = new Date(tNaiss * JOUR);
    let a = d.getUTCFullYear() - n.getUTCFullYear();
    if (d.getUTCMonth() < n.getUTCMonth() || (d.getUTCMonth() === n.getUTCMonth() && d.getUTCDate() < n.getUTCDate())) a--;
    return a;
  }

  function phraseAge(e) {
    if (e.t <= tNaiss + 1) return '';
    const qui = PERS.prenom ? `${PERS.prenom} avait` : "J'avais";
    const a = ageA(e.t);
    const env = e.d.prec !== 'jour' ? 'environ ' : '';
    if (a < 1) {
      const m = Math.floor((e.t - tNaiss) / 30.44);
      return m < 1 ? `${qui} quelques jours` : `${qui} ${env}${m} mois`;
    }
    return `${qui} ${env}${a} an${a > 1 ? 's' : ''}`;
  }

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  // Les périodes en cours au moment d'un événement (« À ce moment-là, Quentin était au collège »)
  function contexte(e) {
    return periodes.filter((p) => p !== e && CALS[p.calque].on && p.t <= e.t && p.t1 >= e.t);
  }

  function remplirPanneau(e) {
    const coul = CALS[e.calque].couleur;
    detail.style.setProperty('--c', coul);
    const morceaux = [];

    // En-tête : photo en grand, ou illustration colorée avec l'icône
    const hero = el('div', 'modale-hero' + (e.photos.length ? ' avec-photo' : ''));
    if (e.photos.length) {
      const grande = document.createElement('img');
      grande.className = 'modale-photo';
      grande.src = e.photos[0];
      grande.alt = e.titre;
      grande.decoding = 'async';
      grande.onerror = () => { hero.classList.remove('avec-photo'); grande.remove(); };
      hero.appendChild(grande);
    }
    hero.appendChild(el('span', 'modale-icone', e.icone));
    morceaux.push(hero);

    if (e.photos.length > 1) {
      const galerie = el('div', 'modale-galerie');
      e.photos.forEach((src, i) => {
        const b = el('button', 'vignette' + (i === 0 ? ' active' : ''));
        b.type = 'button';
        b.setAttribute('aria-label', `Photo ${i + 1}`);
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = () => b.remove();
        b.appendChild(img);
        b.addEventListener('click', () => {
          const grande = hero.querySelector('.modale-photo');
          if (grande) grande.src = src;
          galerie.querySelectorAll('.vignette').forEach((v) => v.classList.toggle('active', v === b));
        });
        galerie.appendChild(b);
      });
      morceaux.push(galerie);
    }

    const corps = el('div', 'modale-corps');
    const ligne = el('div', 'modale-ligne');
    ligne.append(el('span', 'detail-calque', CALS[e.calque].nom || e.calque));
    let date = texteDate(e.d);
    if (e.f) date = `${date} → ${texteDate(e.f)}`;
    ligne.append(el('span', 'detail-date', date.charAt(0).toUpperCase() + date.slice(1)));
    corps.appendChild(ligne);
    const titre = el('h2', null, e.titre);
    titre.id = 'modale-titre';
    corps.appendChild(titre);

    const infos = el('div', 'modale-infos');
    const age = phraseAge(e);
    if (age) infos.appendChild(el('span', null, `🎂 ${age}`));
    if (e.f) infos.appendChild(el('span', null, `⏳ ${duree(e.t, e.t1)}`));
    if (e.lieu) infos.appendChild(el('span', null, `📍 ${e.lieu}`));
    if (infos.children.length) corps.appendChild(infos);

    if (e.voyage) {
      const bloc = el('div', 'modale-carte-voyage');
      const cv = document.createElement('canvas');
      cv.className = 'modale-globe';
      cv.setAttribute('aria-label', 'Carte du voyage');
      const noms = e.voyage.pays.map(window.CarteVoyages.nomFr);
      const trajet = el('p', 'modale-trajet', (maison ? `🏠 ${window.CarteVoyages.nomFr(maison)} → ` : '') + noms.join(' → '));
      bloc.append(cv, trajet);
      corps.appendChild(bloc);
    }

    if (e.description) {
      const tx = el('div', 'detail-texte');
      for (const par of String(e.description).split(/\n\s*\n/)) tx.appendChild(el('p', null, par.trim()));
      corps.appendChild(tx);
    }

    const ctx2 = contexte(e);
    if (ctx2.length) {
      const bloc = el('div', 'modale-contexte');
      bloc.appendChild(el('p', 'modale-contexte-titre', 'À ce moment-là'));
      for (const p of ctx2) {
        const b = el('button', 'modale-contexte-lien');
        b.type = 'button';
        b.style.setProperty('--c', CALS[p.calque].couleur);
        b.textContent = `${p.icone !== '✦' ? p.icone + ' ' : ''}${p.titre}`;
        b.addEventListener('click', () => selectionner(p));
        bloc.appendChild(b);
      }
      corps.appendChild(bloc);
    }

    if (e.lien) {
      const a = el('a', 'detail-lien', 'En savoir plus ↗');
      a.href = e.lien;
      a.target = '_blank';
      a.rel = 'noopener';
      corps.appendChild(a);
    }
    morceaux.push(corps);

    if (globeModale) { globeModale.detruire(); globeModale = null; }
    contenu.replaceChildren(...morceaux);
    const cv = contenu.querySelector('.modale-globe');
    if (cv) {
      globeModale = new window.CarteVoyages.Globe(cv, { zoom: true, maison, couleur: CALS[e.calque].couleur });
      globeModale.setVoyages([e.voyage]);
      globeModale.choisir(e.voyage);
    }
    contenu.scrollTop = 0;
    contenu.classList.remove('neuf');
    void contenu.offsetWidth;
    contenu.classList.add('neuf');
    const liste = visibles();
    const i = liste.indexOf(e);
    $('#precedent').disabled = i <= 0;
    $('#suivant').disabled = i < 0 || i >= liste.length - 1;
  }

  const visibles = () => evts.filter((e) => CALS[e.calque].on);

  function selectionner(e) {
    if (!memo) memo = { centre: cible.centre, echelle: cible.echelle };
    sel = e;
    ancre = null;
    vitesse = 0;
    majCibles();
    const larg = largeurDispo();
    const span = e.t1 != null ? e.t1 - e.t : 0;
    cible.echelle = limiterEchelle(span > 0 ? (larg * 0.55) / span : larg / (e.d.prec === 'annee' ? 1100 : e.d.prec === 'mois' ? 420 : 160));
    cible.centre = e.t + span / 2;
    remplirPanneau(e);
    if (!detail.classList.contains('ouvert')) focusAvant = document.activeElement;
    detail.classList.add('ouvert');
    detail.setAttribute('aria-hidden', 'false');
    loupe.cible = 0;
    bulle.hidden = true;
    setTimeout(() => $('#fermer').focus({ preventScroll: true }), 50);
    document.body.classList.add('selection', 'interagi');
  }

  function fermer() {
    if (globeModale) { setTimeout(() => { if (!sel && globeModale) { globeModale.detruire(); globeModale = null; } }, 500); }
    if (!sel) return;
    sel = null;
    majCibles();
    if (memo) { cible.centre = memo.centre; cible.echelle = limiterEchelle(memo.echelle); memo = null; }
    limiterCentre();
    detail.classList.remove('ouvert');
    detail.setAttribute('aria-hidden', 'true');
    if (focusAvant && focusAvant.focus) focusAvant.focus({ preventScroll: true });
    focusAvant = null;
    document.body.classList.remove('selection');
  }

  function voisin(dir) {
    if (!sel) return;
    const liste = visibles();
    const i = liste.indexOf(sel);
    const n = liste[i + dir];
    if (n) selectionner(n);
  }

  $('#fermer').addEventListener('click', fermer);
  $('#precedent').addEventListener('click', () => voisin(-1));
  $('#suivant').addEventListener('click', () => voisin(1));

  /* ---------- Calques ---------- */
  const nav = $('#calques');
  for (const id of ordreCalques) {
    const n = evts.filter((e) => e.calque === id).length;
    if (!n) continue;
    const b = el('button', 'puce');
    b.type = 'button';
    b.style.setProperty('--c', CALS[id].couleur);
    b.setAttribute('aria-pressed', 'true');
    b.append(el('i'), document.createTextNode(CALS[id].nom || id));
    b.addEventListener('click', () => {
      CALS[id].on = !CALS[id].on;
      b.setAttribute('aria-pressed', String(CALS[id].on));
      if (sel && sel.calque === id) fermer();
      calculerCouloirs();
    });
    nav.appendChild(b);
  }

  /* ---------- Zoom ---------- */
  function zoomer(px, f, immediat) {
    vitesse = 0;
    const cx = geo.cxCible;
    const t = cible.centre + (px - cx) / cible.echelle;
    cible.echelle = limiterEchelle(cible.echelle * f);
    cible.centre = t - (px - cx) / cible.echelle;
    limiterCentre();
    if (immediat || reduit) { vue.echelle = cible.echelle; vue.centre = cible.centre; ancre = null; }
    else ancre = { px, t: cible.centre + (px - cx) / cible.echelle };
    document.body.classList.add('interagi');
  }

  $('#zoom-plus').addEventListener('click', () => zoomer(geo.cxCible, 1.8));
  $('#zoom-moins').addEventListener('click', () => zoomer(geo.cxCible, 1 / 1.8));
  $('#zoom-tout').addEventListener('click', () => { fermer(); voirTout(false); });

  scene.addEventListener('wheel', (e) => {
    e.preventDefault();
    const unite = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? geo.W : 1;
    const dx = e.deltaX * unite, dy = e.deltaY * unite;
    if (!e.ctrlKey && Math.abs(dx) > Math.abs(dy)) {
      ancre = null;
      cible.centre += dx / cible.echelle;
      limiterCentre();
    } else {
      zoomer(e.clientX, Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0018)), false);
    }
    document.body.classList.add('interagi');
  }, { passive: false });

  /* ---------- Souris & doigts ---------- */
  const pointeurs = new Map();
  let glisseEnCours = null;
  let pince = null;
  // Au doigt : glisser sur la frise promène la loupe ; en levant le doigt, elle reste ouverte pour lire.
  let balayage = null;
  let loupeCollee = false;
  // On entre dans la loupe près de la flèche ; on en sort dès qu'on s'éloigne un peu.
  const dansZone = (y) => {
    if (sel) return false;
    const dy = Math.abs(y - geo.Y);
    return dy < geo.Rc * (loupe.cible > 0 ? 0.8 : 0.55);
  };

  function periodeA(x, y) {
    for (let i = periodes.length - 1; i >= 0; i--) {
      const p = periodes[i];
      if (p.v < 0.5) continue;
      if (x < X(p.t) || x > X(p.t1)) continue;
      const h = hBande(x);
      const top = geo.Y - h / 2 + h * PAD + p.lane * hCouloir(h);
      if (y >= top - 3 && y <= top + hCouloir(h) + 3) return p;
    }
    return null;
  }

  const bulle = $('#bulle');
  function majBulle(x, y) {
    const p = periodeA(x, y);
    survolP = p;
    if (!p || loupe.cible > 0) { bulle.hidden = true; return; }
    bulle.replaceChildren(el('strong', null, `${p.icone !== '✦' ? p.icone + ' ' : ''}${p.titre}`), el('em', null, `${texteDate(p.d, true)} → ${texteDate(p.f, true)}`));
    bulle.hidden = false;
    const w = bulle.offsetWidth;
    bulle.style.transform = `translate(${clamp(x - w / 2, 8, geo.W - w - 8)}px, ${y - 58}px)`;
  }

  scene.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType !== 'mouse' && pointeurs.size === 1) {
      const surMarqueur = e.target instanceof Element && e.target.closest('.marqueur');
      const dy = Math.abs(e.clientY - geo.Y);
      const dansLoupe = loupeCollee && Math.abs(e.clientX - loupe.x) < geo.Rc && dy < geo.Rc;
      if (!sel && !surMarqueur && (dansLoupe || dy < geo.Rc * 0.6)) {
        balayage = { id: e.pointerId, dernierX: e.clientX, bouge: 0, ouvrir: dansLoupe ? vise : null };
        glisseEnCours = null;
        glisse = 0;
        vitesse = 0;
        if (!balayage.ouvrir) {
          loupe.px = e.clientX;
          if (!loupe.vue) loupe.x = loupe.px;
          loupe.cible = 1;
        }
        loupeCollee = false;
        document.body.classList.add('interagi');
        return;
      }
      // Toucher ailleurs referme la loupe
      loupeCollee = false;
      loupe.cible = 0;
    }
    if (pointeurs.size === 1) {
      glisseEnCours = { x: e.clientX, dernierX: e.clientX, dernierT: performance.now(), v: 0 };
      glisse = 0;
      vitesse = 0;
      ancre = null;
      cible.centre = vue.centre;
      cible.echelle = vue.echelle;
      scene.classList.add('saisi');
    } else if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()];
      pince = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      glisseEnCours = null;
      balayage = null;
      loupeCollee = false;
      loupe.cible = 0;
      glisse = 99;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (pointeurs.has(e.pointerId)) pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pince && pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pince.d > 0) zoomer((a.x + b.x) / 2, d / pince.d, true);
      pince.d = d;
      loupe.cible = 0;
      return;
    }
    if (balayage && e.pointerId === balayage.id) {
      balayage.bouge += Math.abs(e.clientX - balayage.dernierX);
      balayage.dernierX = e.clientX;
      if (balayage.bouge > 10) balayage.ouvrir = null; // finalement, on promène la loupe
      if (!balayage.ouvrir) { loupe.px = e.clientX; loupe.cible = 1; }
      return;
    }
    if (glisseEnCours && pointeurs.has(e.pointerId)) {
      const dx = e.clientX - glisseEnCours.dernierX;
      glisse += Math.abs(dx);
      if (glisse > 6) {
        // On divise par le grossissement pour que le contenu suive le doigt sous la loupe.
        const g = Math.max(1, grossi(loupe.x) * (loupe.force > 0.3 ? 1 : 0) || 1);
        const dt = -dx / (vue.echelle * g);
        cible.centre += dt;
        vue.centre += dt;
        limiterCentre();
        const maint = performance.now();
        const dtm = Math.max(1, maint - glisseEnCours.dernierT);
        glisseEnCours.v = lerp(glisseEnCours.v, dt / dtm, 0.5);
        glisseEnCours.dernierT = maint;
        document.body.classList.add('interagi');
        bulle.hidden = true;
      }
      glisseEnCours.dernierX = e.clientX;
    }
    if (e.pointerType === 'mouse') {
      loupe.px = e.clientX;
      if (!loupe.vue) loupe.x = loupe.px;
      const surPanneau = e.target instanceof Element && e.target.closest('.detail, .commandes, .calques');
      loupe.cible = dansZone(e.clientY, e.clientX) && !surPanneau ? 1 : 0;
    }
    if (e.pointerType === 'mouse' && !glisseEnCours) majBulle(e.clientX, e.clientY);
  });

  function relacher(e) {
    if (!pointeurs.has(e.pointerId)) return;
    pointeurs.delete(e.pointerId);
    if (pointeurs.size < 2) pince = null;
    if (balayage && e.pointerId === balayage.id) {
      const b = balayage;
      balayage = null;
      if (b.ouvrir && e.type === 'pointerup') { loupe.cible = 0; selectionner(b.ouvrir); }
      else { loupeCollee = true; loupe.cible = 1; } // la loupe reste ouverte pour lire
      return;
    }
    if (glisseEnCours && pointeurs.size === 0) {
      if (glisse < 8 && e.type === 'pointerup') {
        const surMarqueur = e.target instanceof Element && e.target.closest('.marqueur');
        if (!surMarqueur) {
          const p = (vise && e.pointerType === 'mouse' ? vise : null) || periodeA(e.clientX, e.clientY);
          if (p) selectionner(p);
          else if (sel) fermer();
        }
      } else if (performance.now() - glisseEnCours.dernierT < 80) {
        vitesse = glisseEnCours.v;
      }
      glisseEnCours = null;
    }
    if (pointeurs.size === 0) scene.classList.remove('saisi');
    if (e.pointerType !== 'mouse' && !loupeCollee) loupe.cible = 0;
  }
  window.addEventListener('pointerup', relacher);
  window.addEventListener('pointercancel', relacher);
  document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; loupe.cible = 0; bulle.hidden = true; });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fermer();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (sel) voisin(dir);
      else { ancre = null; cible.centre += (dir * largeurDispo() * 0.2) / cible.echelle; limiterCentre(); }
    } else if (e.key === '+' || e.key === '=') zoomer(geo.cxCible, 1.5);
    else if (e.key === '-' || e.key === '_') zoomer(geo.cxCible, 1 / 1.5);
    else if (e.key === '0') { fermer(); voirTout(false); }
  });

  window.addEventListener('resize', () => { mesurer(); limiterCentre(); });

  /* ---------- Carte dans les fiches de voyage ---------- */
  let globeModale = null;

  /* ---------- Ambiance des époques ---------- */
  let EPOQ = [];
  try { EPOQ = Array.isArray(EPOQUES) ? EPOQUES : []; } catch (err) { /* facultatif */ }
  const ciel = $('.ciel');
  const aurores = $('#aurores');
  const nomEpoqueEl = $('#epoque-nom');
  const couchesEpoque = EPOQ.map((ep, i) => {
    const [c1, c2, c3] = [].concat(ep.couleurs || []).concat(['#5b4bff', '#ff4f86', '#12c4a8']).slice(0, 3);
    const d = el('div', 'epoque');
    d.style.background = [
      `radial-gradient(70vmax 55vmax at 6% -4%, ${couleurA(c1, 0.5)}, transparent 70%)`,
      `radial-gradient(60vmax 50vmax at 96% 4%, ${couleurA(c2, 0.38)}, transparent 70%)`,
      `radial-gradient(85vmax 55vmax at 45% 112%, ${couleurA(c3, 0.34)}, transparent 70%)`,
    ].join(',');
    ciel.insertBefore(d, nomEpoqueEl);
    return { ep, d, a: 0, ecrit: 0, debut: i ? +EPOQ[i - 1].jusqua : -100, fin: i === EPOQ.length - 1 ? 1000 : +ep.jusqua };
  });
  let nomEpoque = '', minuterieNom = null, forceEpoque = 0;

  function majEpoque(dt) {
    if (!couchesEpoque.length) return;
    let t;
    if (sel) t = sel.t1 != null ? (sel.t + sel.t1) / 2 : sel.t;
    else if (loupe.force > 0.3) t = vue.centre + (loupe.x - geo.cx) / vue.echelle;
    else t = vue.centre;
    const age = (Math.min(t, auj) - tNaiss) / 365.25;
    // L'ambiance s'installe quand on explore (loupe, zoom, fiche) ; vue d'ensemble = ciel neutre.
    const force = sel ? 1 : Math.max(doux(0.3, 0.8, loupe.force), doux(1.8, 3.2, vue.echelle / echelleTout()));
    const k = reduit ? 1 : amorti(0.035, dt);
    forceEpoque = lerp(forceEpoque, force, k);
    let somme = 0;
    const poids = couchesEpoque.map((c) => {
      const v = doux(c.debut - 0.8, c.debut + 0.8, age) * (1 - doux(c.fin - 0.8, c.fin + 0.8, age));
      somme += v;
      return v;
    });
    let meilleur = null, max = 0;
    couchesEpoque.forEach((c, i) => {
      c.a = lerp(c.a, somme ? (poids[i] / somme) * force : 0, k);
      if (Math.abs(c.a - c.ecrit) > 0.004) { c.d.style.opacity = c.a.toFixed(3); c.ecrit = c.a; }
      if (poids[i] > max) { max = poids[i]; meilleur = c; }
    });
    if (aurores) aurores.style.opacity = (1 - 0.65 * forceEpoque).toFixed(3);
    const nom = force > 0.5 && meilleur ? meilleur.ep.nom || '' : '';
    if (nom !== nomEpoque) {
      nomEpoque = nom;
      nomEpoqueEl.classList.add('change');
      clearTimeout(minuterieNom);
      minuterieNom = setTimeout(() => {
        nomEpoqueEl.textContent = nomEpoque;
        nomEpoqueEl.classList.toggle('change', !nomEpoque);
      }, 380);
    }
  }

  /* ---------- Démarrage ---------- */
  calculerCouloirs();
  nCouloirsAnim = nCouloirs;
  for (const p of periodes) p.lane = p.laneCible;
  mesurer();
  voirTout(true);
  const lancer = () => { if (introDebut == null) introDebut = performance.now() + 250; };
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(lancer); setTimeout(lancer, 900); } else lancer();
  requestAnimationFrame(image);
})();
