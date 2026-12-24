"""
Montaggio v0.24: versione breve del film.
Per ogni scena: secondi minimi, modo, titolo grande, riga sotto il titolo (specie o nota), testo ed eventuali correzioni.
  modo "c" = i movimenti si comprimono nella nuova durata (cosmo, pianeti)
  modo "w" = si mostra solo una finestra del movimento originale alla velocità originale (animali, camminate)
Le scene non elencate sono tagliate: il loro stato finale viene comunque ereditato da quelle successive.
La durata effettiva è arrotondata a mezze battute della musica del capitolo (score.py).
"""
WORDS_PER_S, READ_PAD = 2.9, 2.2

def S(sec, mode="c", title=None, sci=None, text=None, **kw):
    return dict(sec=sec, mode=mode, title=title, sci=sci, text=text, **kw)

M = {
 # ------------------------------------------------------------------ 1
 "titolo": S(6),
 "singolarita": S(7, title="L'inizio", text="Ogni atomo, ogni stella, ogni goccia d'oceano: tutto era racchiuso qui, in un calore inimmaginabile."),
 "inflazione": S(8, title="Il Big Bang", text="Non è un'esplosione nello spazio: è lo spazio stesso che nasce e si espande."),
 "plasma": S(3),
 "adroni": S(8, title="Materia e antimateria", text="Si annientano in lampi di luce. Sopravvive circa una particella su un miliardo: da lì veniamo noi."),
 "nucleosintesi": S(8, title="I primi nuclei", text="In pochi minuti nascono idrogeno ed elio: quasi tutta la materia visibile dell'universo."),
 "nebbia": S(3),
 "ricombinazione": S(8, title="Sia la luce", text="La nebbia si dissolve. È la luce più antica che possiamo ancora vedere."),
 "cmb": S(8, title="L'eco del Big Bang", text="Quella luce ci raggiunge ancora. Le sue minuscole macchie sono i semi delle galassie."),
 "eta_oscure": S(8, title="Le età oscure", text="Poi, il buio. In silenzio la gravità tesse una ragnatela che attraversa il cosmo."),
 "scintilla": S(7, title="Una scintilla", text="In un nodo della ragnatela il gas collassa, si scalda. E qualcosa si accende."),
 # ------------------------------------------------------------------ 2
 "titolo2": S(5),
 "prima_stella": S(7, title="La prima stella", text="Forse cento volte più massiccia del Sole. Vivrà appena pochi milioni di anni."),
 "bolla": S(6, title="Una bolla di luce", text="La sua radiazione strappa gli elettroni al gas tutto intorno."),
 "supernova": S(8, title="Polvere di stelle", text="La stella esplode e sparge carbonio, ossigeno, ferro: gli atomi di cui siamo fatti."),
 "reionizzazione": S(7, title="Il cosmo si accende", text="Le bolle di luce crescono, si toccano, si fondono."),
 "prime_galassie": S(8, title="Le prime galassie", text="Le stelle si raccolgono in piccole galassie, che si attraggono e si fondono."),
 "via_lattea": S(8, title="La Via Lattea", text="La nostra galassia: tra cento e quattrocento miliardi di stelle.", fade_out=True),
 "nube": S(7, title="La nube madre", text="In un angolo di periferia, una nube fredda comincia a stringersi."),
 "sole": S(8, title="Nasce il Sole", text="Al centro si accende la fusione. Il resto della nube si appiattisce in un disco."),
 "disco": S(8, title="Il disco dei mondi", text="Granelli, sassi, montagne: urto dopo urto, la polvere diventa pianeti."),
 "sistema": S(7, title="Il terzo pianeta", text="Non ha oceani, non ha cielo. Non ancora."),
 # ------------------------------------------------------------------ 3
 "titolo3": S(5, dim=0.62),
 "magma": S(7, title="La giovane Terra", text="Una sfera di roccia fusa, colpita senza sosta dai resti dei pianeti."),
 "theia": S(7, title="Theia", sci="un pianeta grande circa come Marte", text="La sua rotta incrocia la nostra."),
 "impatto_theia": S(8, title="Lo scontro", text="Theia scompare. Un'immensa nube di roccia incandescente vola nello spazio."),
 "anello": S(7, title="Un anello di fuoco", text="I detriti girano attorno alla Terra, si urtano, si raccolgono."),
 "luna": S(7, title="La Luna", text="Appena nata, forse dieci volte più vicina di oggi. Un giorno dura poche ore."),
 "superficie": S(7, title="La crosta", text="La superficie si raffredda. Nel cielo, la Luna appare enorme."),
 "pioggia": S(7, title="La prima pioggia", text="Cade per un tempo lunghissimo, e lentamente riempie i bacini."),
 "oceani": S(8, title="Il pianeta blu", text="Dove c'era lava ora c'è acqua. Qualcosa sta per cominciare.", fade_out=True),
 # ------------------------------------------------------------------ 4
 "titolo4": S(5),
 "abisso": S(8, title="Nel buio degli abissi", text="Sorgenti calde, minerali, energia: forse la vita è cominciata qui."),
 "chimica": S(8, title="Molecole che si copiano", text="Tra infinite combinazioni, una riesce a fare una copia di sé.", date="oltre 4 miliardi di anni fa?"),
 "prima_cellula": S(8, title="La prima cellula", text="Una membrana, un dentro e un fuori. Poi la cellula si divide in due."),
 "tappeti": S(7, title="Stromatoliti", sci="colonie di microbi", text="Strato su strato, costruiscono i più antichi monumenti della vita."),
 "fotosintesi": S(7, title="Il respiro verde", text="Alcuni microbi imparano a usare la luce. Come scarto, liberano ossigeno."),
 "ossidazione": S(7, title="Il cielo cambia colore", text="L'ossigeno invade l'aria: veleno per molti, energia per altri."),
 "eucarioti": S(8, title="Un'alleanza", sci="la cellula complessa", text="Una cellula ne ospita un'altra, che diventa la sua centrale di energia."),
 "palla_di_neve": S(7, title="La Terra di ghiaccio", text="I ghiacci arrivano quasi all'equatore. Poi i vulcani riscaldano l'aria."),
 "ediacara": S(8, title="I primi giganti", sci="biota di Ediacara", text="Organismi grandi, fatti di molte cellule. Senza occhi, né bocca, né scheletro.", fade_out=True),
 # ------------------------------------------------------------------ 5
 "titolo5": S(5),
 "cambriano": S(8, title="Trilobiti", sci="l'esplosione cambriana", text="In poco tempo il mare si popola di corazze, zampe, occhi.", fade_out=True),
 "predatori": S(8, "w", "Anomalocaris", "il primo grande predatore", "Occhi sporgenti e due appendici uncinate. Comincia la corsa agli armamenti.", at=0.42),
 "pesci": S(8, title="Dunkleosteus", sci="l'età dei pesci", text="Una testa corazzata, e lame d'osso al posto dei denti."),
 "tiktaalik": S(9, title="Fuori dall'acqua", sci="un coccodrillo di oggi, per dare l'idea", text="Tiktaalik si sollevava sulle pinne. Dentro c'erano già un gomito e un polso: i nostri."),
 "foreste": S(7, title="Le foreste del carbone", text="Alberi alti trenta metri. Sprofondando nel fango diventeranno carbone."),
 "meganeura": S(8, "w", "Meganeura", "una libellula larga settanta centimetri", "Il più grande insetto volante, insieme ai suoi parenti stretti.", at=0.5),
 "permiano": S(8, "w", "Dimetrodon", "non è un dinosauro", "È più vicino a noi che ai rettili: appartiene al ramo dei mammiferi.", at=0.25),
 "grande_morte": S(9, title="La Grande Moria", text="In Siberia la crosta si apre. È la peggiore estinzione nella storia della Terra."),
 # ------------------------------------------------------------------ 6
 "titolo6": S(5),
 "primi_dinosauri": S(8, "w", "I primi dinosauri", "Coelophysis", "Piccoli, leggeri, veloci. Niente fa pensare che domineranno il pianeta.", at=0.48),
 "mammiferi": S(8, "w", "I primi mammiferi", "lunghi dieci centimetri", "Escono di notte. Resteranno piccoli per centoquaranta milioni di anni.", at=0.35),
 "giurassico": S(8, "w", "Stegosaurus", "fino a nove metri", "Placche sul dorso, spuntoni sulla coda e un cervello minuscolo.", at=0.3),
 "mari": S(8, "w", "Ittiosauri", "rettili tornati al mare", "Hanno la forma dei delfini, ma respirano aria e partoriscono in acqua."),
 "pliosauro": S(8, "w", "Pliosaurus", "il predatore dei mari", "Un cranio lungo quanto un uomo è alto."),
 "cielo": S(8, "w", "Pteranodon", "oltre sei metri di apertura alare", "Non è un dinosauro: è un loro cugino, padrone del cielo.", at=0.1),
 "piume": S(8, "w", "Archaeopteryx", "un dinosauro con le piume", "Denti, artigli, e ali vere. Gli uccelli sono dinosauri."),
 "fiori": S(7, title="I primi fiori", text="Il mondo era verde e marrone. Ora si colora."),
 "giganti": S(9, "w", "Argentinosaurus", "forse trentacinque metri", "Tra i più grandi animali che abbiano mai camminato sulla Terra.", at=0.4),
 "cretaceo": S(8, "w", "Triceratops", "tre corna, otto metri", "Un mondo che sembra destinato a durare per sempre.", at=0.4),
 "fine6": S(7, title="Una nuova stella", text="Ogni notte è un po' più luminosa."),
 # ------------------------------------------------------------------ 7
 "titolo7": S(5),
 "ultimo_giorno": S(9, "w", "Tyrannosaurus rex", "dodici metri", "È un mattino come tanti. Gli restano poche ore.", at=0.35),
 "arrivo": S(7, title="L'asteroide", sci="largo circa dieci chilometri", text="Viaggia a venti chilometri al secondo."),
 "impatto": S(8, title="Chicxulub", text="Si apre un cratere largo quasi duecento chilometri."),
 "prime_ore": S(8, "w", "Il cielo brucia", None, "Miliardi di frammenti ricadono e arroventano l'aria.", at=0.2),
 "tsunami": S(8, title="Il mare si alza", text="Onde alte centinaia di metri corrono verso le coste."),
 "buio": S(8, title="L'inverno", text="La polvere oscura il Sole. Scompaiono tre specie su quattro."),
 "traccia": S(8, title="Una riga nella roccia", text="Sotto ci sono i dinosauri. Sopra, comincia il nostro mondo."),
 # ------------------------------------------------------------------ 8
 "titolo8": S(5),
 "rinascita": S(8, "w", "La rinascita", None, "Tornano le felci. I piccoli mammiferi hanno il mondo tutto per loro.", at=0.25),
 "balene": S(9, "w", "Basilosaurus", "una delle prime balene", "I suoi antenati camminavano: ha ancora due minuscole zampe posteriori."),
 "giganti_nuovi": S(8, "w", "Paraceratherium", "un parente dei rinoceronti", "Uno dei più grandi mammiferi terrestri di sempre."),
 "ghiacci": S(9, "w", "Mammut lanoso", "le ere glaciali", "Branchi immensi attraversano una steppa fredda. Qualcuno li sta guardando.", at=0.3),
 # ------------------------------------------------------------------ 9
 "titolo9": S(4),
 "antenato": S(7, "w", "L'antenato comune", "il suo vero aspetto non è noto", "Da lui partono due strade: gli scimpanzé, e noi.", at=0.3),
 "laetoli": S(6, title="Impronte di Laetoli", sci="replica", text="Camminavano già in piedi, come noi."),
 "lucy": S(7, title="Lucy", sci="Australopithecus afarensis · ricostruzione", text="Alta poco più di un metro, camminava eretta."),
 "pietra": S(6, title="L'amigdala", sci="strumento di pietra", text="Una forma pensata prima, e poi realizzata.", date="da ~1,76 milioni di anni fa"),
 "erectus_cammina": S(7, "w", "Homo erectus", None, "Gambe lunghe, passo come il nostro.", at=0.3),
 "erectus_volto": S(6, title="Il ragazzo del Turkana", sci="Homo erectus · ricostruzione", text="Morì giovane, vicino a un lago."),
 "fuoco": S(7, "w", "Il fuoco", None, "Cuoce, scalda, protegge. E allunga il giorno."),
 "fiume": S(22, title="“Torniamo subito”", text="Detto circa 780.000 anni fa. Le donne li aspettano ancora."),
 "fuori_africa": S(10, title="Fuori dall'Africa", text="A piedi, una generazione dopo l'altra, fino in capo al mondo."),
 "neander": S(5, title="Neanderthal", sci="Homo neanderthalensis · ricostruzione", text="Lo abbiamo incontrato.", new="altri_umani", plate="neander", date="fino a ~40.000 anni fa, Europa e Asia"),
 "flores": S(5, title="L'uomo di Flores", sci="Homo floresiensis · ricostruzione", text="Alto circa un metro.", new="altri_umani", plate="flores", date="~100.000–60.000 anni fa, Indonesia"),
 "sapiens": S(6, title="Homo sapiens", sci="Jebel Irhoud · ricostruzione", text="Siamo noi, trecentomila anni fa.", certainty="modello"),
 "arte": S(8, title="Io c'ero", text="Non serve a mangiare, né a difendersi. Serve a dire: io c'ero."),
 "luci": S(7, title="Un pianeta acceso", text="Dal falò alle città che si vedono dallo spazio."),
 "due_impronte": S(8, title="Due passi", text="Uno nella cenere di un vulcano. Uno nella polvere della Luna."),
 "noi": S(15, title="Noi", text="Il ferro nel nostro sangue è nato in una stella. Dopo quasi quattordici miliardi di anni, l'universo si chiede da dove viene.", delay=2.5),
}

