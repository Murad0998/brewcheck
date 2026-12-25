from pathlib import Path
import sys,json,time
from rapidocr_onnxruntime import RapidOCR

root=Path('build/ocr')
validation = '--validation' in sys.argv
source = 'validation.json' if validation else 'samples.json'
target = 'extra.json' if validation else 'rapid.json'
now=time.perf_counter
t=now()
engine=RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)
result={'init':round(1000*(now()-t)), 'rows':[]}
for row in json.loads((root/source).read_text()):
    name=row['name']
    jpeg=(root/name).read_bytes()
    t=now()
    detections,_=engine(jpeg)
    ms=round(1000*(now()-t))
    raw='\n'.join(item[1] for item in detections or [])
    result['rows'].append(dict(name=name,ms=ms,raw=raw))
    (root/target).write_text(json.dumps(result))
