"""Importa las prácticas 1 y 2 de EXANI-III-2026simuladoryreactivos.pdf a data/preguntas.json (origen 'material', ids sim1-NNN / sim2-NNN).
Solo preguntas de opción múltiple A-D y de texto puro: se omiten las que dependen de figuras, tablas o texto resaltado, y las de
contenido ajeno. Las claves salen de la tabla de respuestas de cada práctica (verificadas por muestreo en tests/simulacro.test.js).
Los textos de lectura se asocian a las preguntas de su grupo (la primera pregunta de cada grupo trae el pasaje en su enunciado).
Uso: python -I tools/ingest_simulacro.py <ruta al PDF>   (las prácticas 3 y 4 tienen otro formato y no se importan aquí)"""
import json, os, re, sys
import pymupdf

PDF = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
doc = pymupdf.open(PDF)
PRACTICAS = {1: (17, 62, 63), 2: (64, 108, 109)}  # primera y última página de preguntas (1-indexadas) y página de la tabla de claves
VISUAL = re.compile(r'\b(figura|figuras|gráfic[oa]s?|cuadro|tabla|dados?|imagen|diagrama)\b|negrita|subrayad|\bbold\b|underlined|marcad[oa]', re.I)
AJENO = re.compile(r'cronograma|PMI|project manager|gerente de proyecto', re.I)
CITA = re.compile(r'\b(the text|the passage|the article|the author|the writer|según el texto|de acuerdo con el texto|el autor|texto anterior|en el texto)\b', re.I)
HEADER = re.compile(r'^(Read the (text|article|passage)|Lea (el|la|los) (texto|noticia|situación|pasaje))', re.I)
EN = re.compile(r'\b(the|of|and|is|are|was|which|what|to|in|that|with|for|according)\b', re.I)
ES = re.compile(r'\b(el|la|los|las|de|que|y|es|cuál|qué|con|para|según|una|un)\b', re.I)


def page_text(i):
    lines = doc[i - 1].get_text('text').split('\n')
    while lines and not lines[-1].strip():
        lines.pop()
    if lines and re.fullmatch(r'\d{1,3}', lines[-1].strip()):  # número de página impreso
        lines.pop()
    return ' '.join(' '.join(lines).split())


def parse(a, b, n_max=160):
    txt, marks = '', []
    for i in range(a, b + 1):
        marks.append((len(txt), i))
        txt += ' ' + page_text(i)
    page_at = lambda pos: [p for off, p in marks if off <= pos][-1]
    starts, pos = [], 0
    for n in range(1, n_max + 1):
        m = re.compile(r'(?:^|\s)%d[.\-]+\s' % n).search(txt, pos)
        if not m:
            break
        starts.append((n, m.start(), m.end())); pos = m.end()
    out = {}
    for i, (n, s, e) in enumerate(starts):
        body = txt[e:(starts[i + 1][1] if i + 1 < len(starts) else len(txt))].strip()
        parts = re.split(r'\s([A-E])\)\s', ' ' + body)
        out[n] = dict(stem=parts[0].strip(), ops={parts[k]: parts[k + 1].strip() for k in range(1, len(parts) - 1, 2)}, pg=page_at(s))
    return out


def keys(page):
    d = {}
    for n, l in re.findall(r'(?<![\w])(\d{1,3})\s*[-.]?\s*([A-Ea-e])(?![\w])', page_text(page)):
        d.setdefault(int(n), l.upper())
    return d


def idioma(s):
    en, es = len(EN.findall(s)), len(ES.findall(s))
    return 'en' if en > es or (en == es and s.isascii()) else 'es'  # sin acentos y sin pistas en español: inglés


def separar_encabezado(stem):
    """«Read the text… <pasaje> <fuente> <pregunta>» -> (pasaje, pregunta). La pregunta es la última oración (termina en ? : o …)."""
    cuerpo = HEADER.sub('', stem, count=1).strip()
    cuerpo = re.sub(r'^(?:the |article |text )*(?:and )?(?:answer|conteste|responda|y conteste|y responda)[^.]*\.\s*', '', cuerpo, flags=re.I)
    cuerpo = re.sub(r'^(?:y|and) (?:conteste|responda|answer)[^.]*\.\s*', '', cuerpo, flags=re.I)
    m = re.search(r'([A-ZÁÉÍÓÚ¿][^.?!]{8,200}(?:\?|:|\.\.\.|…))\s*$', cuerpo)
    if not m:
        return cuerpo, ''
    return cuerpo[:m.start()].strip(), m.group(1).strip()