def _k(v0, v1=None): return [[0.0, v0, "linear"]] + ([[1.0, v1, "linear"]] if v1 is not None else [])
def _shot(c, l, fov): return {**{a: _k(v) for a, v in zip(("cam_x", "cam_y", "cam_z"), c)}, **{a: _k(v) for a, v in zip(("look_x", "look_y", "look_z"), l)}, "fov": _k(fov)}
_FADES = {"fade": [[0.0, 1, "linear"], [0.08, 0, "inOutSine"], [0.93, 0, "linear"], [1.0, 1, "inSine"]]}
# inquadrature riviste: valgono solo per la scena indicata, le successive riprendono i valori di prima
RECUT = {
    "oceani": {"e_steam": [[0.0, 0.5, "linear"], [0.6, 0.14, "outSine"]], "e_ocean": [[0.0, 0.3, "linear"], [0.45, 1.0, "inOutSine"]], "e_magma": [[0.0, 0.3, "linear"], [0.35, 0.0, "inOutSine"]]},
    "predatori": {**_shot([2.0, 1.8, 6.0], [0.0, 1.6, -2.0], 45), "q_anom": _k(1), **_FADES},
    "tiktaalik": {"cam_x": _k(3.5, 3.7), "cam_y": _k(0.95, 0.9), "cam_z": _k(-12.2, -9.8), "look_x": _k(-0.3, -0.45), "look_y": _k(-0.45, -0.3),
                  "look_z": _k(-16.0, -14.0), "fov": _k(36, 34), "drift": _k(0.2)},
    "pesci": {"cam_x": _k(0.6, -0.4), "cam_y": _k(4.3, 4.3), "cam_z": _k(12.2, 11.2), "look_x": _k(-1.2, 1.0), "look_y": _k(3.7, 3.9),
              "look_z": _k(-3.0, -1.5), "fov": _k(48, 46), "drift": _k(0.25)},
    "primi_dinosauri": {"fov": _k(19, 17)},
    "cielo": {**_shot([146, 4.7, -12.5], [163, 8, 2], 40)},
}
# istante "di scena" da cui partono gli animali che si muovono in base al tempo: scelto perché siano bene in campo
SCENE_T0 = {"predatori": 98.9, "pesci": 300.0, "tiktaalik": 400.0, "cielo": 113.0}

