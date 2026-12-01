/* ==========================================================================
   Globe des voyages : dessine un globe terrestre, colorie les pays visités
   et trace l'itinéraire du voyage survolé ou ouvert.
   Rien à modifier ici : les pays se renseignent dans evenements.js
   (champ « pays », ou automatiquement à partir du champ « lieu »).
   ========================================================================== */
(() => {
  'use strict';

  // Noms français → noms du fond de carte
  const PAYS_FR = {
    'Afghanistan': 'Afghanistan', 'Albanie': 'Albania', 'Algérie': 'Algeria', 'Angola': 'Angola',
    'Antarctique': 'Antarctica', 'Argentine': 'Argentina', 'Arménie': 'Armenia', 'Australie': 'Australia',
    'Autriche': 'Austria', 'Azerbaïdjan': 'Azerbaijan', 'Bahamas': 'Bahamas', 'Bangladesh': 'Bangladesh',
    'Biélorussie': 'Belarus', 'Belgique': 'Belgium', 'Belize': 'Belize', 'Bénin': 'Benin', 'Bhoutan': 'Bhutan',
    'Bolivie': 'Bolivia', 'Bosnie-Herzégovine': 'Bosnia and Herz.', 'Bosnie': 'Bosnia and Herz.',
    'Botswana': 'Botswana', 'Brésil': 'Brazil', 'Brunei': 'Brunei', 'Bulgarie': 'Bulgaria',
    'Burkina Faso': 'Burkina Faso', 'Burundi': 'Burundi', 'Cambodge': 'Cambodia', 'Cameroun': 'Cameroon',
    'Canada': 'Canada', 'Centrafrique': 'Central African Rep.', 'République centrafricaine': 'Central African Rep.',
    'Tchad': 'Chad', 'Chili': 'Chile', 'Chine': 'China', 'Colombie': 'Colombia', 'Congo': 'Congo',
    'Costa Rica': 'Costa Rica', 'Croatie': 'Croatia', 'Cuba': 'Cuba', 'Chypre': 'Cyprus',
    'Tchéquie': 'Czechia', 'République tchèque': 'Czechia', "Côte d'Ivoire": "Côte d'Ivoire",
    'République démocratique du Congo': 'Dem. Rep. Congo', 'RDC': 'Dem. Rep. Congo', 'Danemark': 'Denmark',
    'Djibouti': 'Djibouti', 'République dominicaine': 'Dominican Rep.', 'Équateur': 'Ecuador',
    'Égypte': 'Egypt', 'Salvador': 'El Salvador', 'Guinée équatoriale': 'Eq. Guinea', 'Érythrée': 'Eritrea',
    'Estonie': 'Estonia', 'Éthiopie': 'Ethiopia', 'Malouines': 'Falkland Is.', 'Fidji': 'Fiji',
    'Finlande': 'Finland', 'France': 'France', 'Gabon': 'Gabon', 'Gambie': 'Gambia', 'Géorgie': 'Georgia',
    'Allemagne': 'Germany', 'Ghana': 'Ghana', 'Grèce': 'Greece', 'Groenland': 'Greenland',
    'Guatemala': 'Guatemala', 'Guinée': 'Guinea', 'Guinée-Bissau': 'Guinea-Bissau', 'Guyana': 'Guyana',
    'Haïti': 'Haiti', 'Honduras': 'Honduras', 'Hongrie': 'Hungary', 'Islande': 'Iceland', 'Inde': 'India',
    'Indonésie': 'Indonesia', 'Bali': 'Indonesia', 'Iran': 'Iran', 'Irak': 'Iraq', 'Irlande': 'Ireland',
    'Israël': 'Israel', 'Italie': 'Italy', 'Jamaïque': 'Jamaica', 'Japon': 'Japan', 'Jordanie': 'Jordan',
    'Kazakhstan': 'Kazakhstan', 'Kenya': 'Kenya', 'Kosovo': 'Kosovo', 'Koweït': 'Kuwait',
    'Kirghizistan': 'Kyrgyzstan', 'Laos': 'Laos', 'Lettonie': 'Latvia', 'Liban': 'Lebanon',
    'Lesotho': 'Lesotho', 'Liberia': 'Liberia', 'Libye': 'Libya', 'Lituanie': 'Lithuania',
    'Luxembourg': 'Luxembourg', 'Macédoine du Nord': 'Macedonia', 'Macédoine': 'Macedonia',
    'Madagascar': 'Madagascar', 'Malawi': 'Malawi', 'Malaisie': 'Malaysia', 'Mali': 'Mali',
    'Mauritanie': 'Mauritania', 'Mexique': 'Mexico', 'Moldavie': 'Moldova', 'Mongolie': 'Mongolia',
    'Monténégro': 'Montenegro', 'Maroc': 'Morocco', 'Mozambique': 'Mozambique', 'Birmanie': 'Myanmar',
    'Myanmar': 'Myanmar', 'Namibie': 'Namibia', 'Népal': 'Nepal', 'Pays-Bas': 'Netherlands',
    'Hollande': 'Netherlands', 'Nouvelle-Calédonie': 'New Caledonia', 'Nouvelle-Zélande': 'New Zealand',
    'Nicaragua': 'Nicaragua', 'Niger': 'Niger', 'Nigeria': 'Nigeria', 'Corée du Nord': 'North Korea',
    'Norvège': 'Norway', 'Oman': 'Oman', 'Pakistan': 'Pakistan', 'Palestine': 'Palestine',
    'Panama': 'Panama', 'Papouasie-Nouvelle-Guinée': 'Papua New Guinea', 'Paraguay': 'Paraguay',
    'Pérou': 'Peru', 'Philippines': 'Philippines', 'Pologne': 'Poland', 'Portugal': 'Portugal',
    'Porto Rico': 'Puerto Rico', 'Qatar': 'Qatar', 'Roumanie': 'Romania', 'Russie': 'Russia',
    'Rwanda': 'Rwanda', 'Soudan du Sud': 'S. Sudan', 'Arabie saoudite': 'Saudi Arabia',
    'Sénégal': 'Senegal', 'Serbie': 'Serbia', 'Sierra Leone': 'Sierra Leone', 'Slovaquie': 'Slovakia',
    'Slovénie': 'Slovenia', 'Îles Salomon': 'Solomon Is.', 'Somalie': 'Somalia', 'Somaliland': 'Somaliland',
    'Afrique du Sud': 'South Africa', 'Corée du Sud': 'South Korea', 'Corée': 'South Korea',
    'Espagne': 'Spain', 'Sri Lanka': 'Sri Lanka', 'Soudan': 'Sudan', 'Suriname': 'Suriname',
    'Suède': 'Sweden', 'Suisse': 'Switzerland', 'Syrie': 'Syria', 'Taïwan': 'Taiwan',
    'Tadjikistan': 'Tajikistan', 'Tanzanie': 'Tanzania', 'Thaïlande': 'Thailand',
    'Timor oriental': 'Timor-Leste', 'Togo': 'Togo', 'Trinité-et-Tobago': 'Trinidad and Tobago',
    'Tunisie': 'Tunisia', 'Turquie': 'Turkey', 'Turkménistan': 'Turkmenistan', 'Ouganda': 'Uganda',
    'Ukraine': 'Ukraine', 'Émirats arabes unis': 'United Arab Emirates', 'Dubaï': 'United Arab Emirates',
    'Royaume-Uni': 'United Kingdom', 'Angleterre': 'United Kingdom', 'Écosse': 'United Kingdom',
    'États-Unis': 'United States of America', 'USA': 'United States of America',
    'Uruguay': 'Uruguay', 'Ouzbékistan': 'Uzbekistan', 'Vanuatu': 'Vanuatu', 'Venezuela': 'Venezuela',
    'Viêt Nam': 'Vietnam', 'Vietnam': 'Vietnam', 'Sahara occidental': 'W. Sahara', 'Yémen': 'Yemen',
    'Zambie': 'Zambia', 'Zimbabwe': 'Zimbabwe', 'Eswatini': 'eSwatini',
  };
  const FR_DE = {}; // nom de la carte → nom français affiché
  for (const [fr, en] of Object.entries(PAYS_FR)) if (!FR_DE[en]) FR_DE[en] = fr;

  const norm = (s) => ` ${String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim()} `;

  let pret = false, monde = null, parNom = new Map(), cles = [];
  function charger() {
    if (pret) return !!monde;
    pret = true;
    if (!window.d3 || !window.d3.geoOrthographic || !window.topojson || !window.MONDE) return false;
    monde = window.topojson.feature(window.MONDE, window.MONDE.objects.countries);
    const parAnglais = new Map(monde.features.map((f) => [f.properties.name, f]));
    const ajouter = (nom, f) => { const k = norm(nom); if (!parNom.has(k)) { parNom.set(k, f); cles.push(k); } };
    for (const [fr, en] of Object.entries(PAYS_FR)) if (parAnglais.has(en)) ajouter(fr, parAnglais.get(en));
    for (const f of monde.features) ajouter(f.properties.name, f);
    cles.sort((a, b) => b.length - a.length); // les noms longs d'abord (« Guinée équatoriale » avant « Guinée »)
    return true;
  }

  const nomFr = (f) => FR_DE[f.properties.name] || f.properties.name;

  // Point central d'un pays : celui de son plus grand morceau (évite que la Guyane décale la France)
  const centres = new Map();
  function centre(f) {
    if (centres.has(f)) return centres.get(f);
    const g = f.geometry;
    let poly = g;
    if (g.type === 'MultiPolygon') {
      let max = -1;
      for (const coords of g.coordinates) {
        const p = { type: 'Polygon', coordinates: coords };
        const a = window.d3.geoArea(p);
        if (a > max) { max = a; poly = p; }
      }
    }
    const c = window.d3.geoCentroid(poly);
    centres.set(f, c);
    return c;
  }

  // Trouve les pays d'un moment : champ « pays », sinon recherche dans « lieu »
  function paysDe(pays, lieu) {
    if (!charger()) return [];
    const res = [];
    const liste = [].concat(pays || []);
    if (liste.length) {
      for (const nom of liste) {
        const f = parNom.get(norm(nom));
        if (f && !res.includes(f)) res.push(f);
        else if (!f) console.warn(`Pays inconnu sur la carte : « ${nom} »`);
      }
      return res;
    }
    if (!lieu) return res;
    let texte = norm(lieu);
    const trouves = [];
    for (const k of cles) {
      const i = texte.indexOf(k);
      if (i >= 0) {
        trouves.push([i, parNom.get(k)]);
        texte = texte.slice(0, i) + ' '.repeat(k.length) + texte.slice(i + k.length); // évite les doublons
      }
    }
    trouves.sort((a, b) => a[0] - b[0]);
    for (const [, f] of trouves) if (!res.includes(f)) res.push(f);
    return res;
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angle = (a) => ((a + 540) % 360) - 180;

  class Globe {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{ couleur?: string, maison?: object, zoom?: boolean, onChoisir?: Function }} opts
     */
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = opts;
      this.voyages = [];
      this.focus = null;
      this.rot = [-10, -20];
      this.echelle = 1;
      this.progres = 0;
      this.debutFocus = 0;
      this.glisse = null;
      this.pause = 0;
      this.actif = true;
      this.path = null;
      this.mesurer();
      this.ecouter();
      this.boucle = this.boucle.bind(this);
      this.dernier = performance.now();
      requestAnimationFrame(this.boucle);
    }

    setVoyages(v) { this.voyages = v; }

    choisir(voyage) {
      if (voyage === this.focus) return;
      this.focus = voyage;
      this.progres = 0;
      this.debutFocus = performance.now();
    }

    mesurer() {
      const r = this.canvas.getBoundingClientRect();
      this.w = Math.max(10, r.width);
      this.h = Math.max(10, r.height);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
    }

    ecouter() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        this.glisse = { x: e.clientX, y: e.clientY, bouge: 0 };
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', (e) => {
        if (this.glisse) {
          const dx = e.clientX - this.glisse.x, dy = e.clientY - this.glisse.y;
          this.glisse.bouge += Math.abs(dx) + Math.abs(dy);
          this.glisse.x = e.clientX; this.glisse.y = e.clientY;
          const k = 0.35 / this.echelle;
          this.rot[0] += dx * k;
          this.rot[1] = clamp(this.rot[1] - dy * k, -80, 80);
          this.pause = performance.now() + 2500;
        } else {
          c.style.cursor = this.voyageSous(e) ? 'pointer' : 'grab';
        }
      });
      const fin = (e) => {
        if (this.glisse && this.glisse.bouge < 6 && this.opts.onChoisir) {
          const v = this.voyageSous(e);
          if (v) this.opts.onChoisir(v.evt);
        }
        this.glisse = null;
      };
      c.addEventListener('pointerup', fin);
      c.addEventListener('pointercancel', () => { this.glisse = null; });
    }

    voyageSous(e) {
      if (!this.projection) return null;
      const r = this.canvas.getBoundingClientRect();
      const p = this.projection.invert([e.clientX - r.left, e.clientY - r.top]);
      if (!p || isNaN(p[0])) return null;
      const centreVue = [-this.rot[0], -this.rot[1]];
      if (window.d3.geoDistance(p, centreVue) > Math.PI / 2) return null;
      for (const v of this.voyages) if (v.pays.some((f) => window.d3.geoContains(f, p))) return v;
      return null;
    }

    detruire() { this.actif = false; }

    boucle(t) {
      if (!this.actif) return;
      const dt = Math.min(50, t - this.dernier);
      this.dernier = t;
      if (this.canvas.isConnected && this.canvas.offsetParent !== null) {
        this.animer(t, dt);
        this.dessiner(t);
      }
      requestAnimationFrame(this.boucle);
    }

    cibles() {
      const f = this.focus;
      if (!f) return null;
      const pts = f.pays.map(centre);
      const c = window.d3.geoCentroid({ type: 'MultiPoint', coordinates: pts });
      let ecart = 0;
      for (const a of pts) for (const b of pts) ecart = Math.max(ecart, window.d3.geoDistance(a, b));
      return { c, pts, ecart: (ecart * 180) / Math.PI };
    }

    animer(t, dt) {
      const k = 1 - Math.pow(1 - 0.07, dt / 16.67);
      const cib = this.cibles();
      if (t > this.pause) {
        if (cib) {
          const lon = -cib.c[0], lat = clamp(-cib.c[1] * 0.85, -70, 70);
          this.rot[0] += angle(lon - this.rot[0]) * k;
          this.rot[1] += (lat - this.rot[1]) * k;
        } else {
          this.rot[0] += 0.006 * dt; // rotation lente quand rien n'est choisi
          this.rot[1] += (-20 - this.rot[1]) * k * 0.3;
        }
      }
      const zoomCible = cib && this.opts.zoom ? clamp(2.1 - cib.ecart / 35, 1, 2) : 1;
      this.echelle += (zoomCible - this.echelle) * k;
      if (cib) this.progres = clamp((t - this.debutFocus - 350) / 1600, 0, 1);
    }

    dessiner(t) {
      const d3 = window.d3;
      const { ctx, w, h, dpr } = this;
      const r = Math.min(w, h) / 2 * 0.86 * this.echelle;
      const proj = d3.geoOrthographic().scale(r).translate([w / 2, h / 2]).rotate([this.rot[0], this.rot[1]]).clipAngle(90);
      this.projection = proj;
      const path = d3.geoPath(proj, ctx);
      const coul = this.opts.couleur || '#4fdcc0';
      const rgba = (hex, a) => {
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Halo d'atmosphère
      const halo = ctx.createRadialGradient(w / 2, h / 2, r * 0.9, w / 2, h / 2, r * 1.18);
      halo.addColorStop(0, 'rgba(120,150,255,0.28)');
      halo.addColorStop(1, 'rgba(120,150,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, r * 1.18, 0, Math.PI * 2); ctx.fill();

      // Océan
      const ocean = ctx.createRadialGradient(w / 2 - r * 0.35, h / 2 - r * 0.4, r * 0.1, w / 2, h / 2, r);
      ocean.addColorStop(0, '#26306a');
      ocean.addColorStop(1, '#0c1030');
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = ocean; ctx.fill();

      // Quadrillage
      ctx.beginPath(); path(d3.geoGraticule10());
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 0.6; ctx.stroke();

      // Terres
      ctx.beginPath(); path(monde);
      ctx.fillStyle = 'rgba(205,212,255,0.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 0.5; ctx.stroke();

      // Pays visités
      const visites = new Set();
      for (const v of this.voyages) for (const f of v.pays) visites.add(f);
      ctx.beginPath();
      for (const f of visites) path(f);
      ctx.fillStyle = rgba(coul, 0.32); ctx.fill();

      // Voyage choisi
      const cib = this.cibles();
      const etapesN = (c) => c.pts.length + (this.opts.maison ? 1 : 0);
      if (cib) {
        const pouls = 0.5 + 0.5 * Math.sin(t / 450);
        ctx.save();
        ctx.beginPath();
        for (const f of this.focus.pays) path(f);
        ctx.shadowColor = coul; ctx.shadowBlur = 14 + 8 * pouls;
        ctx.fillStyle = rgba(coul, 0.9); ctx.fill();
        ctx.restore();

        // Itinéraire : maison → pays 1 → pays 2 …
        const etapes = (this.opts.maison ? [centre(this.opts.maison)] : []).concat(cib.pts);
        if (etapes.length > 1 && this.progres > 0) {
          const ligne = [];
          const n = etapes.length - 1;
          const total = this.progres * n;
          for (let i = 0; i < n; i++) {
            const interp = d3.geoInterpolate(etapes[i], etapes[i + 1]);
            const fin = clamp(total - i, 0, 1);
            if (fin <= 0) break;
            for (let s = 0; s <= 48 * fin; s++) ligne.push(interp(s / 48));
            ligne.push(interp(fin));
          }
          ctx.beginPath(); path({ type: 'LineString', coordinates: ligne });
          ctx.save();
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -t / 40;
          ctx.strokeStyle = 'rgba(255,240,210,0.9)'; ctx.lineWidth = 1.6;
          ctx.shadowColor = 'rgba(255,211,138,0.9)'; ctx.shadowBlur = 8;
          ctx.stroke();
          ctx.restore();
        }

        // Points et noms des pays
        const vue = [-this.rot[0], -this.rot[1]];
        ctx.font = `600 ${this.opts.zoom ? 12 : 10.5}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        cib.pts.forEach((p, i) => {
          if (d3.geoDistance(p, vue) > Math.PI / 2 - 0.05) return;
          const [x, y] = proj(p);
          // Chaque pays apparaît quand l'itinéraire l'atteint
          const nSeg = Math.max(1, etapesN(cib) - 1);
          const atteint = this.opts.maison ? i + 1 : i;
          const apparu = clamp(this.progres * nSeg - atteint + 1, 0, 1);
          if (apparu <= 0) return;
          ctx.globalAlpha = apparu;
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = rgba(coul, 0.8); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x, y, 6 + pouls * 3, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          ctx.shadowColor = 'rgba(5,6,20,0.9)'; ctx.shadowBlur = 6;
          ctx.fillText(nomFr(this.focus.pays[i]), x, y - 9);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1;
        });
      }

      // Maison
      if (this.opts.maison) {
        const m = centre(this.opts.maison);
        if (d3.geoDistance(m, [-this.rot[0], -this.rot[1]]) < Math.PI / 2 - 0.05) {
          const [x, y] = proj(m);
          ctx.fillStyle = '#ffd38a';
          ctx.shadowColor = '#ffd38a'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      // Contour et reflet
      ctx.beginPath(); path({ type: 'Sphere' });
      ctx.strokeStyle = 'rgba(200,210,255,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      const reflet = ctx.createRadialGradient(w / 2 - r * 0.45, h / 2 - r * 0.5, 0, w / 2 - r * 0.45, h / 2 - r * 0.5, r * 0.9);
      reflet.addColorStop(0, 'rgba(255,255,255,0.10)');
      reflet.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = reflet;
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    }
  }

  window.CarteVoyages = { disponible: charger, paysDe, nomFr, Globe };
})();
