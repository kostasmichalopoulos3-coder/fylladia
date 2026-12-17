"""Διαβάζει αληθινές τιμές από τα e-shop (Σκλαβενίτης, My Market, ΑΒ, Lidl, Χαλκιαδάκης, Market In) και γράφει το prices.json.

ΔΟΚΙΜΑΣΤΙΚΟ: τρέχει μόνο τοπικά, μέχρι να ελεγχθούν οι όροι χρήσης κάθε site.
Σέβεται το robots.txt (δεν ζητά απαγορευμένες σελίδες), κάνει ένα αίτημα ανά δευτερόλεπτο
και δηλώνει ποιος είναι με το User-Agent.

Χρήση:  python tools/fetch_prices.py            (γράφει prices.json στον φάκελο της εφαρμογής)
        python tools/fetch_prices.py --refresh  (ξανακατεβάζει και τις λίστες προϊόντων)
        python tools/fetch_prices.py --only ab  (μόνο ο ΑΒ· οι άλλες αλυσίδες μένουν όπως είναι)
"""
import gzip, html, json, os, re, sys, time, urllib.request, urllib.robotparser
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, '.cache')
sys.path.insert(0, HERE)
from match_rules import RULES  # noqa: E402

UA = 'FylladiaBot/0.1 (+https://fylladia.com)'
DELAY = 1.0          # δευτερόλεπτα ανάμεσα στα αιτήματα
MAX_CANDIDATES = 8   # πόσες σελίδες προϊόντων ελέγχουμε ανά προϊόν και αλυσίδα

CHAINS = {
    # Ο Σκλαβενίτης δείχνει «OutOfStock» σε όλα όταν δεν έχει επιλεγεί κατάστημα: αγνοούμε τη διαθεσιμότητα
    'skl': dict(site='https://www.sklavenitis.gr', ignore_stock=True,
                sitemaps=[f'https://www.sklavenitis.gr/sitemaps/Products/{i}/' for i in range(1, 5)]),
    'mym': dict(site='https://www.mymarket.gr',
                sitemaps=['https://www.mymarket.gr/sitemap/products.xml']),
    # Ο ΑΒ φορτώνει την τιμή με JavaScript από το δικό του API (το robots.txt δεν το απαγορεύει)
    'ab': dict(site='https://www.ab.gr', api='ab',
               sitemaps=['https://www.ab.gr/sitemapgr/delhaizesitemap-0.xml.gz']),
    # Lidl: χωρίς e-shop τροφίμων· οι σελίδες είναι κυρίως οι προσφορές του φυλλαδίου (γράφουν πάντα «OutOfStock»)
    'lidl': dict(site='https://www.lidl.gr', ignore_stock=True,
                 sitemaps=['https://www.lidl.gr/p/export/GR/el/product_sitemap.xml.gz']),
    # Χαλκιαδάκης: χωρίς JSON-LD· η σελίδα έχει ένα αντικείμενο productData με όνομα και τιμή
    'chal': dict(site='https://xalkiadakis.gr', parser='chal', ignore_stock=True,
                 sitemaps=['https://xalkiadakis.gr/sitemap.xml']),
    # Market In: χωρίς λίστα προϊόντων· διαβάζουμε τις σελίδες κατηγοριών (όνομα + τιμή σε κάθε κάρτα)
    'mkin': dict(site='https://www.market-in.gr', listing=True, ignore_stock=True,
                 sitemaps=['https://www.market-in.gr/sitemap']),
}

AB_API = ('https://www.ab.gr/api/v1/?operationName=ProductDetails'
          '&variables=%7B%22productCode%22%3A%22{code}%22%2C%22lang%22%3A%22gr%22%7D'
          '&extensions=%7B%22persistedQuery%22%3A%7B%22version%22%3A1%2C%22sha256Hash%22%3A'
          '%224d1d1dc02eac63b65a714e226146d4c74f3a7b0a0ebd857c431407006d8022ee%22%7D%7D')