FIXED = ("fade", "title")                                    # tracce in secondi reali, mai "a finestra"
def _stretch(frames, k):
    """dissolvenze: mantengono quasi la durata in secondi anche se la scena è più corta (k = vecchia/nuova durata)"""
    k = min(k, 1.7)
    return [[round(min(0.42, p * k) if p < 0.5 else max(0.58, 1 - (1 - p) * k), 4), v, e] for p, v, e in frames]

# ---- ordine cronologico e date a schermo (v0.39)
# id: (inizio in anni fa, etichetta). (None, "") = nessuna data a schermo.
G, Mi = 1e9, 1e6
NO = (None, "")
DATES = {
    "singolarita": (13.787*G, "13,8 miliardi di anni fa"), "inflazione": NO, "adroni": NO, "nucleosintesi": NO, "ricombinazione": NO, "cmb": NO,
    "eta_oscure": (13.786*G, "da 13,8 a 13,7 miliardi di anni fa"), "scintilla": (13.69*G, "13,7 miliardi di anni fa"),
    "prima_stella": (13.69*G, "da 13,7 a 13,6 miliardi di anni fa"), "bolla": (13.69*G, "da 13,7 a 13,6 miliardi di anni fa"), "supernova": NO,
    "reionizzazione": (13.6*G, "da 13,6 a 12,8 miliardi di anni fa"), "prime_galassie": (13.5*G, "13,5 miliardi di anni fa"),
    "via_lattea": (13*G, "da 13 miliardi di anni fa a oggi"), "nube": (4.5673*G, "4,567 miliardi di anni fa"),
    "sole": (4.5673*G, "4,567 miliardi di anni fa"), "disco": NO, "sistema": (4.54*G, "4,54 miliardi di anni fa"),
    "magma": (4.5*G, "4,5 miliardi di anni fa"), "theia": (4.5*G, "4,5 miliardi di anni fa"), "impatto_theia": (4.5*G, "4,5 miliardi di anni fa"),
    "anello": NO, "luna": (4.5*G, "4,5 miliardi di anni fa"), "superficie": (4.404*G, "4,4 miliardi di anni fa"),
    "pioggia": (4.4*G, "da 4,4 a 4,3 miliardi di anni fa"), "oceani": (4.3*G, "4,3 miliardi di anni fa"),
    "abisso": NO, "chimica": NO, "prima_cellula": (4.2*G, "4,2 miliardi di anni fa"), "tappeti": (3.48*G, "3,48 miliardi di anni fa"),
    "fotosintesi": (2.4*G, "2,4 miliardi di anni fa"), "ossidazione": (2.4*G, "2,4 miliardi di anni fa"), "eucarioti": (1.8*G, "1,8 miliardi di anni fa"),
    "palla_di_neve": (720*Mi, "da 720 a 635 milioni di anni fa"), "ediacara": (575*Mi, "575 milioni di anni fa"),
    "cambriano": (538.8*Mi, "538,8 milioni di anni fa · Cambriano"), "predatori": (508*Mi, "508 milioni di anni fa"),
    "pesci": (419*Mi, "da 419 a 359 milioni di anni fa · Devoniano"), "tiktaalik": (375*Mi, "375 milioni di anni fa"),
    "foreste": (359*Mi, "da 359 a 299 milioni di anni fa · Carbonifero"), "meganeura": (300*Mi, "300 milioni di anni fa"),
    "permiano": (299*Mi, "da 299 a 252 milioni di anni fa · Permiano"), "grande_morte": (251.9*Mi, "251,9 milioni di anni fa"),
    "primi_dinosauri": (230*Mi, "230 milioni di anni fa · Triassico"), "mammiferi": (205*Mi, "205 milioni di anni fa"),
    "giurassico": (150*Mi, "150 milioni di anni fa · Giurassico"), "mari": NO, "pliosauro": (150*Mi, "150 milioni di anni fa"),
    "piume": (150*Mi, "150 milioni di anni fa"), "fiori": (125*Mi, "125 milioni di anni fa"), "giganti": (95*Mi, "95 milioni di anni fa · Patagonia"),
    "cielo": (86*Mi, "da 86 a 84,5 milioni di anni fa"), "cretaceo": (68*Mi, "68 milioni di anni fa · Cretaceo"), "fine6": (66*Mi, "66 milioni di anni fa"),
    "ultimo_giorno": (66*Mi, "66 milioni di anni fa · Nord America"), "arrivo": NO, "impatto": NO, "prime_ore": NO, "tsunami": NO, "buio": NO, "traccia": NO,
    "rinascita": (66*Mi, "da 66 a 65 milioni di anni fa"), "balene": (50*Mi, "da 50 a 40 milioni di anni fa"),
    "giganti_nuovi": (34*Mi, "da 34 a 23 milioni di anni fa · Asia"), "ghiacci": (2.6*Mi, "da 2,6 milioni a 12.000 anni fa"),
    "antenato": (7*Mi, "da 7 a 6 milioni di anni fa · Africa"), "laetoli": (3.66*Mi, "3,66 milioni di anni fa · Tanzania"),
    "lucy": (3.2*Mi, "3,2 milioni di anni fa · Etiopia"), "erectus_cammina": (1.9*Mi, "da 1,9 milioni a 110.000 anni fa"),
    "fuori_africa": (1.8*Mi, "1,8 milioni di anni fa"), "pietra": (1.76*Mi, "1,76 milioni di anni fa"),
    "erectus_volto": (1.5*Mi, "1,5 milioni di anni fa · Kenya"), "fuoco": (1*Mi, "1 milione di anni fa"), "fiume": NO,
    "neander": (400e3, "da 400.000 a 40.000 anni fa"), "sapiens": (300e3, "300.000 anni fa · Marocco"),
    "flores": (100e3, "da 100.000 a 60.000 anni fa · Indonesia"), "arte": (67800, "67.800 anni fa"),
    "luci": (11500, "da 11.500 anni fa a oggi"), "due_impronte": (3.66*Mi, "3,66 milioni di anni fa → 20 luglio 1969"), "noi": (0, "oggi"),
}
# il tempo "dopo" tolto dall'angolo resta nel pannello di approfondimento
WHEN = ["inflazione", "adroni", "nucleosintesi", "ricombinazione", "supernova", "anello", "arrivo", "prime_ore", "tsunami", "buio"]
# soli ritorni indietro ammessi: il cap. 9 riparte dalle origini umane; «Due passi» richiama Laetoli
BACK = {"antenato", "due_impronte"}

