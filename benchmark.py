"""Run after npm ci. Requires python-docx and reportlab."""
from pathlib import Path
from tempfile import TemporaryDirectory
import re, subprocess, json, time
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from reportlab.pdfgen.canvas import Canvas

with TemporaryDirectory() as tmp:
    for name in ['pdf-lib', 'playwright', 'jsdom', 'pako']:
        source = next(Path('node_modules', name).glob('README.m*')).read_text()
        links = list(dict.fromkeys(re.findall(r'https?://[^\s)<>"\x27\x60\]]+', source)))[:60]
        assert len(links) >= 3
        doc = Document()
        a, b = (str(Path(tmp, f'test.{ext}')) for ext in ('docx', 'pdf'))
        canvas = Canvas(b)
        for i, target in enumerate(links):
            label = f'Reference {i+1}'
            p = doc.add_paragraph()
            tag = OxmlElement('w:hyperlink')
            tag.set(qn('r:id'), p.part.relate_to(target, RT.HYPERLINK, is_external=True))
            tag.append(p.add_run(label)._r)
            p._p.append(tag)
            if i and i % 20 == 0:
                canvas.showPage()
            y = 770 - i % 20 * 32
            canvas.drawString(50, y, label)
            if i != 0:
                canvas.linkURL('https://example.org/replaced' if i == 1 else target, (50, y-4, 170, y+14))
        doc.save(a)
        canvas.save()
        start = time.perf_counter()
        run = subprocess.run(['node','cli.js',a,b], capture_output=True)
        report = json.loads(run.stdout)
        assert run.returncode == 1 and not report['warnings']
        assert [r['status'] for r in report['rows']] == ['Missing','Possible change'] + ['Found']*(len(links)-2)
        print(name, len(links), report['pages'], round((time.perf_counter()-start)*1000))