def clasificar(n, stem, tiene_ctx):
    s = stem.lower()
    if idioma(stem) == 'en':
        if tiene_ctx or re.search(r'\b(text|article|passage|author|main idea)\b', s):
            return 'ingles', 'Comprensión lectora', 'Leer en busca de información y argumento'
        return 'ingles', 'Redacción indirecta', 'Redacción de reportes y ensayos'
    if n <= 40:
        return 'matematico', 'Comprensión de lo matemático', 'Práctica mixta (simulacro)'
    if n <= 60:
        return 'extra', 'Pensamiento analítico (simulacro 2026)', 'Pensamiento analítico'
    if n <= 80:
        tema = ('Ortográfica' if re.search(r'ortograf|acent|puntuaci|tilde|grafía|se escribe', s)
                else 'Comunicativa' if re.search(r'orden correcto|conector|cohesi|párrafo|enlace|coherencia', s) else 'Gramatical y semántica')
        return 'redaccion', 'Estudio', tema
    if re.search(r'investigaci|hipótesis|variable|muestr|problema|estadíst|media|mediana|moda|encuesta|datos|tendencia|abstenci|cuadro|método|estudio|resultado', s):
        tema = ('Planteamiento del problema' if re.search(r'hipótesis|problema|objetivo|antecedente|pregunta de investigación|variable', s)
                else 'Resultados' if re.search(r'media|mediana|moda|desviaci|porcentaje|resultado|datos|interpret', s) else 'Método')
        return 'metodologia', 'Proceso de la investigación', tema
    tema = ('Evaluación de la forma y el contenido' if re.search(r'función|recurso|por qué el autor|estructura del texto', s)
            else 'Identificación de información' if re.search(r'^según|dato|cuánto|cuándo|dónde', s) else 'Interpretación')
    return 'lectora', 'Ámbito de estudio', tema


def main():
    bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in json.load(open(bank_p, encoding='utf-8')) if not re.match(r'^sim[12]-', q['id'])]
    omitidas, new = {}, []
    for p, (a, b, kp) in PRACTICAS.items():
        qs, kd = parse(a, b), keys(kp)
        ctx, ctx_idioma = '', ''
        for n, q in qs.items():
            stem, motivo, contexto = q['stem'], None, ''
            if HEADER.match(stem):                      # primera pregunta de un grupo: trae el pasaje
                ctx, pregunta = separar_encabezado(stem)
                ctx_idioma = idioma(ctx)
                stem, contexto = pregunta or stem, ctx
            elif len(stem) >= 300:
                ctx = ''                                # pregunta con su propio texto: cierra el grupo
            elif (ctx and idioma(stem) == ctx_idioma and (CITA.search(stem) or len(stem) < 120)
                  and not re.match(r'^(Order|Put|Choose|Complete|Ordene|Relacione|Elija)', stem)):
                contexto = ctx                          # pregunta corta del mismo grupo de lectura
            if sorted(q['ops']) != ['A', 'B', 'C', 'D']:
                motivo = 'opciones no son texto A-D'
            elif VISUAL.search(stem) or any(VISUAL.search(o) for o in q['ops'].values()):
                motivo = 'depende de figura, tabla o texto resaltado'
            elif AJENO.search(stem) or any(len(o) > 220 for o in q['ops'].values()):
                motivo = 'contenido ajeno o tabla aplanada'
            elif n not in kd or not stem or any(not o for o in q['ops'].values()) or len(set(q['ops'].values())) < 4:
                motivo = 'sin clave u opciones incompletas o repetidas'
            elif CITA.search(stem) and len(stem) < 300 and len(contexto) < 400:
                motivo = 'cita un texto que no se pudo asociar'
            if motivo:
                omitidas.setdefault(motivo, []).append(f'{p}.{n}')
                continue
            area, sub, tema = clasificar(n, stem, bool(contexto))
            item = dict(id=f'sim{p}-{n:03d}', area=area, subarea=sub, tema=tema, enunciado=stem, opciones=q['ops'], clave=kd[n],
                        explicacion=f'Sin explicación en el PDF; clave tomada de la tabla de respuestas de la práctica {p}.',
                        fuente=f'EXANI-III-2026simuladoryreactivos.pdf, práctica {p}, pregunta {n}, pág. {q["pg"]} (estructura anterior del EXANI-III; no oficial vigente)',
                        origen='material', dificultad='intermedia')
            if contexto:
                item['contexto'] = contexto
            new.append(item)
    json.dump(bank + new, open(bank_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    por = {}
    for q in new:
        por[q['area']] = por.get(q['area'], 0) + 1
    print('importadas', len(new), por)
    print('omitidas:', {k: len(v) for k, v in omitidas.items()})


main()
