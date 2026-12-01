"""Etiqueta cada pregunta con la lección (tema del Maestro) a la que pertenece: campo `leccion` = título de la lección.
Es una clasificación por palabras clave del subtema, el enunciado y las opciones; solo asigna cuando hay una pista clara
y deja sin etiqueta lo ambiguo. Idempotente: vuelve a calcular todo. Uso: python -I tools/tag_lecciones.py"""
import json, os, re, sys, unicodedata
sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bank_p = os.path.join(ROOT, 'data', 'preguntas.json')
lec = json.load(open(os.path.join(ROOT, 'data', 'lecciones.json'), encoding='utf-8'))
TITULO = {}
for v in lec.values():
    for p in v.get('profundizacion', []):
        m = re.search(r'MAESTRO[^,]*, tema (\d+)', p['fuente'])
        if m:
            TITULO[int(m.group(1))] = p['titulo']


def norm(s):
    s = unicodedata.normalize('NFKD', (s or '').lower())
    return ''.join(c for c in s if not unicodedata.combining(c))


# (id de lección, regex). Se prueban en orden: primero lo más específico.
MAT = [
    (22, r'varianza|desviacion estandar'), (57, r'cuartil|percentil'), (24, r'probabilidad condicional|dado que|sin reemplazo|independientes'),
    (56, r'atuendos|rutas diferentes|carreteras|permutacion|combinacion|factorial|de cuantas (maneras|formas)|principio multiplicativo|comite|se pueden ordenar'),
    (23, r'probabilidad|al azar|dado|moneda|urna|esferas|evento'), (20, r'conjunto|interseccion|union de|diagrama de venn|ambos aparatos|tienen ambos|solo uno|\|a\||de morgan|complemento|∪|∩'),
    (21, r'media|promedio|mediana|\bmoda\b|rango|calificaciones'), (19, r'\bsen\b|\bcos\b|\btan\b|seno|coseno|tangente|trigonometr|angulo de elevacion'),
    (15, r'pitagoras|hipotenusa|cateto|triangulo rectangulo'), (55, r'semejan|teorema de tales|escala'),
    (17, r'circunferencia|circulo|radio|diametro|sector circular'), (18, r'volumen|prisma|cilindro|esfera|piramide|cono\b|capacidad'),
    (13, r'pendiente|distancia entre|coordenadas|plano cartesiano|punto medio|recta|y = ?\d*x'),
    (53, r'velocidad en t|x\(t\)|derivada|f\'\(|razon de cambio'), (54, r'integral|area bajo|∫'), (63, r'punto critico|maximo|minimo'), (64, r'area entre curvas'),
    (61, r'cuadratica|discriminante|x2|x\^2'), (11, r'sistema|dos ecuaciones'), (9, r'factoriz|producto notable|binomio|trinomio'),
    (62, r'desigualdad|intervalo'),
    (12, r'secuencia|sucesion|termino general|numero que falta|numeros que faltan|siguiente numero|serie de numeros|patron'),
    (5, r'divisib|primo|mcd|mcm|maximo comun|minimo comun|multiplo|divisor|cada \d+ dias|a la vez'),
    (4, r'porcent|%|descuento|aumento|incremento|interes|iva|rebaja'),
    (3, r'tardan|le tomara|razon|proporcion|regla de tres|velocidad|en \d+ (horas|dias)|trabajadores|carpinteros|por cada|rinde'),
    (7, r'raiz|radical|√|∛'), (6, r'potencia|exponente|elevado|al cubo|al cuadrado'),
    (2, r'fraccion|\d+/\d+|numerador|denominador|tercera parte|cuarta parte|quinta parte'),
    (16, r'perimetro|area|rectangulo|cuadrado|triangulo|trapecio|rombo|losetas|cercar|terreno'),
    (14, r'angulo|paralelas|poligono|pentagono|hexagono'),
    (10, r'ecuacion|despej|incognita|valor de x|numero desconocido|consecutivos|la suma de|la diferencia|el valor de'),
    (8, r'expresion algebraica|propiedad distributiva|termino semejante|expresion verbal'),
    (1, r'jerarquia|operaciones combinadas|entero|negativo|resultado de la operacion'),
]
MATERIA = {  # lecciones permitidas según el tema oficial de la pregunta (las «Práctica mixta» admiten todas)
    'Aritmética': {1, 2, 3, 4, 5}, 'Álgebra': set(range(6, 13)) | {61, 62}, 'Geometría': {14, 15, 16, 17, 18, 55}, 'Trigonometría': {19},
    'Geometría analítica y funciones': {13}, 'Conjuntos y conteo': {20, 56}, 'Probabilidad y estadística': {21, 22, 23, 24, 57},
    'Cálculo': {53, 54, 63, 64}, 'Sentido numérico': set(range(1, 13)),
}
MET = [
    (43, r'tamano de (la )?muestra|margen de error|nivel de confianza|saturacion'), (41, r'transversal|longitudinal|cohorte|casos y controles|caso-control'),
    (40, r'cuasiexperiment|no experimental|experimento|disenos? (experimental|de la investigacion)|tipos de diseno'),
    (39, r'alcance|exploratori|descriptiv[oa] |correlacional|explicativ'), (45, r'validez|confiabilidad|consistencia interna|cronbach|triangulacion'),
    (48, r'etic|consentimiento|confidencial|anonimato|plagio|datos personales'),
    (47, r'codific|categorias de|analisis de contenido|analisis tematico|cualitativ[oa] .*(dato|analisis)|axial'),
    (49, r'\bcitas?\b|referencias|apa\b|revision de la literatura|estado del arte|redaccion cientifica'),
    (44, r'cuestionario|entrevista|observacion|escala|likert|instrumento|encuesta|tecnicas de recoleccion'),
    (42, r'muestreo|poblacion|muestra|probabilistic|aleatori|estratific|conglomerado'),
    (37, r'marco teorico|hipotesis|variable|indicador|operacionaliz'), (36, r'problema de investigacion|pregunta de investigacion|objetivo|justificacion|planteamiento|elementos del problema'),
    (35, r'paradigma|positiv|interpretativ|sociocritic|dialectic|racionalismo'),
    (34, r'epistemolog|ontolog|axiolog|conocimiento|ciencia|cientific|fuentes de informacion|investigacion (basica|aplicada)|inductiv|deductiv'),
    (38, r'enfoque|cuantitativ.*cualitativ|mixto'), (46, r'media|mediana|\bmoda\b|desviacion|tendencia central|dispersion|correlacion|tabla|porcentaje|estadistic|valor p'),
]
LEC = [(30, r'argument|evidencia|falacia|tesis|premisa|refuta'), (29, r'proposito|intencion|postura|actitud|tono|el autor busca|pretende'),
       (27, r'idea principal|tema central|titulo|estructura del texto|resumen|mejor resume'), (28, r'segun el texto|se infiere|inferir|conclu|explicit|se desprende|implicit')]