# Μέγεθος (γρ. ή ml) κάθε γενικού προϊόντος, όπως στο data.js
BASE = {
    'p1': 1.65, 'p2': 4.20, 'p3': 5.10, 'p4': 3.40, 'p5': 3.60, 'p6': 2.10, 'p7': 1.90, 'p8': 1.30,
    'p9': 2.40, 'p10': 2.20, 'p11': 9.50, 'p12': 1.35, 'p13': 1.25, 'p14': 1.15, 'p15': 3.20,
    'p16': 6.90, 'p17': 2.30, 'p18': 2.10, 'p19': 8.90, 'p20': 6.20, 'p21': 1.80, 'p22': 2.30,
    'p23': 2.60, 'p24': 2.10, 'p25': 5.40, 'p26': 11.90, 'p27': 2.70, 'p28': 2.90, 'p29': 4.30,
    'p30': 12.50,
}
# Λέξεις στο ελληνικό όνομα που δείχνουν λάθος προϊόν (το slug δεν τα πιάνει πάντα)
NAME_EXC = {
    'p5': r'χαρτοπετσ|πετσέτ|διακοσμ|σοκολ',
    'p16': r'φουντούκ|βανίλ|καραμέλ|σοκολ|cookie|άρωμα|γεύση',
    'p17': r'νέκταρ|νεκταρ|αναψυκτ|συμπυκν',
    'p19': r'μπούτι|φτερούγ|ολόκληρο',
}
# Φρούτα, λαχανικά και κιμάς κρεοπωλείου: χωρίς βάρος στο όνομα = τιμή κιλού.
# (Το κοτόπουλο ΟΧΙ: πουλιέται σε συσκευασίες που δεν γράφουν πάντα βάρος.)
SOLD_BY_KG = {'p20', 'p21', 'p22', 'p23', 'p24'}

_last = [0.0]


def get(url, timeout=60, tries=3, headers=None):
    for i in range(tries):
        try:
            return _get(url, timeout, headers or {})
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(5 * (i + 1))  # π.χ. στιγμιαία διακοπή internet


def _get(url, timeout, headers):
    wait = DELAY - (time.time() - _last[0])
    if wait > 0:
        time.sleep(wait)
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'gzip', **headers})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read()
            if data[:2] == b'\x1f\x8b':  # συμπιεσμένη απάντηση ή αρχείο .gz
                data = gzip.decompress(data)
            return data.decode('utf-8', 'replace')
    finally:
        _last[0] = time.time()


def robots_for(site):
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(get(site + '/robots.txt').splitlines())
    return rp


def product_urls(chain, refresh):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, f'{chain}_urls.txt')
    fresh = os.path.exists(path) and time.time() - os.path.getmtime(path) < 7 * 86400
    if fresh and not refresh:
        return [l.strip() for l in open(path, encoding='utf-8') if l.strip()]
    if CHAINS[chain].get('listing'):
        return list(mkin_listing(refresh))
    urls = []
    for sm in CHAINS[chain]['sitemaps']:
        urls += re.findall(r'<loc>\s*(?:<!\[CDATA\[)?([^<\s\]]+)', get(sm, timeout=180))
    if chain == 'ab':
        urls = [u for u in urls if '/p/' in u]  # μόνο σελίδες προϊόντων, όχι κατηγορίες
    if chain == 'chal':  # η /el/product/... κάνει ανακατεύθυνση στη /product/...
        urls = sorted({u.replace('/el/product/', '/product/') for u in urls if '/el/product/' in u})
    open(path, 'w', encoding='utf-8').write('\n'.join(urls))
    return urls


