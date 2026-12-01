"""Importa las prácticas 3 y 4 de «EXANI-III-2026 simulador y reactivos» a data/preguntas.json (origen 'material', ids sim3-NNN / sim4-NNN).
Lee el texto por página de MAESTRO_EXANI_III.sqlite (documento simulador_exani_2026), que es el mismo PDF.
Solo se importan los tramos con opciones de texto y clave en la tabla de respuestas:
  práctica 3: 1-76 (matemáticas y series) y 108-137 (juicio crítico); 77-107 son lógica en inglés con claves-nombre y conteo de figuras.
  práctica 4: 1-49 (lengua española) y 71-80 (observación estructurada, método de investigación); 50-70 son gestión de proyectos (PMI), ajena al EXANI-III.
Se omiten las que dependen de figuras, tablas o de una ecuación que el PDF no conserva como texto.
Uso: python -I tools/ingest_simulacro34.py <ruta a MAESTRO_EXANI_III.sqlite>"""
import json, os, re, sqlite3, sys

DB = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
c = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
PRACTICAS = {3: dict(pags=(110, 151), claves=152, rangos=[(1, 76), (108, 137)]), 4: dict(pags=(153, 169), claves=180, rangos=[(1, 49), (71, 80)])}
VISUAL = re.compile(r'\b(figura|figuras|gráfic[oa]s?|cuadro|tabla|dibujo|imagen|diagrama|serie|sombread[ao]|desarrollo|prisma|siguiente\s+(?:triángulo|polígono))\b|negrita|subrayad', re.I)
AJENO = re.compile(r'cronograma|PMI|gerente de proyecto', re.I)

# Revisadas contra el cálculo: 3.6 es ambigua (no dice quién es el mayor), 3.22 pierde los exponentes y la clave de 3.71 no coincide
# con la cuenta (el caracol sale el día 3, no el 5). No se importan.
DUDOSAS = {(3, 6), (3, 22), (3, 71)}


def texto(n):
    t = (c.execute("select text from pages where document_id='simulador_exani_2026' and page_number=?", (n,)).fetchone()[0] or '').rstrip()
    return re.sub(r'\n\s*\d{3}\s*$', '', t)  # número de página impreso


def preguntas(a, b):
    txt, marks = '', []
    for i in range(a, b + 1):
        marks.append((len(txt), i)); txt += '\n' + texto(i)
    pg = lambda pos: [p for off, p in marks if off <= pos][-1]
    starts, pos = [], 0
    for n in range(1, 200):
        m = re.compile(r'(?:^|\n)\s*%d\s*[.\-]+\s*' % n).search(txt, pos)
        if not m:
            break
        starts.append((n, m.start(), m.end())); pos = m.end()
    out = {}
    for i, (n, s, e) in enumerate(starts):
        cuerpo = ' '.join(txt[e:(starts[i + 1][1] if i + 1 < len(starts) else len(txt))].split())
        out[n] = (cuerpo, pg(s))
    return out


def separar(cuerpo):
    """«enunciado a) x b) y c) z» -> (enunciado, {A: x, B: y, ...}). Las letras deben aparecer en orden a, b, c...; admite a) y a."""
    ops, pos, letras = {}, 0, 'abcde'
    ms = []
    for l in letras:
        m = re.compile(r'(?:^|\s)%s[.)]\s' % l, re.I).search(cuerpo, pos)
        if not m:
            break
        ms.append((l.upper(), m.start(), m.end())); pos = m.end()
    if len(ms) < 3:
        return cuerpo, {}
    for i, (l, s, e) in enumerate(ms):
        ops[l] = cuerpo[e:(ms[i + 1][1] if i + 1 < len(ms) else len(cuerpo))].strip()
    return cuerpo[:ms[0][1]].strip(), ops


def claves(pag):
    d = {}
    for n, l in re.findall(r'(?<![\w.])(\d{1,3})\.?\s*([a-eA-E])\.?(?![\w])', texto(pag)):
        d.setdefault(int(n), l.upper())
    return d


def clasificar(p, n, s):
    s = s.lower()
    if p == 3:
        if n >= 108:
            return 'extra', 'Pensamiento analítico (simulacro 2026)', 'Pensamiento analítico'
        return 'matematico', 'Comprensión de lo matemático', 'Práctica mixta (simulacro)'
    if n >= 71:
        return 'metodologia', 'Proceso de la investigación', 'Método'
    if re.search(r'sinónimo|antónimo|significado|homónim|palíndrom', s):
        return 'extra', 'Estructura de la lengua', 'Vocabulario'
    if re.search(r'aguda|esdrújula|ortograf|acent|tilde', s):
        return 'redaccion', 'Estudio', 'Ortográfica'
    if re.search(r'nexo|conector|oración en modo|\b____', s) and n < 15:
        return 'redaccion', 'Estudio', 'Comunicativa'
    return 'redaccion', 'Estudio', 'Gramatical y semántica'


def main():
    bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in json.load(open(bank_p, encoding='utf-8')) if not re.match(r'^sim[34]-', q['id'])]
    new, omit = [], {}
    for p, cfg in PRACTICAS.items():
        qs, kd = preguntas(*cfg['pags']), claves(cfg['claves'])
        for n, (cuerpo, pg) in qs.items():
            if not any(a <= n <= b for a, b in cfg['rangos']):
                continue
            stem, ops = separar(cuerpo)
            if n >= 71 and p == 4:
                stem = re.sub(r'^hat ', 'Qué ', stem)  # el PDF pierde la «Q» de «¿Qué»
            motivo = 'dudosa (revisada a mano)' if (p, n) in DUDOSAS else None
            if len(ops) < 3:
                motivo = 'opciones no son texto'
            elif VISUAL.search(stem) or any(VISUAL.search(o) for o in ops.values()):
                motivo = 'depende de figura o tabla'
            elif AJENO.search(stem) or any(len(o) > 220 for o in ops.values()):
                motivo = 'contenido ajeno o texto aplanado'
            elif re.search(r'[ \t]{3,}', cuerpo) or re.search(r'(?:mide|valor de|igual a|resulta)\s*[:.?]?$', stem) or not stem:
                motivo = 'enunciado con ecuación perdida'
            elif n not in kd or kd[n] not in ops or any(not o for o in ops.values()) or len(set(ops.values())) < len(ops):
                motivo = 'sin clave u opciones repetidas'
            if motivo:
                omit.setdefault(motivo, []).append(f'{p}.{n}'); continue
            area, sub, tema = clasificar(p, n, stem)
            new.append(dict(id=f'sim{p}-{n:03d}', area=area, subarea=sub, tema=tema, enunciado=stem, opciones=ops, clave=kd[n],
                            explicacion=f'Sin explicación en el PDF; clave tomada de la tabla de respuestas de la práctica {p}.',
                            fuente=f'EXANI-III-2026simuladoryreactivos.pdf, práctica {p}, pregunta {n}, pág. {pg} (estructura anterior del EXANI-III; no oficial vigente)',
                            origen='material', dificultad='intermedia'))
    json.dump(bank + new, open(bank_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    por = {}
    for q in new:
        por[(q['id'][:4], q['area'])] = por.get((q['id'][:4], q['area']), 0) + 1
    print('importadas', len(new), por)
    print('omitidas:', {k: len(v) for k, v in omit.items()})
    print({k: v for k, v in omit.items()})


main()
