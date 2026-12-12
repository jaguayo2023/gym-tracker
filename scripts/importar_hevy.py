import csv,json,sys,os,re,collections
MES={'ene':1,'feb':2,'mar':3,'abr':4,'may':5,'jun':6,'jul':7,'ago':8,'sep':9,'oct':10,'nov':11,'dic':12}
MAP={
"Mariposa (Pec Deck)":"Mariposa (pec deck)",
"Press de Banca Inclinado (Mancuerna)":"Press inclinado con mancuernas (c/u)",
"Press de Pecho (Máquina)":"Press de pecho (máquina)",
"Jalón al Pecho (Cable)":"Jalón al pecho (polea)",
"Remo Sentado (Máquina)":"Remo sentado (máquina)",
"Elevación Lateral (Mancuerna)":"Elevación lateral con mancuerna (c/u)",
"Elevación Lateral (Cable)":"Elevación lateral en polea",
"Extensión de Tríceps a un Brazo (Cable)":"Extensión de tríceps a un brazo (polea)",
"Extensión de tríceps por encima de la cabeza (cable)":"Extensión de tríceps sobre la cabeza (polea)",
"Curl predicador (barra)":"Curl predicador (barra)",
"Curl Martillo (Cable)":"Curl martillo en polea",
"Press de Banca Inclinado (Máquina Smith)":"Press inclinado en Smith",
"Jalón al Pecho - Agarre Cerrado (Cable)":"Jalón al pecho agarre cerrado",
"Extensión de Pierna":"Extensión de pierna",
"Curl de Piernas Acostado (Máquina)":"Curl de piernas acostado",
"Press de Piernas":"Press de piernas",
"Abducción de Cadera (Máquina)":"Abducción de cadera (máquina)",
"Remo Inclinado con Apoyo de Pecho (Mancuerna)":"Remo con apoyo de pecho (mancuernas, c/u)",
"Vuelos Posteriores (Cable)":"Vuelos posteriores (polea)",
"Vuelos Posteriores (Máquina)":"Vuelos posteriores (máquina)",
"Empuje de Cadera (Máquina)":"Empuje de cadera (máquina)",
"Elevación de Gemelos Sentado":"Elevación de gemelos sentado",
}
def dt(s):
    d,m,rest=s.split(' ',2); y,hm=rest.split(', ')
    return f"{y}-{MES[m]:02d}-{int(d):02d}", hm
def num(x):
    if x=='' : return None
    f=float(x); return int(f) if f==int(f) else f
rows=list(csv.DictReader(open(sys.argv[1],encoding='utf-8')))
S=collections.OrderedDict()
for r in rows:
    k=r['start_time']
    if k not in S:
        f,hm=dt(k); f2,hm2=dt(r['end_time']) if r['end_time'] else (f,hm)
        S[k]={'fecha':f,'inicio':f+'T'+hm,'fin':f2+'T'+hm2,'titulo':r['title'],'notas':r['description'],'origen':'hevy','estado':'terminada','rutina':None,'gimnasio':'','ejercicios':[]}
    s=S[k]; name=r['exercise_title']; nn=MAP.get(name,name)
    ex=next((e for e in s['ejercicios'] if e['hevy']==name),None)
    if not ex:
        ex={'nombre':nn,'hevy':name,'variante':'','notas':r['exercise_notes'],'series':[]}; s['ejercicios'].append(ex)
    kg=num(r['weight_kg']); nota=None
    if kg is not None and '(Mancuerna)' in name and s['fecha']>='2026-10-15' and kg>=40:
        nota=f'Hevy anotó {kg} kg (total); se guarda por mancuerna'; kg=kg/2
    rpe=num(r['rpe'])
    st={'kg':kg,'reps':num(r['reps']),'rir':(None if rpe is None else max(0,round(10-rpe))),'tipo':{'warmup':'calentamiento','failure':'fallo','dropset':'drop'}.get(r['set_type'],'normal')}
    if r['duration_seconds']: st['seg']=num(r['duration_seconds'])
    if r['distance_km']: st['km']=num(r['distance_km'])
    if nota: st['nota']=nota
    ex['series'].append(st)
def gym(t):
    t=t.lower()
    if 'prieto' in t: return 'Prieto Norte'
    if 'barrio ingl' in t: return 'Barrio Inglés'
    if 'smartfit' in t: return 'Smartfit Centro'
    return ''
for s in S.values():
    s['gimnasio']=gym(s['titulo']+' '+s['notas'])
    for e in s['ejercicios']:
        g=gym(e['notas'])
        if g and not s['gimnasio']: s['gimnasio']=g
out=sys.argv[2]; n=0; ids=[]
for s in S.values():
    for e in s['ejercicios']: e.pop('hevy')
    i='hevy-'+s['inicio'].replace('-','').replace(':','').replace('T','-')
    while i in ids: i+='b'
    ids.append(i)
    json.dump(s,open(os.path.join(out,i+'.json'),'w'),ensure_ascii=False)
print(len(ids), sum(os.path.getsize(os.path.join(out,i+'.json')) for i in ids))
json.dump(ids,open('/home/user/import-ids.json','w'))