def mkin_listing(refresh):
    """Market In: {url προϊόντος: (όνομα, τιμή)} από τις σελίδες κατηγοριών (ξαναδιαβάζονται μία φορά τη μέρα)."""
    path = os.path.join(CACHE, 'mkin_listing.json')
    if os.path.exists(path) and time.time() - os.path.getmtime(path) < 86400 and not refresh:
        return json.load(open(path, encoding='utf-8'))
    site = CHAINS['mkin']['site']
    rp = robots_for(site)
    cats = sorted(set(re.findall(r'href="(https://www\.market-in\.gr/el-gr/[a-z0-9-]+)"', get(site + '/sitemap'))))
    leaves = [c for c in cats if not any(o.startswith(c + '-') for o in cats)]  # μόνο οι πιο ειδικές
    print(f'mkin: {len(leaves)} κατηγορίες', flush=True)
    out = {}
    for c in leaves:
        if not rp.can_fetch(UA, c):
            continue
        try:
            h = get(c)
        except Exception as e:
            print(f'  ! {c}: {e}', flush=True)
            continue
        for m in re.finditer(r'<a href="([^"]+)" class="product-ttl">([^<]*)</a>(.{0,1500}?)class="new-price[^"]*">\s*([\d.,]+)', h, re.S):
            url, name, price = m.group(1), html.unescape(m.group(2)).strip(), m.group(4)
            out[url] = (name, float(price.replace('.', '').replace(',', '.')))
    json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
    return out


def parse_chal(page):
    m = re.search(r'var productData = \{(.*?)\};', page, re.S)
    if not m:
        return None
    price = re.search(r'"price":\s*([\d.]+)', m.group(1))
    name = re.search(r'"item_name":\s*"((?:[^"\\]|\\.)*)"', m.group(1))
    if not price:
        return None
    return dict(name=html.unescape(name.group(1)) if name else '', price=float(price.group(1)), in_stock=True)


def slug(u):
    parts = [p for p in u.split('?')[0].rstrip('/').split('/') if p]
    if len(parts) > 2 and parts[-2] == 'p':  # ΑΒ: .../Onoma-Proiontos/p/7126056
        return parts[-3].lower()
    if len(parts) > 2 and re.fullmatch(r'p\d+', parts[-1]):  # Lidl: .../p/onoma-proiontos/p11150766
        return parts[-2].lower()
    return parts[-1].lower()


def fetch_ab(u):
    """Όνομα, τιμή και διαθεσιμότητα από το API του ΑΒ (ό,τι ζητά και η ίδια η σελίδα)."""
    code = u.rstrip('/').split('/')[-1]
    d = json.loads(get(AB_API.format(code=code), headers={
        'x-apollo-operation-name': 'ProductDetails', 'Content-Type': 'application/json'}))
    p = (d.get('data') or {}).get('productDetails')
    if not p or not p.get('price'):
        return None
    return dict(name=p.get('name', ''), price=float(p['price']['value']),
                in_stock=bool((p.get('stock') or {}).get('inStock')) and p.get('purchasable', True) is not False)


def matches(rule, u):
    s = slug(u)
    return all(re.search(p, s) for p in rule['inc']) and not re.search(rule['exc'], s)


def parse_product(page):
    """Όνομα, τιμή και διαθεσιμότητα από το JSON-LD (schema.org Product) της σελίδας."""
    for block in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', page, re.S):
        try:
            data = json.loads(block.strip())
        except ValueError:
            continue
        items = data if isinstance(data, list) else data.get('@graph', [data])
        for it in items:
            if not isinstance(it, dict) or 'Product' not in str(it.get('@type')):
                continue
            offers = it.get('offers') or {}
            if isinstance(offers, list):
                offers = offers[0] if offers else {}
            price = offers.get('price') or offers.get('lowPrice')
            try:
                price = float(str(price).replace(',', '.'))
            except (TypeError, ValueError):
                continue
            avail = str(offers.get('availability', ''))
            name = it.get('name', '')
            if not SIZE_RE.search(name):  # Lidl: το μέγεθος γράφεται μόνο στο κείμενο («σε συσκευασία 1 kg»)
                m = re.search(r'συσκευασία\s+(?:των\s+)?(\d[\d.,]*\s?(?:kg|gr|g|ml|lt|l)\b)', html.unescape(page), re.I)
                if m:
                    name += f' ({m.group(1)})'
            return dict(name=name, price=price,
                        in_stock=('OutOfStock' not in avail and 'Discontinued' not in avail))
    return None


UNIT = {'gr': 1, 'g': 1, 'γρ': 1, 'kg': 1000, 'κιλ': 1000, 'ml': 1, 'lt': 1000, 'l': 1000, 'λιτ': 1000}
SIZE_RE = re.compile(r'(?:(\d+)\s*[xχΧ×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|gr|g|ml|lt|l|γρ|κιλ|λιτ)\b', re.I)


