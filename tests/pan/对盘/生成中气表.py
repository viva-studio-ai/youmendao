"""生成 src/pan/zhongqi.js：1900 到 2100 年每个中气的北京时间，精确到分钟。
用法：python 生成中气表.py 输出文件
时刻取自寿星历 sxtwl（BSD-3-Clause），再用 PyEphem 独立算一遍太阳黄经核对。"""
import sys, math, datetime
import sxtwl, ephem

EPOCH = datetime.datetime(1900, 1, 1)
rows = []
day = datetime.date(1899, 12, 1)
while day <= datetime.date(2101, 2, 28):
    o = sxtwl.fromSolar(day.year, day.month, day.day)
    if o.hasJieQi() and o.getJieQi() % 2 == 0:
        jd = o.getJieQiJD()
        # 从前一刻起往后找，取第一个已经交气的整分钟
        t = datetime.datetime(day.year, day.month, day.day) - datetime.timedelta(minutes=2)
        base = sxtwl.toJD(sxtwl.Time(t.year, t.month, t.day, t.hour, t.minute, 0))
        t += datetime.timedelta(minutes=max(0, math.floor((jd - base) * 1440) - 2))
        while sxtwl.toJD(sxtwl.Time(t.year, t.month, t.day, t.hour, t.minute, 0)) < jd:
            t += datetime.timedelta(minutes=1)
        rows.append((o.getJieQi() // 2, t))
    day += datetime.timedelta(days=1)
assert all((b[0] - a[0]) % 12 == 1 for a, b in zip(rows, rows[1:])), "中气有缺漏"

worst = 0
for k, t in rows:
    s = ephem.Sun(ephem.Date(t - datetime.timedelta(hours=8)))
    lon = math.degrees(ephem.Ecliptic(ephem.Equatorial(s.g_ra, s.g_dec, epoch=ephem.Date(t - datetime.timedelta(hours=8)))).lon)
    d = (lon - (270 + 30 * k) + 180) % 360 - 180
    worst = max(worst, abs(d) / 360 * 365.2422 * 1440)
print(f"{len(rows)} 个中气，{rows[0][1]} 到 {rows[-1][1]}；与 PyEphem 最多差 {worst:.2f} 分钟", file=sys.stderr)

mins = [int((t - EPOCH).total_seconds()) // 60 for _, t in rows]
D = "0123456789abcdefghijklmnopqrstuvwxyz"
def b36(n):
    assert 0 <= n < 36 ** 3
    return D[n // 1296] + D[n // 36 % 36] + D[n % 36]
s = "".join(b36(b - a - 42000) for a, b in zip(mins, mins[1:]))
lines = [s[i:i + 120] for i in range(0, len(s), 120)]
with open(sys.argv[1], "w", encoding="utf-8") as f:
    f.write("// 自动生成，不要手改。生成办法见 tests/pan/对盘/生成中气表.py\n")
    f.write("// 每个中气的北京时间（从 1900-01-01 00:00 起的分钟数），第一个是 1899 年冬至。\n")
    f.write("// 每三个字符是一个三十六进制数，加 42000 就是和上一个中气隔的分钟数。\n")
    f.write(f"const PACKED =\n" + " +\n".join(f"  '{x}'" for x in lines) + ";\n\n")
    f.write(f"export const ZHONG_QI = [{mins[0]}];\n")
    f.write("for (let i = 0; i < PACKED.length; i += 3) ZHONG_QI.push(ZHONG_QI.at(-1) + 42000 + parseInt(PACKED.slice(i, i + 3), 36));\n")
