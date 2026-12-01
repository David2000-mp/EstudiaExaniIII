"""Importa EXANI-III_Metodos_Investigacion_60_Preguntas.pdf a data/preguntas.json (origen 'material', ids mi60-NN).
Uso: python -I tools/ingest_mi60.py <ruta al PDF>
Preguntas en pp. 2-11, respuestas comentadas desde la p. 12. Banco de práctica NO oficial."""
import json, os, re, sys
import pymupdf

PDF = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
doc = pymupdf.open(PDF)
CON, PLA, MET, RES = ('Construcción del conocimiento científico', 'Planteamiento del problema', 'Método', 'Resultados')
# bloque -> (tema oficial, subárea oficial)
BLOQUES = {1: (CON, 'Fundamentos de la investigación'), 2: (MET, 'Proceso de la investigación'), 3: (PLA, 'Proceso de la investigación'),
           4: (MET, 'Proceso de la investigación'), 5: (MET, 'Proceso de la investigación'), 6: (MET, 'Proceso de la investigación'),
           7: (MET, 'Proceso de la investigación'), 8: (MET, 'Proceso de la investigación'), 9: (CON, 'Fundamentos de la investigación'),
           10: (RES, 'Proceso de la investigación')}


def lines_of(a, b):
    out = []
    for i in range(a, b):
        for ln in doc[i].get_text('text').split('\n'):
            s = ln.strip()
            if s:
                out.append((i + 1, s))
    return out


def split_pages():
    for i, pg in enumerate(doc):
        if 'RESPUESTAS COMENTADAS' in pg.get_text('text'):
            return i
    raise SystemExit('no se encontró la sección de respuestas')


def parse_questions(lines):
    qs, cur, bloque = {}, None, 0
    for pg, s in lines:
        mb = re.match(r'^BLOQUE\s+(\d+)', s)
        if mb:
            bloque = int(mb.group(1)); continue
        mq = re.match(r'^(\d{1,2})\.\s+(.*)$', s)
        if mq and int(mq.group(1)) == len(qs) + 1 and not re.match(r'^[abc]\)', s):
            cur = dict(n=int(mq.group(1)), enun=[mq.group(2)], ops={}, last=None, bloque=bloque, pg=pg)
            qs[cur['n']] = cur; continue
        mo = re.match(r'^([abc])\)\s*(.*)$', s)
        if cur and mo:
            cur['ops'][mo.group(1)] = [mo.group(2)]; cur['last'] = mo.group(1); continue
        if cur:
            (cur['ops'][cur['last']] if cur['last'] else cur['enun']).append(s)
    return qs


def parse_answers(lines):
    ans, cur, mode = {}, None, None
    for pg, s in lines:
        if re.match(r'^—\s*BLOQUE', s) or s.startswith('RESPUESTAS COMENTADAS'):
            continue
        mq = re.match(r'^(\d{1,2})\.\s+(.*)$', s)
        if mq and int(mq.group(1)) == len(ans) + 1 and mode != 'just_inline':
            cur = dict(n=int(mq.group(1)), pregunta=[mq.group(2)], resp=[], just=[], pg=pg)
            ans[cur['n']] = cur; mode = 'preg'
            inline = re.search(r'^(.*?)\s*Respuesta:\s*([abc])\)\s*(.*)$', mq.group(2))
            if inline:  # "pregunta   Respuesta: x) texto" en la misma línea
                cur['pregunta'] = [inline.group(1)]; cur['letra'] = inline.group(2); cur['resp'].append(inline.group(3)); mode = 'resp'
            elif re.search(r'Respuesta:\s*$', mq.group(2)):  # "Respuesta:" al final; la opción viene en la línea siguiente
                cur['pregunta'] = [re.sub(r'\s*Respuesta:\s*$', '', mq.group(2))]; mode = 'await'
            continue
        if not cur:
            continue
        if mode == 'await':
            ma = re.match(r'^([abc])\)\s*(.*)$', s)
            if ma:
                cur['letra'] = ma.group(1); cur['resp'].append(ma.group(2)); mode = 'resp'; continue
        mr = re.search(r'Respuesta:\s*([abc])\)\s*(.*)$', s)
        if mr:
            cur['letra'] = mr.group(1); cur['resp'].append(mr.group(2)); mode = 'resp'; continue
        mj = re.match(r'^Justificaci[oó]n:\s*(.*)$', s)
        if mj:
            cur['just'].append(mj.group(1)); mode = 'just'; continue
        {'preg': cur['pregunta'], 'resp': cur['resp'], 'just': cur['just']}.get(mode, cur['pregunta']).append(s)
    return ans


def clean(parts):
    return ' '.join(' '.join(parts).split())


def reorder(opts, clave, pos):
    """El PDF pone la respuesta correcta en 'b' casi siempre: se coloca en la posición `pos` (0-2) y los distractores
    conservan su orden relativo. Devuelve (opciones nuevas, clave nueva, mapa letra vieja -> letra nueva)."""
    letras = sorted(opts)
    distractores = [l for l in letras if l != clave]
    orden = distractores[:pos] + [clave] + distractores[pos:]
    mapa = {viejo: nuevo for viejo, nuevo in zip(orden, letras)}
    return dict(sorted((mapa[l], opts[l]) for l in letras)), mapa[clave], mapa


def remap_letters(texto, mapa):
    """Las justificaciones dicen 'la opción A…' o 'la C…': se reescriben con las letras nuevas."""
    f = lambda m: m.group(1) + mapa[m.group(2)]
    texto = re.sub(r'(opci[oó]n(?:es)?\s+)([ABC])\b', f, texto)
    return re.sub(r'(\b[Ll]a\s+|\by\s+(?:la\s+)?)([ABC])\b', f, texto)


def main():
    cut = split_pages()
    qs = parse_questions(lines_of(1, cut))
    # La línea "Respuesta:" puede venir en la misma línea que la pregunta; se normaliza uniendo todo el texto por pregunta.
    ans = parse_answers(lines_of(cut, len(doc)))
    bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in json.load(open(bank_p, encoding='utf-8')) if not q['id'].startswith('mi60-')]
    problemas = []
    for n in range(1, 61):
        q, a = qs.get(n), ans.get(n)
        if not q or not a or 'letra' not in a or len(q['ops']) != 3:
            problemas.append(n); continue
        tema, sub = BLOQUES[q['bloque']]
        opts = {k.upper(): clean(v) for k, v in q['ops'].items()}
        opts, clave, mapa = reorder(opts, a['letra'].upper(), n % 3)
        expl = remap_letters(clean(a['just']) or 'Sin justificación en el banco.', mapa)
        bank.append(dict(id=f'mi60-{n:02d}', area='metodologia', subarea=sub, tema=tema, subtema=f'Bloque {q["bloque"]}',
                         enunciado=clean(q['enun']), opciones=opts, clave=clave,
                         explicacion=expl,
                         fuente=f'EXANI-III_Metodos_Investigacion_60_Preguntas.pdf, reactivo {n}, pág. {q["pg"]} (banco de práctica no oficial)',
                         origen='material', dificultad='intermedia'))
    json.dump(bank, open(bank_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('importadas', 60 - len(problemas), 'problemas en:', problemas)


main()
