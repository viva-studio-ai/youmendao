"""寿星历 sxtwl 算出来的中气原始时刻（没进位到分钟）跟 JPL Horizons 差几秒。要连外网，要装 sxtwl。
正数是比 JPL 晚，负数是比 JPL 早。每五年取全年十二个。用法：python -B 中气秒差.py"""
import sxtwl,datetime,urllib.request,urllib.parse
L=[]
for y in range(1900,2101,5):
    d=datetime.date(y,1,1)
    while d.year==y:
        o=sxtwl.fromSolar(d.year,d.month,d.day)
        if o.hasJieQi() and o.getJieQi()%2==0: L.append((y,o.getJieQi()//2,o.getJieQiJD()))
        d+=datetime.timedelta(days=1)
R={}
for k in range(0,len(L),60):
    p=L[k:k+60]
    q=urllib.parse.urlencode(dict(format='text',COMMAND="'10'",CENTER="'500@399'",EPHEM_TYPE="'OBSERVER'",QUANTITIES="'31'",OBJ_DATA="'NO'",CSV_FORMAT="'YES'",TLIST=' '.join('%.7f'%(j-8/24) for _,_,j in p)))
    t=urllib.request.urlopen('https://ssd.jpl.nasa.gov/api/horizons.api?'+q,timeout=50).read().decode()
    rows=t.split('$$SOE')[1].split('$$EOE')[0].strip().split('\n'); assert len(rows)==len(p)
    for (y,i,j),r in zip(p,rows):
        lon=float(r.split(',')[3]); R.setdefault(y,[]).append(((lon-(270+30*i)+540)%360-180)/360*365.2422*86400)
for a,b in ((1900,2025),(2030,2050),(2055,2100)):
    v=[x for y in R if a<=y<=b for x in R[y]]; print(a,b,len(v),'秒 最小%.1f 最大%.1f'%(min(v),max(v)))
print({y:(round(min(v)),round(max(v))) for y,v in R.items()})