def check_dates(chapters):
    last, name = float("inf"), "-"
    for c in chapters:
        for b in c.get("beats", []):
            v = DATES.get(b["id"], NO)[0]
            if v is None: continue
            if v > last and b["id"] not in BACK: raise SystemExit(f"Data fuori ordine: {b['id']} dopo {name}")
            last, name = v, b["id"]

# ORDER: scene chiuse da dissolvenze, si spostano dopo la compilazione e restano identiche.
ORDER = {
    "c6": ["titolo6", "primi_dinosauri", "mammiferi", "giurassico", "mari", "pliosauro", "piume", "fiori", "giganti", "cielo",
           "cretaceo", "fine6"],
    "c9": ["titolo9", "antenato", "laetoli", "lucy", "erectus_cammina", "fuori_africa", "pietra", "erectus_volto", "fuoco", "fiume",
           "neander", "sapiens", "flores", "arte", "luci", "due_impronte", "noi"],
}

def reorder(beats, ch_id):
    ids = ORDER.get(ch_id)
    if not ids: return beats
    by = {b["id"]: b for b in beats}
    assert sorted(ids) == sorted(by), f"ORDER {ch_id} non coincide con le scene"
    out, t = [], 0.0
    for i in ids:
        out.append({**by[i], "start": round(t, 3)}); t += by[i]["dur"]
    return out

