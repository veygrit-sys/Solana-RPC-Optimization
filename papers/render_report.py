"""Render the included simple LaTeX reports offline with WeasyPrint."""
from pathlib import Path
from html import escape
import re
from weasyprint import HTML
def inline(s):
    s=escape(s)
    return re.sub(r'\\(?:texttt|url)\{([^{}]+)\}',r'<code>\1</code>',s)
for f in sorted(Path(__file__).parent.glob('Solana_RPC_*.tex')):
    src=f.read_text()
    title=re.search(r'\\title\{([^{}]+)\}',src)[1]
    body=src.split(r'\begin{document}\maketitle')[1].split(r'\end{document}')[0]
    body=re.sub(r'\\begin\{abstract\}(.*?)\\end\{abstract\}',r'\\section{Abstract}\n\1',body,flags=re.S)
    chunks=[]
    for part in re.split(r'(\\begin\{tabular\}.*?\\end\{tabular\}|\\section\{[^{}]+\})',body,flags=re.S):
        if part.startswith(r'\section'):
            chunks.append('<h2>'+escape(part[9:-1])+'</h2>')
        elif part.startswith(r'\begin{tabular}'):
            rows=part.splitlines()[1:-1]
            chunks.append('<table>')
            for row in rows:
                row=re.sub(r'\\(?:toprule|midrule|bottomrule)','',row).strip().rstrip('\\').strip()
                if '&' in row:
                    cells=row.split('&')
                    chunks.append('<tr>'+''.join('<td>'+inline(c.strip())+'</td>' for c in cells)+'</tr>')
            chunks.append('</table>')
        elif part.strip():
            chunks.extend('<p>'+inline(p.strip())+'</p>' for p in re.split(r'\n\s*\n',part) if p.strip())
    lang='ja' if f.stem.endswith('_JA') else 'en'
    html='<!doctype html><html lang="'+lang+'"><meta charset="utf-8"><style>@page{size:A4;margin:22mm 24mm;@bottom-center{content:counter(page);font:9pt sans-serif;color:#555}}body{font-family:"Noto Serif CJK JP",serif;font-size:10.5pt;line-height:1.65;color:#18202b}h1{font-size:20pt;line-height:1.3;margin:0 0 9pt}h2{font-size:13pt;margin:17pt 0 4pt;color:#193b57;break-after:avoid}p{margin:0 0 8pt}table{width:100%;border-collapse:collapse;font-size:10pt;margin:7pt 0;break-inside:avoid}td{border-bottom:1px solid #bec8d0;padding:3pt 6pt}td:last-child{text-align:right}code{font-size:8.5pt;overflow-wrap:anywhere} .meta{font-size:10pt;color:#555;border-bottom:1px solid #555;padding-bottom:9pt}</style><h1>'+escape(title)+'</h1><p class="meta">Veygrit research · 2026-12-28</p>'+''.join(chunks)+'</html>'
    HTML(string=html).write_pdf(f.with_suffix('.pdf'))
