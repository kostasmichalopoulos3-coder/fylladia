"""Φτιάχνει το stores.json από τα δεδομένα του OpenStreetMap.

Χρήση:
  1. Κατέβασε τα σούπερ μάρκετ της Ελλάδας από το Overpass API σε ένα αρχείο gr.json
     (ερώτημα: area["ISO3166-1"="GR"][admin_level=2]->.gr;nwr["shop"="supermarket"](area.gr);out center tags;)
  2. python tools/build_stores.py gr.json stores.json

Δεδομένα © OpenStreetMap contributors, άδεια ODbL.
"""
import json
import re
import sys
import unicodedata


def norm(s):
    s = unicodedata.normalize('NFD', s or '')
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return s.lower()


# Αλυσίδα -> λέξεις που εμφανίζονται στο brand / name / operator
CHAIN_PATTERNS = [
    ('skl', r'σκλαβενιτης|sklavenitis'),
    ('ab', r'βασιλοπουλος|vasilopoulos|^ab\b|^αβ\b|ab shop|ab food'),
    ('mas', r'μασουτης|masoutis'),
    ('lidl', r'lidl'),
    ('gal', r'γαλαξιας|galaxias'),
    ('kri', r'κρητικος|kritikos'),
    ('mym', r'my ?market'),
    ('mkin', r'market ?in\b'),
    ('baz', r'bazaar'),
    ('chal', r'χαλκιαδακης|chalkiadakis'),
]


def chain_of(tags):
    text = ' / '.join(norm(tags.get(k)) for k in ('brand', 'brand:el', 'brand:en', 'name', 'name:el', 'operator'))
    for cid, pat in CHAIN_PATTERNS:
        for part in text.split(' / '):
            if re.search(pat, part.strip()):
                return cid
    return None


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    stores = []
    for e in data['elements']:
        tags = e.get('tags', {})
        cid = chain_of(tags)
        if not cid:
            continue
        lat = e.get('lat') or e.get('center', {}).get('lat')
        lng = e.get('lon') or e.get('center', {}).get('lon')
        if lat is None or lng is None:
            continue
        street = ' '.join(x for x in (tags.get('addr:street'), tags.get('addr:housenumber')) if x)
        city = tags.get('addr:city') or tags.get('addr:place') or ''
        address = ', '.join(x for x in (street, city) if x)
        stores.append([f"{e['type'][0]}{e['id']}", cid, round(lat, 5), round(lng, 5), address])
    stores.sort(key=lambda s: (s[1], s[2]))
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(s, ensure_ascii=False) for s in stores) + '\n]\n')
    counts = {}
    for s in stores:
        counts[s[1]] = counts.get(s[1], 0) + 1
    print(len(stores), 'καταστήματα', counts)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
