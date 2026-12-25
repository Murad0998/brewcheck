"""Model a person pointing out the expiry line using annotated bounds."""
from pathlib import Path
import json, zipfile

root = Path('build/ocr')
with zipfile.ZipFile(root/'real.zip') as archive:
    data = json.loads(archive.read('Products-Real/evaluation/annotations.json'))
regions = {}
for row in json.loads((root/'samples.json').read_text()) + json.loads((root/'validation.json').read_text()):
    info = data[row['name']]
    x,y,r,b = next(a['bbox'] for a in info['ann'] if a['cls']=='exp')
    pad = round((b-y)*0.25)
    left, top = max(x-pad,0), max(y-pad,0)
    regions[row['name']] = dict(left=left,top=top,width=min(r+pad,info['width'])-left,height=min(b+pad,info['height'])-top)
(root/'regions.json').write_text(json.dumps(regions))