def apply(beats, half_bar, extra):
    """restituisce l'elenco completo dei beat: quelli tagliati hanno 'skip': True e servono solo a tramandare lo stato"""
    out, src = [], {b["id"]: b for b in beats}
    order = []
    for b in beats:
        news = [k for k, m in M.items() if m.get("new") == b["id"]]
        order += news or [b["id"]]
    for bid in order:
        m = M.get(bid)
        b = dict(src[(m or {}).get("new", bid)])
        if m is None:
            out.append({**b, "skip": True}); continue
        words = len((m["text"] or "").split()) + len((m["sci"] or "").split()) * 0.6
        want = max(m["sec"], words / WORDS_PER_S + READ_PAD if m["text"] else 0)
        n = max(2 if m["text"] else 1, round(want / half_bar))
        if n * half_bar < want - 0.45: n += 1
        dur = round(n * half_bar, 4)
        k = b["dur"] / dur
        keys = {key: [list(f) for f in fr] for key, fr in b["keys"].items()}
        if m.get("plate"): keys.update(extra["plate"](m["plate"]))
        if "fade" in keys: keys["fade"] = _stretch(keys["fade"], k)
        if m.get("fade_out"):
            keys["fade"] = [f for f in keys.get("fade", []) if f[0] < 0.5] + [[0.9, 0, "linear"], [1.0, 1, "inSine"]]
        if m.get("dim"):
            keys["fade"] = [[0.0, 1, "linear"], [0.25, m["dim"], "inOutSine"], [0.8, m["dim"], "linear"], [1.0, 0, "inOutSine"]]
        b.update(id=bid, dur=dur, keys=keys)
        recut = {**RECUT.get(bid, {}), **extra["keys"].get(bid, {})}
        b["local"] = {k: src[m.get("new", bid)]["keys"].get(k, [[0, None]])[-1][1] for k in recut}  # valore da lasciare alle scene dopo
        b["keys"].update(recut)
        if bid in SCENE_T0: b["scene_t0"] = SCENE_T0[bid]
        if m["mode"] == "w" and k > 1:
            w = 1 / k; a = min(m.get("at", (1 - w) / 2), 1 - w); b["win"] = [round(a, 4), round(a + w, 4)]
        for f in ("date", "certainty"):
            if f in m: b[f] = m[f]
        b["caption"] = {"title": m["title"], "sci": m["sci"], "text": m["text"]} if m["title"] else None
        if not b["caption"] and not b.get("title_card") and bid != "titolo": b["date"], b["certainty"] = "", None
        if bid in WHEN and b.get("date"): b["deep"] = f"Quando: {src[bid]['date']}. {b.get('deep') or ''}".strip()
        if bid in DATES: b["date"] = DATES[bid][1]
        b["caption_delay"] = m.get("delay", 0.35)
        out.append(b)
    return out
