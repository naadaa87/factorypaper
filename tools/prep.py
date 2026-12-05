# -*- coding: utf-8 -*-
"""공장백서 데이터 준비 스크립트.

원본: 공장백서_전국공장정보_최종본.xlsx 에서 뽑은 중간 파일(data/raw/*.json, registry.jsonl)
산출: data/agg.json (페이지 생성용 집계), public/data/... (공장 상세 조각, 검색 색인)

전화번호·성별 종업원 수 등 개인 연락 정보는 공개 산출물에 넣지 않는다.
"""
import json, os, re, sys, collections, statistics, datetime, shutil, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.environ.get('FP_RAW', '/home/claude/data')
PUB = os.path.join(ROOT, 'public')
CHUNK = 200

# ---------------------------------------------------------------- romanize
CHO = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h']
JUNG = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i']
JONG = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t']

def roman(s):
    """국어의 로마자 표기법 간이판 (비음화·유음화 일부 반영: 종로→jongno, 강릉→gangneung, 신라→silla)."""
    syl = []
    for ch in s:
        c = ord(ch)
        if 0xAC00 <= c <= 0xD7A3:
            c -= 0xAC00
            syl.append([CHO[c // 588], JUNG[(c % 588) // 28], JONG[c % 28]])
        else:
            syl.append(ch)
    for i in range(1, len(syl)):
        a, b = syl[i - 1], syl[i]
        if not (isinstance(a, list) and isinstance(b, list)):
            continue
        if b[0] == 'r':
            if a[2] in ('ng', 'm'):
                b[0] = 'n'
            elif a[2] == 'k':
                a[2] = 'ng'; b[0] = 'n'
            elif a[2] == 'n':
                a[2] = 'l'; b[0] = 'l'
            elif a[2] == 'l':
                b[0] = 'l'
            elif a[2] == 'p':
                a[2] = 'm'; b[0] = 'n'
        elif b[0] in ('n', 'm'):
            if a[2] == 'k':
                a[2] = 'ng'
            elif a[2] == 'p':
                a[2] = 'm'
            elif a[2] == 't':
                a[2] = 'n'
        elif b[0] == '' and a[2] == 'l':
            b[0] = 'r'; a[2] = ''
    out = []
    for x in syl:
        if isinstance(x, list):
            out.append(''.join(x))
        elif x.isalnum() and x.isascii():
            out.append(x.lower())
        else:
            out.append('-')
    r = ''.join(out)
    return re.sub(r'-+', '-', r).strip('-')

def slug_region(name):
    parts = []
    for tok in name.split():
        m = re.match(r'^(.+?)(시|군|구|읍|면)$', tok)
        if m and len(m.group(1)) >= 1:
            parts.append(roman(m.group(1)) + '-' + roman(m.group(2)))
        else:
            parts.append(roman(tok))
    return '-'.join(parts)

SIDO = [
    ('서울특별시', 'seoul', '서울', 'Seoul', '首尔', 'ソウル'),
    ('부산광역시', 'busan', '부산', 'Busan', '釜山', '釜山'),
    ('대구광역시', 'daegu', '대구', 'Daegu', '大邱', '大邱'),
    ('인천광역시', 'incheon', '인천', 'Incheon', '仁川', '仁川'),
    ('광주광역시', 'gwangju', '광주', 'Gwangju', '光州', '光州'),
    ('대전광역시', 'daejeon', '대전', 'Daejeon', '大田', '大田'),
    ('울산광역시', 'ulsan', '울산', 'Ulsan', '蔚山', '蔚山'),
    ('세종특별자치시', 'sejong', '세종', 'Sejong', '世宗', '世宗'),
    ('경기도', 'gyeonggi', '경기', 'Gyeonggi-do', '京畿道', '京畿道'),
    ('강원특별자치도', 'gangwon', '강원', 'Gangwon', '江原道', '江原道'),
    ('충청북도', 'chungbuk', '충북', 'Chungcheongbuk-do', '忠清北道', '忠清北道'),
    ('충청남도', 'chungnam', '충남', 'Chungcheongnam-do', '忠清南道', '忠清南道'),
    ('전북특별자치도', 'jeonbuk', '전북', 'Jeonbuk', '全北', '全北'),
    ('전라남도', 'jeonnam', '전남', 'Jeollanam-do', '全罗南道', '全羅南道'),
    ('경상북도', 'gyeongbuk', '경북', 'Gyeongsangbuk-do', '庆尚北道', '慶尚北道'),
    ('경상남도', 'gyeongnam', '경남', 'Gyeongsangnam-do', '庆尚南道', '慶尚南道'),
    ('제주특별자치도', 'jeju', '제주', 'Jeju', '济州', '済州'),
]
SIDO_BY = {s[0]: s for s in SIDO}
SHORT2FULL = {s[2]: s[0] for s in SIDO}
SHORT2FULL.update({'강원': '강원특별자치도', '전북': '전북특별자치도', '제주': '제주특별자치도', '세종': '세종특별자치시'})

DIV = {
    '10': '식료품', '11': '음료', '12': '담배', '13': '섬유제품(의복 제외)', '14': '의복·의복 액세서리·모피제품',
    '15': '가죽·가방·신발', '16': '목재·나무제품(가구 제외)', '17': '펄프·종이·종이제품', '18': '인쇄·기록매체 복제',
    '19': '코크스·연탄·석유정제품', '20': '화학물질·화학제품(의약품 제외)', '21': '의료용 물질·의약품',
    '22': '고무·플라스틱제품', '23': '비금속 광물제품', '24': '1차 금속', '25': '금속가공제품(기계·가구 제외)',
    '26': '전자부품·컴퓨터·영상·음향·통신장비', '27': '의료·정밀·광학기기·시계', '28': '전기장비',
    '29': '기타 기계·장비', '30': '자동차·트레일러', '31': '기타 운송장비', '32': '가구', '33': '기타 제품',
}
DIV_SLUG = {
    '10': 'food', '11': 'beverage', '12': 'tobacco', '13': 'textile', '14': 'apparel', '15': 'leather', '16': 'wood',
    '17': 'paper', '18': 'printing', '19': 'petroleum', '20': 'chemical', '21': 'pharma', '22': 'rubber-plastic',
    '23': 'non-metallic-mineral', '24': 'basic-metal', '25': 'fabricated-metal', '26': 'electronics', '27': 'precision',
    '28': 'electrical', '29': 'machinery', '30': 'automotive', '31': 'transport-equipment', '32': 'furniture', '33': 'other-mfg',
}

def num(v):
    try:
        x = float(str(v).replace(',', ''))
        return x if math.isfinite(x) else None
    except Exception:
        return None

def xdate(v):
    x = num(v)
    if not x or x < 1000:
        return None
    try:
        return (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(x))).isoformat()
    except Exception:
        return None

def clean(v, n=None):
    if v is None:
        return ''
    s = re.sub(r'\s+', ' ', str(v)).strip().strip('/').strip()
    if s in ('None', 'nan'):
        return ''
    return s[:n] if n else s

def zoning(v):
    s = clean(v)
    parts = [p.strip() for p in s.split('/') if p.strip()]
    return ' · '.join(parts)

def med(xs):
    xs = [x for x in xs if x and x > 0]
    return round(statistics.median(xs), 1) if xs else None

def load_sheet(name):
    d = json.load(open(os.path.join(RAW, name + '.json')))
    hdr = d['hdr']
    return [{h: r[i] if i < len(r) else None for i, h in enumerate(hdr) if h} for r in d['rows']]

PERSON_RE = re.compile(r'^[가-힣]{2,4}$')

def main():
    hdr = json.load(open(os.path.join(RAW, 'registry_hdr.json')))
    I = {h: i for i, h in enumerate(hdr)}
    rows = [json.loads(l) for l in open(os.path.join(RAW, 'registry.jsonl'))]
    print('registry', len(rows))

    # ksic names
    ksic_rows = load_sheet('ksic')
    kname = {}
    kcnt = collections.Counter()
    for r in ksic_rows:
        code = clean(r.get('대표업종코드'))
        if not re.fullmatch(r'\d{5}', code):
            continue
        n = int(num(r.get('명부 행 수')) or 0)
        if n > kcnt[code]:
            kcnt[code] = n
            kname[code] = clean(r.get('대표 표기'))
    for r in rows:  # fallback names from 업종명
        code = clean(r[I['대표업종']])
        if code and code not in kname:
            nm = re.sub(r'\s*외\s*\d+\s*종$', '', clean(r[I['업종명']]))
            if nm:
                kname[code] = nm

    # regions
    sgg_set = collections.OrderedDict()
    for r in rows:
        sd, sg = clean(r[I['시도명']]), clean(r[I['시군구명']])
        if sd not in SIDO_BY:
            print('unknown sido', sd); continue
        sgg_set.setdefault((sd, sg), 0)
        sgg_set[(sd, sg)] += 1
    sgg_slug = {}
    used = collections.defaultdict(set)
    for (sd, sg) in sgg_set:
        s = slug_region(sg) or 'etc'
        base = s; k = 2
        while s in used[sd]:
            s = f'{base}-{k}'; k += 1
        used[sd].add(s)
        sgg_slug[(sd, sg)] = s

    # group rows per sgg (keep original order)
    per = collections.defaultdict(list)
    for r in rows:
        sd, sg = clean(r[I['시도명']]), clean(r[I['시군구명']])
        if sd in SIDO_BY:
            per[(sd, sg)].append(r)

    # clear outputs
    for d in ('data/f', 'data/fi'):
        p = os.path.join(PUB, d)
        if os.path.exists(p):
            shutil.rmtree(p)

    # aggregate helpers
    def new_agg():
        return {'n': 0, 'plan': 0, 'indiv': 0, 'own': 0, 'rent': 0, 'size': collections.Counter(),
                'div': collections.Counter(), 'code': collections.Counter(), 'zone': collections.Counter(),
                'occ': collections.Counter(), 'est': collections.Counter(), 'complex': collections.Counter(),
                'mfg': [], 'land': [], 'emp': 0, 'year': collections.Counter(), 'sgg': collections.Counter(),
                'sido': collections.Counter(), 'kic': 0, 'new5': 0}

    def add(a, r, sd, sg, mfg, land, emp, code, yr):
        a['n'] += 1
        if clean(r[I['공장구분']]) == '계획입지': a['plan'] += 1
        else: a['indiv'] += 1
        own = clean(r[I['보유구분']])
        if own == '자가': a['own'] += 1
        elif own == '임대': a['rent'] += 1
        a['size'][clean(r[I['공장규모']]) or '미기재'] += 1
        if code:
            a['code'][code] += 1
            a['div'][code[:2]] += 1
        z = zoning(r[I['용도지역']]).split(' · ')
        if z and z[-1]: a['zone'][z[-1]] += 1
        a['occ'][clean(r[I['입주형태']]) or '미기재'] += 1
        a['est'][clean(r[I['설립구분']]) or '미기재'] += 1
        cx = clean(r[I['단지명']])
        if cx: a['complex'][cx] += 1
        if mfg: a['mfg'].append(mfg)
        if land: a['land'].append(land)
        a['emp'] += int(emp or 0)
        if yr: a['year'][yr] += 1
        if yr and yr >= 2021: a['new5'] += 1
        a['sgg'][(sd, sg)] += 1
        a['sido'][sd] += 1
        if clean(r[I['지식산업센터명']]): a['kic'] += 1

    nat = new_agg()
    sido_agg = collections.defaultdict(new_agg)
    sgg_agg = collections.defaultdict(new_agg)
    code_agg = collections.defaultdict(new_agg)
    div_agg = collections.defaultdict(new_agg)
    cx_reg = collections.defaultdict(new_agg)
    samples_sgg = collections.defaultdict(list)
    samples_code = collections.defaultdict(list)
    sitemap_f = []
    noindex_n = 0
    sgg_meta = {}

    for (sd, sg), lst in per.items():
        sds = SIDO_BY[sd][1]; sgs = sgg_slug[(sd, sg)]
        fidx = []
        recs = []
        for idx, r in enumerate(lst):
            name = clean(r[I['회사명']], 80)
            code = clean(r[I['대표업종']])
            if not re.fullmatch(r'\d{5}', code): code = ''
            mfg = num(r[I['제조시설면적']]); land = num(r[I['용지면적']]); bld = num(r[I['건축면적']]); aux = num(r[I['부대시설면적']])
            emp = num(r[I['종업원합계']])
            first = xdate(r[I['최초등록일']]) or xdate(r[I['최초승인일']])
            yr = int(first[:4]) if first else None
            rec = [
                name,                                   # 0 회사명
                clean(r[I['업종명']], 120),             # 1 업종명
                clean(r[I['생산품']], 160),             # 2 생산품
                clean(r[I['공장주소']], 160),           # 3 도로명
                clean(r[I['공장주소_지번']], 160),      # 4 지번
                clean(r[I['공장구분']]),                # 5 입지
                clean(r[I['단지명']], 80),              # 6 단지
                clean(r[I['보유구분']]),                # 7 보유
                mfg, land, bld, aux,                    # 8-11 면적
                code,                                   # 12 대표업종
                clean(r[I['업종코드']], 120),           # 13 업종코드
                clean(r[I['관리기관']], 60),            # 14 관리기관
                clean(r[I['설립구분']]),                # 15 설립
                clean(r[I['입주형태']]),                # 16 입주형태
                first,                                  # 17 최초등록
                clean(r[I['등록구분']]),                # 18 등록구분
                xdate(r[I['등록일']]),                  # 19 등록일
                int(emp) if emp else None,              # 20 종업원 합계
                clean(r[I['원자재']], 120),             # 21 원자재
                clean(r[I['공장규모']]),                # 22 규모
                zoning(r[I['용도지역']]),               # 23 용도지역
                clean(r[I['지목']], 40),                # 24 지목
                clean(r[I['지식산업센터명']], 80),      # 25 지산
                int(num(r[I['필지수']]) or 0) or None,  # 26 필지수
            ]
            recs.append(rec)
            person = bool(PERSON_RE.match(name))
            if person: noindex_n += 1
            fidx.append([name, code, clean(r[I['생산품']], 40), 1 if rec[5] == '계획입지' else 0,
                         {'자가': 1, '임대': 2}.get(rec[7], 0), round(mfg) if mfg else 0, 1 if person else 0])
            url = f'/factory/{sds}/{sgs}/{idx}/'
            if not person:
                sitemap_f.append(url)
            for a in (nat, sido_agg[sd], sgg_agg[(sd, sg)]):
                add(a, r, sd, sg, mfg, land, emp, code, yr)
            if code:
                add(code_agg[code], r, sd, sg, mfg, land, emp, code, yr)
                if code[:2] in DIV:
                    add(div_agg[code[:2]], r, sd, sg, mfg, land, emp, code, yr)
            if rec[6]:
                add(cx_reg[(sd, rec[6])], r, sd, sg, mfg, land, emp, code, yr)
            if not person and mfg:
                samples_sgg[(sd, sg)].append((mfg, idx, name, code, rec[2][:40]))
                if code:
                    samples_code[code].append((mfg, sds, sgs, idx, name, sg, sd))
        # write chunks
        d = os.path.join(PUB, 'data', 'f', sds, sgs)
        os.makedirs(d, exist_ok=True)
        for k in range(0, len(recs), CHUNK):
            with open(os.path.join(d, f'{k // CHUNK}.json'), 'w') as fp:
                json.dump(recs[k:k + CHUNK], fp, ensure_ascii=False, separators=(',', ':'))
        d2 = os.path.join(PUB, 'data', 'fi', sds)
        os.makedirs(d2, exist_ok=True)
        with open(os.path.join(d2, f'{sgs}.json'), 'w') as fp:
            json.dump(fidx, fp, ensure_ascii=False, separators=(',', ':'))
        sgg_meta[(sd, sg)] = {'sido': sd, 'sgg': sg, 'sido_slug': sds, 'slug': sgs, 'n': len(recs)}

    def fin(a, top=12):
        return {
            'n': a['n'], 'plan': a['plan'], 'indiv': a['indiv'], 'own': a['own'], 'rent': a['rent'],
            'size': a['size'].most_common(), 'div': a['div'].most_common(top), 'code': a['code'].most_common(top),
            'zone': a['zone'].most_common(8), 'occ': a['occ'].most_common(8), 'est': a['est'].most_common(8),
            'complex': a['complex'].most_common(top), 'mfg_med': med(a['mfg']), 'land_med': med(a['land']),
            'emp': a['emp'], 'new5': a['new5'], 'kic': a['kic'],
            'years': sorted(((y, c) for y, c in a['year'].items() if 1970 <= y <= 2026)),
            'sgg': [[sd, sg, c] for (sd, sg), c in a['sgg'].most_common(top)],
            'sido': a['sido'].most_common(),
            'mfg_band': band(a['mfg']),
        }

    def band(xs):
        b = [0] * 6  # <100, 100-330, 330-660, 660-1650, 1650-3300, 3300+
        for x in xs:
            if x < 100: b[0] += 1
            elif x < 330: b[1] += 1
            elif x < 660: b[2] += 1
            elif x < 1650: b[3] += 1
            elif x < 3300: b[4] += 1
            else: b[5] += 1
        return b

    # official tables
    sido_off = {clean(r.get('시도')): r for r in load_sheet('sido') if clean(r.get('시도')) in SIDO_BY}
    sgg_off = {(clean(r.get('시도')), clean(r.get('시군구'))): r for r in load_sheet('sgg_official')}

    # official industrial complexes
    complexes = []
    for r in load_sheet('complex'):
        sd = SHORT2FULL.get(clean(r.get('시도(원문)')))
        if not sd or not clean(r.get('단지명')):
            continue
        complexes.append({
            'id': int(num(r.get('원본 행')) or 0), 'sido': sd, 'sido_slug': SIDO_BY[sd][1], 'sgg': clean(r.get('시군(원문)')),
            'name': clean(r.get('단지명')), 'type': clean(r.get('단지 유형')), 'status': clean(r.get('조성 상태')),
            'tenants': num(r.get('입주업체(개사)')), 'running': num(r.get('가동업체(개사)')),
            'area': num(r.get('지정면적(천㎡)')), 'manage': num(r.get('관리면적(천㎡)')),
            'ind_all': num(r.get('산업시설 전체(천㎡)')), 'ind_target': num(r.get('산업시설 분양대상(천㎡)')),
            'ind_sold': num(r.get('산업시설 분양(천㎡)')), 'ind_unsold': num(r.get('산업시설 미분양(천㎡)')),
            'rate': num(r.get('산업시설 분양률(%)')), 'split': clean(r.get('시도 분할 집계')),
        })
    TYPEFULL = {'국가': '국가산업단지', '일반': '일반산업단지', '농공': '농공단지', '도시첨단': '도시첨단산업단지'}
    # link registry complexes
    def norm(s):
        s = re.sub(r'\s+', '', s or '')
        s = re.sub(r'(국가산업단지|일반산업단지|도시첨단산업단지|첨단산업단지|농공단지|산업단지|산단|단지)$', '', s)
        return s
    reg_by_sido = collections.defaultdict(list)
    for (sd, nm), a in cx_reg.items():
        reg_by_sido[sd].append((norm(nm), nm, a))
    linked = 0
    seen_ids = set()
    for c in complexes:
        cid = c['id']
        while cid in seen_ids: cid += 100000
        c['id'] = cid; seen_ids.add(cid)
        c['type_full'] = TYPEFULL.get(c['type'], c['type'])
        nn = norm(c['name'])
        best = None
        for rn, nm, a in reg_by_sido[c['sido']]:
            if rn and nn and (rn == nn or (len(nn) >= 2 and nn in rn) or (len(rn) >= 2 and rn in nn)):
                if not best or a['n'] > best[1]['n']:
                    best = (nm, a)
        if best:
            linked += 1
            a = best[1]
            c['reg'] = {'name': best[0], 'n': a['n'], 'code': a['code'].most_common(8), 'div': a['div'].most_common(6),
                        'own': a['own'], 'rent': a['rent'], 'mfg_med': med(a['mfg']), 'sgg': [[sd, sg, k] for (sd, sg), k in a['sgg'].most_common(4)]}
    print('complex linked', linked, '/', len(complexes))

    # knowledge industry centers
    kics = []
    for i, r in enumerate(load_sheet('kic')):
        sd = clean(r.get('시도'))
        if sd == '전남광주통합특별시':
            g = clean(r.get('시군구'))
            sd = '광주광역시' if (g.startswith('광주') or g in ('동구', '서구', '남구', '북구', '광산구')) else '전라남도'
        if sd not in SIDO_BY or not clean(r.get('지식산업센터명')):
            continue
        kics.append({
            'id': i + 1, 'sido': sd, 'sido_slug': SIDO_BY[sd][1], 'sgg': clean(r.get('시군구')),
            'name': clean(r.get('지식산업센터명')), 'reg': clean(r.get('등록구분')), 'status': clean(r.get('상태')),
            'road': clean(r.get('공장대표주소(도로명)')), 'jibun': clean(r.get('공장대표주소(지번)')),
            'complex': clean(r.get('단지명')), 'company': clean(r.get('회사명')),
            'land': num(r.get('용지면적')), 'bld': num(r.get('건축면적')), 'mfg': num(r.get('제조면적')), 'aux': num(r.get('부대면적')),
            'sale': clean(r.get('분양형태')), 'agency': clean(r.get('관할기관')), 'site': clean(r.get('산단구분')),
            'jimok': clean(r.get('지목'), 60), 'zone1': clean(r.get('용도지역1')), 'zone2': clean(r.get('용도지역2')),
            'builder': clean(r.get('설치자')),
        })

    # attach sgg slugs to complexes/kics where possible
    sgg_lookup = {(sd, sg): s for (sd, sg), s in sgg_slug.items()}
    def find_sgg(sd, name):
        if (sd, name) in sgg_lookup: return name, sgg_lookup[(sd, name)]
        for (s2, sg), sl in sgg_lookup.items():
            if s2 == sd and sg and name and (sg.startswith(name) or name.startswith(sg.split()[0])):
                return sg, sl
        return None, None
    for c in complexes + kics:
        sg, sl = find_sgg(c['sido'], c['sgg'])
        c['sgg_name'] = sg; c['sgg_slug'] = sl

    # industry list (codes with >= 15 factories get own page)
    codes = []
    for code, a in code_agg.items():
        if a['n'] >= 15:
            smp = sorted(samples_code[code], reverse=True)[:24]
            codes.append({'code': code, 'name': kname.get(code, code), 'div': code[:2], 'agg': fin(a, 15),
                          'samples': [[round(m), sds, sgs, idx, nm, sg, sd] for m, sds, sgs, idx, nm, sg, sd in smp]})
    codes.sort(key=lambda x: -x['agg']['n'])
    code_set = {c['code'] for c in codes}
    divs = []
    for d, a in sorted(div_agg.items()):
        divs.append({'div': d, 'slug': DIV_SLUG[d], 'name': DIV[d], 'agg': fin(a, 20)})

    regions = []
    for s in SIDO:
        sd = s[0]
        if sd not in sido_agg: continue
        o = sido_off.get(sd, {})
        cx = [c for c in complexes if c['sido'] == sd]
        regions.append({'sido': sd, 'slug': s[1], 'short': s[2], 'en': s[3], 'zh': s[4], 'ja': s[5],
                        'agg': fin(sido_agg[sd], 15), 'official': num(o.get('공식 공장 수')),
                        'emp_off': num(o.get('기재 종업원 합계')),
                        'complex_n': len(cx), 'kic_n': sum(1 for k in kics if k['sido'] == sd)})
    sggs = []
    for (sd, sg), m in sgg_meta.items():
        o = sgg_off.get((sd, sg), {})
        smp = sorted(samples_sgg[(sd, sg)], reverse=True)[:20]
        sggs.append({**m, 'agg': fin(sgg_agg[(sd, sg)], 12), 'official': num(o.get('공표 공장 수')),
                     'samples': [[round(a), idx, nm, cd, pr] for a, idx, nm, cd, pr in smp]})

    agg = {
        'built': datetime.date.today().isoformat(), 'nat': fin(nat, 20), 'regions': regions, 'sggs': sggs,
        'codes': codes, 'divs': divs, 'complexes': complexes, 'kics': kics, 'kname': {k: v for k, v in kname.items() if k in code_set},
        'kname_all': kname, 'noindex': noindex_n, 'total': len(rows), 'chunk': CHUNK,
    }
    json.dump(agg, open(os.path.join(ROOT, 'data', 'agg.json'), 'w'), ensure_ascii=False)
    json.dump(sitemap_f, open(os.path.join(ROOT, 'data', 'sitemap_factories.json'), 'w'))
    print('regions', len(regions), 'sgg', len(sggs), 'codes', len(codes), 'complex', len(complexes), 'kic', len(kics),
          'person-like(noindex)', noindex_n, 'sitemap factories', len(sitemap_f))

if __name__ == '__main__':
    main()
