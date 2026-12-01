"""Auditoría (solo lectura) de EXANI-III-2026simuladoryreactivos.pdf: estructura, claves y contenido ajeno. No modifica el banco.
Uso: python -I tools/audit_simulacro.py  (usa .superpowers/simulacro.txt, extraído con pymupdf)"""
import re, sys, json
sys.stdout.reconfigure(encoding='utf-8')
t = open('.superpowers/simulacro.txt', encoding='utf-8').read()
P = re.split(r'\n#### PAGE (\d+)\n', t)
pg = {int(P[i]): P[i + 1] for i in range(1, len(P), 2)}
J = lambda a, b: ' '.join(' '.join(pg[i].split()) for i in range(a, b + 1))


def parse(txt, n_max):
    out, pos, starts = {}, 0, []
    for n in range(1, n_max + 1):
        m = re.compile(r'(?:^|\s)%d[.\-]+\s' % n).search(txt, pos)
        if not m:
            break
        starts.append((n, m.start(), m.end())); pos = m.end()
    for i, (n, s, e) in enumerate(starts):
        body = txt[e:(starts[i + 1][1] if i + 1 < len(starts) else len(txt))].strip()
        parts = re.split(r'\s([A-Ea-e])[).]\s', ' ' + body)
        out[n] = (parts[0].strip(), {parts[k].upper(): parts[k + 1].strip() for k in range(1, len(parts) - 1, 2)})
    return out


def keys(a):
    d, dup = {}, []
    for n, l in re.findall(r'(?<![\w])(\d{1,3})\s*[-.]?\s*([A-Ea-e])(?![\w])', J(a, a)):
        n = int(n)
        if n in d and d[n] != l.upper():
            dup.append((n, d[n], l.upper()))
        d.setdefault(n, l.upper())
    return d, dup


if __name__ == '__main__':
    for name, (a, b, k) in {'P1': (17, 62, 63), 'P2': (64, 108, 109)}.items():
        q = parse(J(a, b), 160); kd, dup = keys(k)
        print(name, 'preguntas', len(q), 'claves', len(kd), 'claves duplicadas con letra distinta:', dup)
        for n in (1, 21, 41, 61, 81, 101, 121, 141, 160):
            s, o = q[n]; print(f'  [{n}]', s[:95])