def size_of(name, url):
    """Μέγεθος συσκευασίας σε γρ./ml από το όνομα (π.χ. «1lt», «2x500gr»)."""
    if re.search(r'τιμή κιλού|τιμη κιλου|timi-kilou|/kg\b|ανά κιλό', name + ' ' + url, re.I):
        return 1000
    m = SIZE_RE.search(name)
    if not m:
        return None
    n = int(m.group(1) or 1)
    return n * float(m.group(2).replace(',', '.')) * UNIT[m.group(3).lower()]


def main():
    refresh = '--refresh' in sys.argv
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else list(CHAINS)
    path = os.path.join(ROOT, 'prices.json')
    out = {'updated': datetime.now(timezone.utc).isoformat(timespec='minutes'),
           'note': 'Δοκιμαστικά δεδομένα από τα e-shop. Τιμές ανηγμένες στο μέγεθος του γενικού προϊόντος.',
           'sources': {}, 'prices': {}}
    if '--only' in sys.argv and os.path.exists(path):  # κρατά τις άλλες αλυσίδες όπως είναι
        old = json.load(open(path, encoding='utf-8'))
        out['sources'], out['prices'] = old.get('sources', {}), old.get('prices', {})
    for chain in only:
        cfg = CHAINS[chain]
        out['sources'][chain] = cfg['site']
        rp = robots_for(cfg['site'])
        urls = product_urls(chain, refresh)
        listing = mkin_listing(False) if cfg.get('listing') else None
        print(f'{chain}: {len(urls)} προϊόντα στη λίστα', flush=True)
        out['prices'][chain] = {}
        for pid, rule in RULES.items():
            cands = [u for u in urls if matches(rule, u) and rp.can_fetch(UA, u)]
            target = rule.get('size')
            # Πρώτα όσα γράφουν στο όνομα το ίδιο μέγεθος με το γενικό προϊόν
            if target:
                tag = re.compile(rf'(?:^|-){int(target) if target < 1000 else int(target // 1000)}(?:gr|g|ml|kg|lt|l)?(?:-|$)')
                cands.sort(key=lambda u: 0 if tag.search(slug(u)) else 1)
            best = None
            for u in cands[:MAX_CANDIDATES]:
                try:
                    if listing is not None:
                        p = dict(name=listing[u][0], price=listing[u][1], in_stock=True)
                    elif cfg.get('api') == 'ab':
                        p = fetch_ab(u)
                    elif cfg.get('parser') == 'chal':
                        p = parse_chal(get(u))
                    else:
                        p = parse_product(get(u))
                except Exception as e:  # μία σελίδα που αποτυγχάνει δεν σταματά το σύνολο
                    print(f'  ! {u}: {e}', flush=True)
                    continue
                # 0,01 € = τιμή-σημάδι για προϊόν που δεν πουλιέται online
                if not p or p['price'] < 0.10 or (not p['in_stock'] and not cfg.get('ignore_stock')):
                    continue
                if pid in NAME_EXC and re.search(NAME_EXC[pid], p['name'], re.I):
                    continue
                price = p['price']
                if target:
                    size = size_of(p['name'], u) or (1000 if pid in SOLD_BY_KG else None)
                    if not size or not (0.5 <= size / target <= 2):
                        continue
                    price = price * target / size
                # Έλεγχος λογικής: πολύ μακριά από τη συνηθισμένη τιμή = λάθος αντιστοίχιση
                if not (0.3 <= price / BASE[pid] <= 3):
                    continue
                if best is None or price < best['price']:
                    best = dict(price=round(price, 2), pack_price=p['price'], name=p['name'], url=u)
            if best:
                out['prices'][chain][pid] = best
            print(f'  {pid}: {len(cands)} υποψήφια -> '
                  f'{best["price"] if best else "—"} {best["name"] if best else ""}', flush=True)
    json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('Γράφτηκε', path)


if __name__ == '__main__':
    main()
