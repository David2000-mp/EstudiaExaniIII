"""Agrega a data/preguntas.json el BANCO PREGUNTAS EXANI del usuario (ids bco-*). Idempotente: reemplaza los bco-* previos.
Enunciados y opciones de las tres primeras secciones salen del PDF; respuestas y explicaciones, de banco_datos.py.
Uso: python -I tools/ingest_banco.py "ruta/al/BANCO PREGUNTAS EXANI.pdf" """
import json, os, re, sys
import pymupdf

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import banco_datos as D

ROOT = os.path.dirname(AQUI)
P = os.path.join(ROOT, 'data', 'preguntas.json')
FUENTE = 'BANCO PREGUNTAS EXANI (tu material), {sec}, reactivo {n}. Clave sin verificación oficial.'

# (título del pasaje en el PDF, subárea)
PASAJES = [('Los costos de la inacción en cambio climático', 'Ámbito de estudio'),
           ('El estudio del polen antiguo', 'Ámbito de estudio'),
           ('El mal fotógrafo', 'Ámbito literario'),
           ('RENACIMIENTO Y RETORNO', 'Ámbito de estudio'),
           ('Patios culturales', 'Ámbito de participación social'),
           ('La vejez no es una enfermedad', 'Ámbito de participación social')]

# Huecos que el PDF dibuja como espacio en blanco.
HUECOS = {('lec', 1): [('refiere que ,', 'refiere que ___,'), ('según', 'según ___')],
          ('lec', 5): [('propósito para', 'propósito ___ para')],
          ('lec', 6): [('como y', 'como ___ y ___')],
          ('lec', 8): [('permite ,', 'permite ___,')],
          ('lec', 9): [('que al el', 'que al ___ el'), ('resultado porque deriva en', 'resultado ___ porque deriva en ___')],
          ('lec', 16): [('hombre católico', 'hombre ___ católico'), ('del dado', 'del ___ dado')],
          ('lec', 21): [('con un que', 'con un ___ que'), ('realizará, ,', 'realizará, ___,'), ('puedan en', 'puedan ___ en')]}

MARCAS = {('red', 5): ('deslumbró', ' (Palabra señalada: «deslumbró».)')}
NEGRITAS = {11: ('en suma', 'en todo caso', 'mejor dicho')}


def une(t):
    return re.sub(r'\s+', ' ', t).strip()


def parrafos(t):
    """Reconstruye párrafos: una línea corta terminada en punto cierra párrafo."""
    out, cur = [], ''
    for ln in (x.strip() for x in t.split('\n')):
        if not ln:
            continue
        cur += ' ' + ln
        if len(ln) < 70 and ln.endswith(('.', '?', '!', ':')):
            out.append(cur.strip()); cur = ''
    if cur.strip():
        out.append(cur.strip())
    return '\n\n'.join(out)


def preguntas(texto):
    """Devuelve {n: (enunciado_crudo, [a, b, c])} con numeración consecutiva desde 1."""
    cortes, n = [], 1
    for m in re.finditer(r'(?m)^\s*(\d{1,2})\s*\.\s*-?', texto):
        if int(m.group(1)) == n:
            cortes.append((n, m.start(), m.end())); n += 1
    out = {}
    for i, (num, _, fin) in enumerate(cortes):
        trozo = texto[fin:cortes[i + 1][1] if i + 1 < len(cortes) else len(texto)]
        a = list(re.finditer(r'(?m)^\s*a\)', trozo))[-1]
        resto = trozo[a.end():]
        b = list(re.finditer(r'(?m)^\s*b\)', resto))[-1]
        c = list(re.finditer(r'(?m)^\s*c\)', resto))[-1]
        out[num] = (trozo[:a.start()], [resto[:b.start()], resto[b.end():c.start()], resto[c.end():]])
    return out


def explica(clave, correcta, fallas, extra):
    otras = [l for l in 'ABC' if l != clave]
    txt = f'Correcta {clave}: {correcta} ' + ' '.join(f'{l} es incorrecta: {f}' for l, f in zip(otras, fallas))
    if extra.get('doc'):
        txt = f"Ojo: tu documento marca {extra['doc']}; aquí se califica {clave}. " + txt
    if extra.get('nota'):
        txt += ' Nota: ' + extra['nota']
    return txt


def base(pref, n, area, subarea, tema, enunciado, opciones, clave, expl, sec, **extra):
    q = {'id': f'bco-{pref}-{n:02d}', 'area': area, 'subarea': subarea, 'tema': tema, 'enunciado': enunciado,
         'opciones': dict(zip('ABC', opciones)), 'clave': clave, 'explicacion': expl,
         'fuente': FUENTE.format(sec=sec, n=n), 'origen': 'material', 'dificultad': 'intermedia', 'explicacion_manual': True}
    q.update({k: v for k, v in extra.items() if v})
    return q


