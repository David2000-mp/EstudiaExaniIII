"""Incorpora MAESTRO_EXANI_III.sqlite (v2.3.0) a la app, sin tocar lo ya existente. Idempotente: vuelve a correr sin duplicar.
  - 64 temas didácticos -> pestaña «Profundizar» de la lección correspondiente (explicación, pasos, errores, ejemplos y ejercicios resueltos)
  - ejemplos resueltos y ejercicios -> tarjetas Anki (origen 'generada': los escribió el Maestro, no son reactivos oficiales)
  - fórmulas verificadas, fuentes, estructura vigente y advertencias -> dos documentos de la Biblioteca
  - 100 reactivos de «Razonamiento matemático: práctica PAA» (con su tabla de claves) -> banco, origen 'material', ids paa-NNN
Uso: python -I tools/ingest_maestro.py <ruta a MAESTRO_EXANI_III.sqlite>"""
import json, os, re, sqlite3, sys

DB = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTE = 'MAESTRO_EXANI_III.sqlite v2.3.0'
c = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
load = lambda n: json.load(open(os.path.join(ROOT, 'data', n + '.json'), encoding='utf-8'))
save = lambda n, x, **k: json.dump(x, open(os.path.join(ROOT, 'data', n + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, **k)
limpio = lambda s: (s or '').replace('�', '').strip()

MAT = {'Aritmética': 'Aritmética', 'Álgebra': 'Álgebra', 'Geometría': 'Geometría', 'Trigonometría': 'Trigonometría',
       'Geometría analítica': 'Geometría analítica y funciones', 'Teoría de conjuntos': 'Conjuntos y conteo',
       'Probabilidad y conteo': 'Conjuntos y conteo', 'Estadística': 'Probabilidad y estadística',
       'Probabilidad': 'Probabilidad y estadística', 'Cálculo diferencial': 'Cálculo', 'Cálculo integral': 'Cálculo'}
POR_ID = {27: ('lectora', 'Identificación de información'), 28: ('lectora', 'Interpretación'), 29: ('lectora', 'Interpretación'),
          30: ('lectora', 'Evaluación de la forma y el contenido'), 31: ('redaccion', 'Gramatical y semántica'),
          32: ('redaccion', 'Comunicativa'), 33: ('redaccion', 'Ortográfica'), 60: ('redaccion', 'Comunicativa'),
          25: ('extra', 'Pensamiento analítico'), 58: ('extra', 'Pensamiento analítico'), 26: ('extra', 'Vocabulario'),
          59: ('extra', 'Vocabulario'), 50: ('ingles', 'Leer en busca de información y argumento'),
          52: ('ingles', 'Leer en busca de información y argumento'), 51: ('ingles', 'Redacción de reportes y ensayos'),
          34: ('metodologia', 'Construcción del conocimiento científico'), 35: ('metodologia', 'Paradigmas de la investigación'),
          36: ('metodologia', 'Planteamiento del problema'), 37: ('metodologia', 'Planteamiento del problema'),
          46: ('metodologia', 'Resultados'), 47: ('metodologia', 'Resultados'), 49: ('metodologia', 'Resultados')}
AREA_TARJ = {'matematico': 'matematico'}


def destino(tid, area, sub):
    if tid in POR_ID:
        return POR_ID[tid]
    if area.startswith('Metodología'):
        return 'metodologia', 'Método'
    return 'matematico', MAT[sub]


def lista(js):
    return [x for x in json.loads(js or '[]') if x]


def main():
    lec, tarj = load('lecciones'), load('tarjetas')
    tarj = [t for t in tarj if not t['id'].startswith('card-mae-')]
    for v in lec.values():   # quita lo importado antes
        v['profundizacion'] = [p for p in v.get('profundizacion', []) if not p['fuente'].startswith(FUENTE)]
    formulas = {r[0]: r for r in c.execute('select formula_id,title,expression,conditions from formulas')}
    nt = 0
    for tid, area_s, sub, title, level, expl, steps, errs, fids, oficial in c.execute(
            'select topic_id,area,subtema,title,level,explanation,steps_json,common_mistakes_json,formula_ids_json,official_scope from topics order by topic_id'):
        area, tema = destino(tid, area_s, sub)
        secs = [dict(titulo='Explicación', texto=limpio(expl)),
                dict(titulo='Paso a paso', texto='\n'.join(f'{i}. {s}' for i, s in enumerate(lista(steps), 1)))]
        fs = [formulas[f] for f in lista(fids) if f in formulas]
        if fs:
            secs.append(dict(titulo='Fórmulas', texto='\n'.join(f'{f[1]}: {f[2]}' + (f'  ({f[3]})' if f[3] else '') for f in fs)))
        if lista(errs):
            secs.append(dict(titulo='Errores frecuentes', texto='\n'.join('• ' + e for e in lista(errs))))
        ej = c.execute('select problem,solution,reasoning from worked_examples where topic_id=? order by sequence_no', (tid,)).fetchall()
        if ej:
            secs.append(dict(titulo='Ejemplos resueltos', texto='\n\n'.join(f'Ejemplo {i}. {p}\nSolución: {s}' + (f'\nPor qué: {r}' if r else '') for i, (p, s, r) in enumerate(ej, 1))))
        ex = c.execute('select question,answer,solution from exercises where topic_id=? order by sequence_no', (tid,)).fetchall()
        if ex:
            secs.append(dict(titulo='Ejercicios con respuesta', texto='\n\n'.join(f'Ejercicio {i}. {q}\nRespuesta: {a}\nProcedimiento: {s}' for i, (q, a, s) in enumerate(ex, 1))))
        v = lec.setdefault(f'{area}|{tema}', dict(secciones=[], profundizacion=[]))
        v.setdefault('profundizacion', [])
        extra = '' if oficial else ' · contenido complementario: no forma parte del núcleo del temario vigente'
        v['profundizacion'].append(dict(n=len(v['profundizacion']) + 1, titulo=title, secciones=secs,
                                        fuente=f'{FUENTE}, tema {tid} (nivel {level}); material didáctico no oficial{extra}'))
        for k, (p, s, r) in enumerate(ej, 1):
            tarj.append(dict(id=f'card-mae-{tid:02d}-e{k}', area=area, tema=tema, subtema=title, frente=p, reverso=s + (f' ({r})' if r else ''),
                             dificultad='intermedia', tags=['Maestro', 'ejemplo'], origen='generada'))
        for k, (q, a, s) in enumerate(ex, 1):
            tarj.append(dict(id=f'card-mae-{tid:02d}-x{k}', area=area, tema=tema, subtema=title, frente=q, reverso=f'{a}. {s}',
                             dificultad='intermedia', tags=['Maestro', 'ejercicio'], origen='generada'))
        nt += 1
    save('lecciones', lec, indent=1)
    save('tarjetas', tarj, indent=1)
    print('temas', nt, 'tarjetas totales', len(tarj))
    biblioteca()
    paa()


def biblioteca():
    bib = [d for d in load('biblioteca') if '(maestro)' not in d['titulo'].lower()]
    fuentes = {r[0]: r for r in c.execute('select source_id,title,url from web_sources')}
    por_area = {}
    for fid, area, title, expr, mean, cond, scope, ver in c.execute(
            'select formula_id,area,title,expression,meaning,conditions,scope,verification_status from formulas order by area,formula_id'):
        src = [fuentes[s] for (s,) in c.execute('select source_id from formula_sources where formula_id=?', (fid,)) if s in fuentes]
        txt = f'{title}\n{expr}' + (f'\n{mean}' if mean else '') + (f'\nCondiciones: {cond}' if cond else '')
        txt += f'\nVerificación: {ver.replace("_", " ")} · {"núcleo" if scope == "core" else "complementaria"}'
        if src:
            txt += '\nFuentes: ' + '; '.join(f'{s[1]} ({s[2]})' for s in src)
        por_area.setdefault(area, []).append(txt)
    fsecs = [dict(titulo=f'{a} ({len(v)} fórmulas)', texto='\n\n'.join(v), fuente=FUENTE + ', tabla formulas') for a, v in por_area.items()]
    est = json.loads(c.execute('select details_json from exam_structure').fetchone()[0])
    t_est = ('Estructura vigente publicada por Ceneval (consultada el 2026-11-30):\n' + '\n'.join(f'• {a["area"]}: {a["items"]} reactivos' for a in est['scored_areas'])
             + f'\nTotal puntuable: {est["scored_total"]}.\n' + '\n'.join(f'• {a["area"]} (diagnóstico): {a["items"]} reactivos' for a in est['diagnostic_areas'])
             + f'\nTotal reportado: {est["reported_total"]}.\n{est["additional"]}')
    notas = '\n\n'.join(f'[{s}] {n}\nProcedencia: {p}' for s, n, p in c.execute('select severity,note,provenance from quality_notes order by case severity when "critical" then 0 when "high" then 1 else 2 end'))
    webs = '\n\n'.join(f'{t}\n{u}\n{d}' for t, u, d in c.execute('select title,url,description from web_sources order by title'))
    bib.append(dict(titulo='Fórmulas verificadas (Maestro)', area='matematico', fuente=FUENTE, secciones=fsecs))
    bib.append(dict(titulo='Estructura vigente, advertencias y fuentes (Maestro)', area='extra', fuente=FUENTE, secciones=[
        dict(titulo='Estructura vigente del EXANI-III', texto=t_est, fuente='exam_structure'),
        dict(titulo='Advertencias de calidad del material', texto=notas, fuente='quality_notes'),
        dict(titulo='Fuentes externas consultadas', texto=webs, fuente='web_sources')]))
    save('biblioteca', bib)
    print('biblioteca', [d['titulo'][:30] for d in bib])


VISUAL = re.compile(r'\b(figura|figuras|gráfic[oa]s?|cuadro|tabla|dibujo|imagen|diagrama|siguiente\s+(?:serie|secuencia)\s+de\s+figuras)\b|negrita|subrayad', re.I)


# revisados a mano: dependen de una figura (46, 49, 51, 53, 55), de un símbolo perdido (11, 44) o de una marca ajena (25)
SIN_TEXTO = {11, 25, 44, 46, 49, 51, 53, 55}


def paa():
    pages = [limpio(t) for (t,) in c.execute("select text from pages where document_id='razonamiento_matematico_paa' order by page_number")]
    claves = {int(n): l for n, l in re.findall(r'(?<![\w])(\d{1,3})\.\s*([A-E])(?![\w])', pages[-1])}
    txt = '\n'.join(pages[:-1])  # la última página es solo la tabla de claves
    # la tabla de claves empieza donde la numeración deja de llevar opciones: se toman solo bloques con (A)...(E)
    starts, pos = [], 0
    for n in range(1, 101):
        m = re.compile(r'(?:^|\n)\s*%d\s*\.\s*' % n).search(txt, pos)
        if not m:
            break
        starts.append((n, m.start(), m.end())); pos = m.end()
    bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
    bank = [q for q in load('preguntas') if not q['id'].startswith('paa-')]
    new, omit = [], {}
    for i, (n, s, e) in enumerate(starts):
        cuerpo = txt[e:(starts[i + 1][1] if i + 1 < len(starts) else len(txt))]
        partes = re.split(r'\s\(([A-E])\)\s*', ' ' + cuerpo)
        crudo = partes[0]
        stem = ' '.join(partes[0].split())
        ops = {partes[k]: ' '.join(partes[k + 1].split()) for k in range(1, len(partes) - 1, 2)}
        if sorted(ops) != list('ABCDE') or any(not o for o in ops.values()):
            omit.setdefault('opciones no son texto A-E', []).append(n); continue
        if re.search(r'[ 	]{3,}|[√∑∫]', crudo) or not re.search(r'[?:.]\s*$', stem):
            omit.setdefault('ecuación del enunciado no es texto', []).append(n); continue
        if n in SIN_TEXTO:
            omit.setdefault('figura o símbolos que el PDF no conserva como texto', []).append(n); continue
        if n not in claves or VISUAL.search(stem) or len(set(ops.values())) < 5 or not stem:
            omit.setdefault('sin clave o depende de figura/tabla', []).append(n); continue
        new.append(dict(id=f'paa-{n:03d}', area='matematico', subarea='Comprensión de lo matemático', tema='Práctica mixta (PAA)', enunciado=stem,
                        opciones=ops, clave=claves[n], explicacion='Sin explicación en el PDF; clave tomada de la tabla de respuestas del documento.',
                        fuente=f'EXAMENLOGICOMATEMATICASEXANIIII.pdf, reactivo {n} (práctica de razonamiento matemático rotulada PAA; no es guía oficial de estructura)',
                        origen='material', dificultad='intermedia'))
    save('preguntas', bank + new, indent=1)
    print('omitidas nums', omit)
    print('PAA importadas', len(new), 'omitidas', {k: len(v) for k, v in omit.items()}, 'claves leídas', len(claves))


main()
