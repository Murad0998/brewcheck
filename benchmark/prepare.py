"""Select the first 40 complete, unambiguous four-digit years before OCR."""
import sys, datetime, json, zipfile, re
from pathlib import Path

root = Path('build/ocr')
prefix = 'Products-Real/evaluation/'
validation = '--validation' in sys.argv
count = 60 if validation else 40
samples = []
with zipfile.ZipFile(root/'real.zip') as archive:
    annotations = json.loads(archive.read(prefix+'annotations.json'))
    for name, info in sorted(annotations.items()):
        exps = [a for a in info['ann'] if a['cls'] == 'exp']
        if len(exps) != 1 or not re.fullmatch(r'test_\d+\.jpg', name):
            continue
        a = exps[0]
        parts = {p['cls']:p.get('transcription','') for p in a.get('dmy_ann',[])}
        y,m,d = [parts.get(k,'') for k in ('year','month','day')]
        if not re.fullmatch(r'20\d\d',y) or not re.fullmatch(r'\d{4}',m+d):
            continue
        text = a.get('transcription','')
        fields = re.split(r'[./-]',text)
        if fields not in ([y,m,d],[d,m,y]):
            continue
        try:
            expected = datetime.date.fromisoformat(f'{y}-{m}-{d}')
        except ValueError:
            continue
        (root/name).write_bytes(archive.read(prefix+'images/'+name))
        samples.append(dict(name=name, expected=str(expected), stamp=text,
                            multiple=any(b['cls']=='date' for b in info['ann'])))
        if len(samples)==count:
            break
assert len(samples)==count
if validation:
    samples=samples[40:]
(root/('validation.json' if validation else 'samples.json')).write_text(json.dumps(samples,indent=2))
print('Selected',len(samples),'up to',samples[-1]['name'])
