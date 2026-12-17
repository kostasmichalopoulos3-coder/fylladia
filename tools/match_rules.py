"""Κανόνες αντιστοίχισης: ποια προϊόντα κάθε αλυσίδας μετράνε ως «το ίδιο» με τα γενικά προϊόντα της εφαρμογής.

Για κάθε προϊόν:
  inc  = κανόνες που ΟΛΟΙ πρέπει να ταιριάζουν στο όνομα της σελίδας (slug, με λατινικούς χαρακτήρες)
  exc  = κανόνας που, αν ταιριάζει, αποκλείει το προϊόν
  size = μέγεθος του γενικού προϊόντος σε γρ. ή ml. Αν δοθεί, η τιμή ανάγεται σε αυτό το μέγεθος
         (π.χ. κοτόπουλο 650 γρ. -> τιμή για 1 κιλό). Αν λείπει, η τιμή μένει ανά συσκευασία.
Από όσα ταιριάζουν, η εφαρμογή κρατά το φθηνότερο ανά αλυσίδα.
"""

# Βοηθητικά: οι αλυσίδες μεταγράφουν διαφορετικά (χ -> ch / kh / h / x / c, υ -> y / u, γ -> g / gh)
CH = r'(?:ch|kh|h|x|c)'
Y = r'(?:y|u|i)'
W = lambda w: rf'(?:^|-){w}(?:-|$)'  # ολόκληρη λέξη μέσα στο slug

