"""Convierte el CSV exportado de Hevy en un JSON por sesión para la app Entreno.

Uso: python3 importar_hevy.py workout_data.csv carpeta_salida/

Escribe un archivo <id>.json por sesión en carpeta_salida/ y la lista de ids en
carpeta_salida/import-ids.json. No toca la base de datos de la app.
"""
import csv, json, sys, os, collections

MES = {'ene': 1, 'feb': 2, 'mar': 3, 'abr': 4, 'may': 5, 'jun': 6, 'jul': 7, 'ago': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dic': 12}
MAP = {
    "Mariposa (Pec Deck)": "Mariposa (pec deck)",
    "Press de Banca Inclinado (Mancuerna)": "Press inclinado con mancuernas (c/u)",
    "Press de Pecho (Máquina)": "Press de pecho (máquina)",
    "Jalón al Pecho (Cable)": "Jalón al pecho (polea)",
    "Remo Sentado (Máquina)": "Remo sentado (máquina)",
    "Elevación Lateral (Mancuerna)": "Elevación lateral con mancuerna (c/u)",
    "Elevación Lateral (Cable)": "Elevación lateral en polea",
    "Extensión de Tríceps a un Brazo (Cable)": "Extensión de tríceps a un brazo (polea)",
    "Extensión de tríceps por encima de la cabeza (cable)": "Extensión de tríceps sobre la cabeza (polea)",
    "Curl predicador (barra)": "Curl predicador (barra)",
    "Curl Martillo (Cable)": "Curl martillo en polea",
    "Press de Banca Inclinado (Máquina Smith)": "Press inclinado en Smith",
    "Jalón al Pecho - Agarre Cerrado (Cable)": "Jalón al pecho agarre cerrado",
    "Extensión de Pierna": "Extensión de pierna",
    "Curl de Piernas Acostado (Máquina)": "Curl de piernas acostado",
    "Press de Piernas": "Press de piernas",
    "Abducción de Cadera (Máquina)": "Abducción de cadera (máquina)",
    "Remo Inclinado con Apoyo de Pecho (Mancuerna)": "Remo con apoyo de pecho (mancuernas, c/u)",
    "Vuelos Posteriores (Cable)": "Vuelos posteriores (polea)",
    "Vuelos Posteriores (Máquina)": "Vuelos posteriores (máquina)",
    "Empuje de Cadera (Máquina)": "Empuje de cadera (máquina)",
    "Elevación de Gemelos Sentado": "Elevación de gemelos sentado",
}
TIPOS = {'warmup': 'calentamiento', 'failure': 'fallo', 'dropset': 'drop'}
# Desde esta fecha Hevy anotaba el peso de las mancuernas como el total de las dos.
CORTE_MANCUERNA = '2026-10-15'
UMBRAL_MANCUERNA = 40


def dt(s):
    """'12 dic 2026, 18:30' -> ('2026-12-12', '18:30')"""
    d, m, rest = s.split(' ', 2)
    y, hm = rest.split(', ')
    return f"{y}-{MES[m]:02d}-{int(d):02d}", hm


def num(x):
    if x == '':
        return None
    f = float(x)
    return int(f) if f == int(f) else f


def es_mancuerna(nombre):
    # Hevy no siempre usa '(Mancuerna)': también hay 'Remo con Mancuerna' o '(mancuerna)'.
    return 'mancuerna' in nombre.lower()


def rir_desde_rpe(rpe):
    if rpe is None:
        return None
    # Redondeo hacia arriba en .5 (round() de Python redondea al par: 9,5 daba RIR 0 y 7,5 daba 2).
    return max(0, int(10 - rpe + 0.5))


def gym(t):
    t = t.lower()
    if 'prieto' in t: return 'Prieto Norte'
    if 'barrio ingl' in t: return 'Barrio Inglés'
    if 'smartfit' in t: return 'Smartfit Centro'
    return ''


def convertir(rows):
    """Filas del CSV de Hevy -> lista de (id, sesión)."""
    S = collections.OrderedDict()
    for r in rows:
        k = r['start_time']
        if k not in S:
            f, hm = dt(k)
            f2, hm2 = dt(r['end_time']) if r['end_time'] else (f, hm)
            S[k] = {'fecha': f, 'inicio': f + 'T' + hm, 'fin': f2 + 'T' + hm2, 'titulo': r['title'], 'notas': r['description'],
                    'origen': 'hevy', 'estado': 'terminada', 'rutina': None, 'gimnasio': '', 'ejercicios': []}
        s = S[k]
        name = r['exercise_title']
        nn = MAP.get(name, name)
        ex = next((e for e in s['ejercicios'] if e['hevy'] == name), None)
        if not ex:
            ex = {'nombre': nn, 'hevy': name, 'variante': '', 'notas': r['exercise_notes'], 'series': []}
            s['ejercicios'].append(ex)
        kg = num(r['weight_kg'])
        nota = None
        if kg is not None and es_mancuerna(name) and s['fecha'] >= CORTE_MANCUERNA and kg >= UMBRAL_MANCUERNA:
            nota = f'Hevy anotó {kg} kg (total); se guarda por mancuerna'
            kg = kg / 2
        st = {'kg': kg, 'reps': num(r['reps']), 'rir': rir_desde_rpe(num(r['rpe'])), 'tipo': TIPOS.get(r['set_type'], 'normal')}
        if r['duration_seconds']: st['seg'] = num(r['duration_seconds'])
        if r['distance_km']: st['km'] = num(r['distance_km'])
        if nota: st['nota'] = nota
        ex['series'].append(st)
    for s in S.values():
        s['gimnasio'] = gym(s['titulo'] + ' ' + s['notas'])
        for e in s['ejercicios']:
            g = gym(e['notas'])
            if g and not s['gimnasio']:
                s['gimnasio'] = g
    out, ids = [], []
    for s in S.values():
        for e in s['ejercicios']:
            e.pop('hevy')
        i = 'hevy-' + s['inicio'].replace('-', '').replace(':', '').replace('T', '-')
        while i in ids:
            i += 'b'
        ids.append(i)
        out.append((i, s))
    return out


def main(csv_path, out_dir):
    with open(csv_path, encoding='utf-8') as fh:
        sesiones = convertir(list(csv.DictReader(fh)))
    total = 0
    for i, s in sesiones:
        p = os.path.join(out_dir, i + '.json')
        with open(p, 'w', encoding='utf-8') as fh:
            json.dump(s, fh, ensure_ascii=False)
        total += os.path.getsize(p)
    with open(os.path.join(out_dir, 'import-ids.json'), 'w', encoding='utf-8') as fh:
        json.dump([i for i, _ in sesiones], fh)
    print(len(sesiones), total)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Uso: python3 importar_hevy.py workout_data.csv carpeta_salida/')
    main(sys.argv[1], sys.argv[2])