RED = [(33, r'ortograf|acent|tilde|puntuacion|coma|signos|se escribe|escritura correcta'), (32, r'conector|cohesion|coheren|enlace|transicion|parrafo|ademas|sin embargo'),
       (60, r'redundan|economia|precision|orden logico|ordenar|oracion mas clara|sintesis|ordene')]
EXTRA = [(26, r'sinonimo|antonimo|significado|matiz'), (59, r'complet|oracion|espacio'), (58, r'analog|relacion|codigo|mensaje|es a '),
         (25, r'serie|secuencia|figura|patron|alfanumeric|numeric')]
DEF = {'Identificación de información': 28, 'Interpretación': 28, 'Evaluación de la forma y el contenido': 30, 'Comunicativa': 32,
       'Gramatical y semántica': 31, 'Ortográfica': 33, 'Vocabulario': 26, 'Pensamiento analítico': 25, 'Habilidad cognitiva': 25}


def primero(reglas, texto, permitidas=None):
    for i, rx in reglas:
        if (permitidas is None or i in permitidas) and re.search(rx, texto):
            return i
    return None


def clasificar(q):
    texto = norm(' '.join([q.get('subtema') or '', q['enunciado'], q.get('contexto') or '', ' '.join(q['opciones'].values())]))
    sub = norm(q.get('subtema') or '')
    a, t = q['area'], q['tema']
    if a == 'matematico':
        return primero(MAT, norm(q['enunciado']), None if t.startswith('Práctica mixta') else MATERIA.get(t)) or primero(MAT, texto, None if t.startswith('Práctica mixta') else MATERIA.get(t))
    if a == 'metodologia':
        return primero(MET, sub) or primero(MET, norm(q['enunciado'])) or primero(MET, texto)
    if a == 'lectora':
        return primero(LEC, norm(q['enunciado'])) or DEF.get(t)
    if a == 'redaccion':
        return primero(RED, norm(q['enunciado'])) or DEF.get(t)
    if a == 'ingles':
        return 52 if re.search(r'closest in meaning|vocabulary|synonym|most nearly means|meaning of', texto) else (50 if t.startswith('Leer') else 51)
    if a == 'extra':
        if t == 'Ciencias naturales (PAEP)':
            return None
        return primero(EXTRA, norm(q['enunciado'])) or DEF.get(t)
    return None


def main():
    bank = json.load(open(bank_p, encoding='utf-8'))
    cuenta = {}
    for q in bank:
        if q['id'].startswith('mae-'):
            continue  # ya traen su lección del Maestro
        i = clasificar(q)
        q.pop('leccion', None)
        if i:
            q['leccion'] = TITULO[i]
            cuenta[i] = cuenta.get(i, 0) + 1
    json.dump(bank, open(bank_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    sin = {}
    for q in bank:
        if 'leccion' not in q and q['area'] in ('metodologia', 'matematico', 'lectora', 'redaccion', 'ingles'):
            sin[q['area']] = sin.get(q['area'], 0) + 1
    for i in sorted(TITULO):
        print(i, cuenta.get(i, 0), TITULO[i][:60])
    print('sin etiqueta por área:', sin)


main()