RULES = {
    'p1':  dict(inc=[r'gala', r'fresk', r'plir', r'1-?lt'], exc=r'katsik|provei|viologik|bio|lakt|kakao|sokol|soya|avena|amygd|2lt|1-5lt|0-5lt|500ml', size=1000),
    'p2':  dict(inc=[r'gia(?:ou|oy)rt', r'stra(?:gg|ghgh)ist'], exc=r'0-?%|light|elafr|lakt|katsik|provei|frout|meli|paidik|junior|x150|x170|x200|3x|4x|2x', size=1000),
    'p3':  dict(inc=[W('feta'), r'(?:almi|pop|400)'], exc=r'light|elafr|kikh|kich|kiki|tyrop|turop|salat|ligotero|psomak|krak|pita|keik|trigon|bougats|zumi|zymi|crack|snak|muz|kriti|kritsin|pasteli|frygan', size=400),
    'p4':  dict(inc=[rf'vo(?:u|y)t{Y}ro', r'(?:ageladi|ageladas|agelados|ageladino|(?:^|-)250-?gr?(?:-|$))'], exc=r'fytik|futik|margar|light|soft|sapoun|aleim|ghee|fystik|fustik|fistik|kakao|body|lotion|karite|pop|korn|koulour|krouas|lipos|mageir|aigoprov|katsik|provei|merides|10x|viologik|bio', size=250),
    'p5':  dict(inc=[r'(?:^|-)(?:avga|auga|ayga|augha|avgha)(?:-|$)', r'10'], exc=r'pascha|vammen|hromat|chromat|sokol|ortyk|eleyther|eleuther|viologik|bio|mpiskot|zymar|makaron|chylop|hulop|xylop|kritharak|trachan|tsoureki|krem|gem|lazan|pitt|pites'),
    'p6':  dict(inc=[r'psomi', r'tost'], exc=r'olik|sikal|bio|viologik|glout|brioche|tostiera|gemist', size=700),
    'p7':  dict(inc=[rf'fr{Y}gan', r'olik'], exc=r'glout|tri[mf]', size=250),
    'p8':  dict(inc=[r'(?:makaronia|spageti|spaghetti)', r'(?:no-?10|n-?10|nr-?10)'], exc=r'olik|glout|bio|viologik', size=500),
    'p9':  dict(inc=[rf'r{Y}zi', r'karolina'], exc=r'bio|viologik', size=1000),
    'p10': dict(inc=[r'fakes', r'psil'], exc=r'bio|viologik|etoim|soup', size=500),
    'p11': dict(inc=[r'elaiolado', r'e(?:x|ks)airetik'], exc=r'bio|viologik|spray|sprei|5lt|4lt|3lt|2lt', size=1000),
    'p12': dict(inc=[rf'za{CH}ari', r'(?:leuk|lefk|leyk)'], exc=r'akatergast|kastan|axn|achn|stevia|pagot|0-zach|xoris|choris|stiks|sticks|oinos|sokol|rofim|kyvo|kuvo|kubo|vanil|5x|x5|fruct|froukt', size=1000),
    'p13': dict(inc=[r'ale[uvy]ri', r'(?:oles|ola)'], exc=r'olik|glout|bio|viologik|farina|kalampok|ruzi|ryzi|zea|sikal', size=1000),
    'p14': dict(inc=[r'(?:toma(?:to)?polt|ntomatopolt|domatopolt)'], exc=r'bio|viologik', size=500),
    'p15': dict(inc=[r'kafes', r'ellinik'], exc=r'kapsoul|kaps|bio|stigm|pods', size=194),
    'p16': dict(inc=[r'kafes', r'filtr'], exc=r'kapsoul|kaps|bio|frapp|stigm|pods|chartia|xartia|harti', size=500),
    'p17': dict(inc=[rf'{CH}{Y}mos', r'portokal', r'1-?lt'], exc=r'bio|viologik|4x|x250|330ml|karot|milo|mang|anan|rodi|lemon|kokteil|stafyl|stafil|frout|veriko|grape|vyssin|blood|kokkin', size=1000),
    'p18': dict(inc=[r'nero', r'6-?x-?1-?5'], exc=r'anthrak|sodas|soda|geus|lemon'),
    'p19': dict(inc=[r'kotopo[uy]l', r'(?:fileto|stith|stthos|stithos)'], exc=r'pane|panar|marin|souvl|krok|nugget|schnitz|snits|mpifte|kapnist|galopoul|bio|viologik|eleyther|eleuther|psit|psimen|geus|gefs|etoim|aleur|alevr|mpouti|mpoyti|boutak|frygan|kebap|gyr|giros|salat|sandwich', size=1000),
    'p20': dict(inc=[r'kima', r'(?:mos[ch]?ar|mosx|mosh|vod|voei)'], exc=r'bio|viologik|[ch]oir|xoir|anamikt|kotop|biftek|mpifte|keftedak|soutzouk|giouvarl|gemist|mousak|lazania|lasagna|pastitsio|saltsa|sauce', size=500),
    'p21': dict(inc=[r'(?:^|-)mpananes(?:-|$)'], exc=r'apoxir|chips|xir|keik|mpiskot', size=1000),
    'p22': dict(inc=[r'^(?:n?t|d)omates(?:-|$)'], exc=r'cherry|tser|liast|konserv|psilokom|saltsa|pass|xeres|kseres|apoxir|trimm|trimen', size=1000),
    'p23': dict(inc=[r'^patates(?:-|$)'], exc=r'frites|tigan|katepsyg|katapsug|fourn|chips|tsips|glykopat|glukopat|baby|wedges|noisette|krok|pure', size=2000),
    'p24': dict(inc=[r'^mila(?:-|$)'], exc=r'chym|xym|humo|apoxir|xir|world|gat|trofi', size=1000),
    'p25': dict(inc=[rf'(?:{CH}arti)', rf'(?:{Y}geias|ygias|ugias)', r'(?:^|-)10(?:-|ro|rol|tem|ari|$)'], exc=r'kouzin|mantil|ygr|ugr|12|20|24|32|40'),
    'p26': dict(inc=[rf'(?:aporr?{Y}pantik|pl{Y}ntirio)', rf'(?:ro[uy]{CH}|pl{Y}nt)', r'(?:^|-)40(?:-|mez|pl|$)'], exc=r'piat|tampl|kapsoul|pods|xeriou|cheriou|heriou'),
    'p27': dict(inc=[rf'(?:{Y}gh?ro|ugr)', r'piat'], exc=rf'pl{Y}nt|tampl|kapsoul|5lt|4lt|1-5lt|pods|gel', size=1000),
    'p28': dict(inc=[r'odontokrema|odontopast', r'75-?ml'], exc=r'paid|kids|junior|2x|x2|3x'),
    'p29': dict(inc=[r'sampouan|sampoyan|shampoo', r'400-?ml'], exc=r'paid|kids|baby|2x|x2|condition|eton|afrolout|dyo|duo'),
    'p30': dict(inc=[W('panes'), r'(?:^|-)(?:3[5-9]|4[0-9])(?:-?tem|-?temaxia|$|-)'], exc=r'akrateia|enilik|katharism|ygr|ugr|vrakak|pants|mantil'),
}
