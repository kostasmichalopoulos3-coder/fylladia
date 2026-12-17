"""Διαβάζει ΟΛΟ τον κατάλογο μιας αλυσίδας από τις σελίδες κατηγοριών και γράφει το catalog.json.

ΔΟΚΙΜΑΣΤΙΚΟ: τρέχει μόνο τοπικά. Το catalog.json δεν ανεβαίνει online (είναι στο .gitignore),
γιατί οι όροι χρήσης των αλυσίδων απαγορεύουν την αναδημοσίευση χωρίς γραπτή άδεια.
Σέβεται το robots.txt, κάνει ένα αίτημα ανά δευτερόλεπτο και δηλώνει ποιος είναι (User-Agent).

Χρήση:  python tools/fetch_catalog.py               (όλες οι αλυσίδες που υποστηρίζονται)
        python tools/fetch_catalog.py --only skl    (μόνο ο Σκλαβενίτης· οι άλλες μένουν όπως είναι)
        python tools/fetch_catalog.py --limit 5     (μόνο 5 κατηγορίες, για δοκιμή)
"""
import html, json, os, re, sys, time
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from fetch_prices import get, robots_for, product_urls, UA  # noqa: E402

OUT = os.path.join(ROOT, 'catalog.json')


def num(s):
    return float(s.replace('.', '').replace(',', '.')) if s else None


# ---------- Σκλαβενίτης ----------
# Κάθε σελίδα κατηγορίας δείχνει 30 προϊόντα· οι επόμενες είναι ?pg=2, ?pg=3 ...

def skl_categories(refresh):
    """Οι κατηγορίες βγαίνουν από τις διευθύνσεις των προϊόντων στο sitemap (ο «γονικός» φάκελος)."""
    cats = {}
    for u in product_urls('skl', refresh):
        if '/katigories/' not in u or re.search(r'/-\d+/$', u):
            continue
        c = re.sub(r'[^/]+/$', '', u)
        cats[c] = cats.get(c, 0) + 1
    return sorted(cats, key=lambda c: -cats[c])


def skl_parse(page, site):
    out = []
    for blk in page.split('class="product__inner"')[1:]:
        m = re.search(r'<a href="([^"]+)" class="product__title">\s*([^<]+?)\s*</a>', blk)
        if not m:
            continue
        url, name = site + m.group(1), html.unescape(m.group(2))
        pm = re.search(r'class="priceProduct">.*?data-price="([\d.,]+)"', blk, re.S)
        if not pm:
            continue
        um = re.search(r'class="priceAnagogis">.*?([\d.,]+)\s*(?:€|&#x20AC;)\s*<span class="suffix">/([^<]+)<', blk, re.S)
        ev = html.unescape(blk)
        brand = re.search(r'"item_brand":"([^"]*)"', ev)
        cat = re.search(r'"item_category2":"([^"]*)"', ev) or re.search(r'"item_category":"([^"]*)"', ev)
        off = re.search(r'offerPrice', blk[:pm.end()]) is not None
        disabled = re.search(r'"Disabled":true', ev) is not None
        out.append(dict(
            id=re.search(r'-(\d+)/$', url).group(1) if re.search(r'-(\d+)/$', url) else url,
            n=name, b=brand.group(1) if brand else '', p=num(pm.group(1)),
            up=num(um.group(1)) if um else None, uu=html.unescape(um.group(2)).strip() if um else '',
            cat=cat.group(1) if cat else '', off=off, ok=not disabled, url=url))
    return out


def fetch_skl(refresh, limit):
    site = 'https://www.sklavenitis.gr'
    rp = robots_for(site)
    cats = skl_categories(refresh)[:limit or None]
    seen, items = set(), []
    for i, c in enumerate(cats, 1):
        for pg in range(1, 100):
            u = c if pg == 1 else f'{c}?pg={pg}'
            if not rp.can_fetch(UA, u):
                break
            try:
                got = skl_parse(get(u), site)
            except Exception as e:
                print(f'  ! {u}: {e}')
                break
            new = [x for x in got if x['id'] not in seen]
            for x in new:
                seen.add(x['id'])
            items += new
            if len(got) < 30 or not new:
                break
        print(f'skl {i}/{len(cats)}  {len(items)} προϊόντα', flush=True)
    return items


FETCHERS = {'skl': fetch_skl}


def main():
    args = sys.argv[1:]
    only = args[args.index('--only') + 1].split(',') if '--only' in args else list(FETCHERS)
    limit = int(args[args.index('--limit') + 1]) if '--limit' in args else 0
    refresh = '--refresh' in args
    data = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {'chains': {}}
    for ch in only:
        t = time.time()
        items = FETCHERS[ch](refresh, limit)
        data['chains'][ch] = dict(updated=datetime.now(timezone.utc).isoformat(timespec='seconds'), items=items)
        print(f'{ch}: {len(items)} προϊόντα σε {int(time.time() - t)} δευτ.')
    data['updated'] = datetime.now(timezone.utc).isoformat(timespec='seconds')
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('Γράφτηκε', OUT)


if __name__ == '__main__':
    main()
