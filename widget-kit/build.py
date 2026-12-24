from pathlib import Path
import json
import sys
import re

base = Path(__file__).resolve().parent
def read(name):
    return (base / name).read_text(encoding="utf-8")

def assemble(template, root_id, components=(), behavior=""):
    """Assemble trusted local markup. Pass data to client code separately."""
    if not re.fullmatch(r'[a-z][a-z0-9-]*', root_id):
        raise ValueError("Invalid root id")
    sections = dict(re.findall(r'<section data-id="([^"]+)"[^>]*>(.*?)</section>', read("specimens.html"), re.S))
    for key in components:
        token = "<!-- " + key + " -->"
        if template.count(token) != 1:
            raise ValueError("Expected one slot for " + key)
        template = template.replace(token, '<section data-id="'+key+'">'+sections[key]+'</section>')
    template = template.replace("/* kit.css */", read("kit.css")).replace("/* kit.js */", read("kit.js"))
    template = template.replace("/* behavior */", behavior)
    return template.replace('kit-review-92',root_id).replace('kr-',root_id+'-').replace('krBlink',root_id+'Blink')

def build(destination):
    destination.mkdir(exist_ok=True, parents=True)
    def write(name, fragment):
        if len(fragment.encode()) >= 1_000_000:
            raise ValueError("Oversized widget")
        (destination / name).write_text(fragment, encoding="utf-8")

    review = read("review.html").replace("<!-- specimens -->", read("specimens.html"))
    for asset in ("kit.css","review.css","kit.js","review.js"):
        review = review.replace("/* " + asset + " */", read(asset))
    ids = re.findall('data-id="([^"]+)"', review)
    assert len(ids) == len(set(ids)) == 13
    write("component-review.html",review)

    data = json.loads(read('../spain-population-2026-10.json'))
    geo = json.loads(read('../spain-population-2026-10.geojson'))
    records = {r['ineCode']:r for r in data['regions']}
    assert len(records)==len(geo['features'])==19
    assert set(records)=={f['id'] for f in geo['features']}
    assert sum(r['population'] for r in records.values()) == data['totalPopulation']
    for f in geo['features']:
        p = f['properties']
        assert all(p[k]==records[f['id']][k] for k in ('name','population','ineCode'))
    raw=json.dumps(geo['features'],ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    write('spain-population.html',read('spain.html').replace('/* features */',raw))

if __name__=='__main__':
    build(Path(sys.argv[1]))