def main(pdf):
    doc = pymupdf.open(pdf)
    paginas = lambda a, b: '\n'.join(doc[i].get_text() for i in range(a - 1, b))
    nuevas = []

    # Metodología (págs. 3-11)
    txt = paginas(3, 11)
    txt = txt[:txt.index('Comprensión')]
    subarea_met = lambda t: 'Fundamentos de la investigación' if t in (D.PAR, D.CON) else 'Proceso de la investigación'
    for n, (en, ops) in preguntas(txt).items():
        clave, tema, ok, fallas, extra = D.METODOLOGIA[n]
        enunciado, ops = une(en), [une(o) for o in ops]
        if n == 6:
            enunciado = ('Relacione cada concepto con su definición.\n1. Epistemología. 2. Ontología. 3. Axiología.\n'
                         'a) Se dedica a reflexionar y aclarar los modos esenciales de existencia de las cosas que determinan la identidad.\n'
                         'b) Se encarga de estudiar y analizar los valores del ser humano dentro de una sociedad.\n'
                         'c) Estudia lo que es ciencia, sus posibilidades, su valor y sus límites; surge de la reflexión sobre las ciencias existentes.\n'
                         'd) Es la ciencia que estudia los fundamentos del deber, es decir, de las normas morales.')
            ops[2] = '1c, 2a, 3b.'
        nuevas.append(base('met', n, 'metodologia', subarea_met(tema), tema, enunciado, ops, clave, explica(clave, ok, fallas, extra), 'Metodología'))

    # Comprensión lectora (págs. 12-28): se apartan los pasajes y se asignan a sus preguntas.
    txt = paginas(12, 28)
    tramos = []
    for titulo, subarea in PASAJES:
        ini = txt.index(titulo)
        fin = re.compile(r'(?m)^\s*\d{1,2}\s*\.\s*-').search(txt, ini).start()
        primera = int(re.match(r'\s*(\d+)', txt[fin:]).group(1))
        tramos.append((primera, parrafos(txt[ini:fin]), subarea))
        txt = txt[:ini] + txt[fin:]
    for n, (en, ops) in preguntas(txt).items():
        clave, tema, ok, fallas, extra = D.LECTORA[n]
        _, pasaje, subarea = [t for t in tramos if t[0] <= n][-1]
        enunciado = une(en)
        for viejo, nuevo in HUECOS.get(('lec', n), []):
            assert viejo in enunciado, (n, viejo, enunciado)
            enunciado = enunciado.replace(viejo, nuevo, 1)
        nuevas.append(base('lec', n, 'lectora', subarea, tema, enunciado, [une(o) for o in ops], clave,
                           explica(clave, ok, fallas, extra), 'Comprensión lectora', contexto=pasaje))

    # Redacción indirecta (págs. 30-38)
    txt = paginas(30, 38)
    txt = txt[:txt.index('PENSAMIENTO')]
    for n, (en, ops) in preguntas(txt).items():
        clave, tema, ok, fallas, extra = D.REDACCION[n]
        enunciado, ops = une(en), [une(o) for o in ops]
        if ('red', n) in MARCAS:
            enunciado += MARCAS[('red', n)][1]
        for i, palabra in enumerate(NEGRITAS.get(n, [])):
            assert palabra in ops[i], (n, palabra)
            ops[i] = ops[i].replace(palabra, f'«{palabra}»', 1)
        subarea = 'Participación social' if n in (2, 3, 17, 29) else 'Estudio'
        nuevas.append(base('red', n, 'redaccion', subarea, tema, enunciado, ops, clave, explica(clave, ok, fallas, extra), 'Redacción indirecta'))

    # Pensamiento matemático: transcrito a mano
    for n, (tema, en, figura, ops, clave, ok, fallas, extra) in D.MATEMATICO.items():
        nuevas.append(base('mat', n, 'matematico', 'Comprensión de lo matemático', tema, en, ops, clave,
                           explica(clave, ok, fallas, extra), 'Pensamiento matemático', figura=figura))

    for q in nuevas:
        _, pref, n = q['id'].split('-')
        q['leccion'] = D.LECCIONES[pref][int(n)]

    cuenta = {p: sum(1 for q in nuevas if q['id'].startswith('bco-' + p)) for p in ('met', 'lec', 'red', 'mat')}
    assert cuenta == {'met': 30, 'lec': 30, 'red': 30, 'mat': 29}, cuenta
    banco = [q for q in json.load(open(P, encoding='utf-8')) if not q['id'].startswith('bco-')]
    json.dump(banco + nuevas, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('agregadas', len(nuevas), cuenta, '| total', len(banco) + len(nuevas))


if __name__ == '__main__':
    main(sys.argv[1])
