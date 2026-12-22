"""ORIGINS — registro delle fotografie (capitolo 9). File in docs/assets/photos/<id>.webp.
Ritagliate, ridimensionate e corrette nel colore dal motore. Le versioni adattate di foto CC BY-SA restano sotto la stessa licenza."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "docs" / "assets" / "photos"
SA4 = ("CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/")
SA3 = ("CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/")
BY4 = ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")
PD = ("pubblico dominio", "https://creativecommons.org/publicdomain/mark/1.0/")
W = "https://commons.wikimedia.org/wiki/File:"
NM = "Neanderthal Museum, Mettmann"

PHOTOS = {
    "lucy": ("Australopithecus afarensis (Lucy), ricostruzione", NM, W + "Australopithecus_afarensis_(%E2%80%9ELucy)_Rekonstruktion.jpg", SA4),
    "laetoli": ("Impronte di Laetoli, replica", "Momotarou2012", W + "Laetoli_footprints_replica.jpg", SA3),
    "amigdala": ("Bifacciale di Boucher de Perthes, Museo di Tolosa", "Didier Descouens", W + "Biface_de_Boucher_de_Perthes_Mus%C3%A9um_de_Toulouse.jpg", SA4),
    "erectus": ("Homo erectus (Turkana Boy), ricostruzione", NM, W + "Homo-erectus_Turkana-Boy_(Ausschnitt)_Fundort_Nariokotome,_Kenia,_Rekonstruktion_im_Neanderthal_Museum.jpg", SA4),
    "neander": ("Neanderthal (Gibilterra), ricostruzione", NM, W + "Homo_sapiens_neanderthalensis_(Fundort_Gibraltar).jpg", SA4),
    "cacciatore": ("Cacciatore Neanderthal, ricostruzione", NM, W + "Homo_sapiens_neanderthalensis-J%C3%A4ger.jpg", SA4),
    "flores": ("Homo floresiensis, ricostruzione facciale", "Cicero Moraes et al.", W + "Homo_floresiensis_v_2-0.jpg", BY4),
    "sapiens": ("Homo sapiens (Jebel Irhoud), ricostruzione", NM, W + "Homo_sapiens_sapiens_(Fundort_Jebel_Irhoud_Marokko).jpg", SA4),
    "mani": ("Cueva de las Manos, Argentina", "Mariano", W + "SantaCruz-CuevaManos-P2210651b.jpg", PD),
    "chauvet": ("Pannello dei cavalli, Chauvet (replica)", "Claude Valette", W + "12_PanneauDesChevaux(PartieDroite)Cervid%C3%A9LionChevauxEtCoupleDeLions.jpg", SA4),
    "orma": ("Impronta sulla Luna, Apollo 11", "NASA / Buzz Aldrin", W + "Apollo_11_bootprint_-_GPN-2001-000014.jpg", PD),
    "earthrise": ("Earthrise, Apollo 8", "NASA / Bill Anders", W + "NASA-Apollo8-Dec24-Earthrise-b.jpg", PD),
    "terra_giorno": ("Blue Marble, Land shallow topo", "Reto Stöckli / NASA GSFC", W + "Land_shallow_topo_2048.jpg", PD),
    "terra_notte": ("Luci notturne 2023", "NASA Scientific Visualization Studio", "https://svs.gsfc.nasa.gov/5475", PD),
}

def runtime():
    ids = [k for k in PHOTOS if (ASSETS / f"{k}.webp").exists()]
    return ids, [{"id": k, "title": PHOTOS[k][0], "author": PHOTOS[k][1], "url": PHOTOS[k][2], "license": PHOTOS[k][3][0], "license_url": PHOTOS[k][3][1]} for k in ids]
