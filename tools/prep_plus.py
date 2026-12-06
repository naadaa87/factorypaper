# -*- coding: utf-8 -*-
"""고도화용 보조 데이터.
- public/data/n/{첫 글자 코드}.json : 전국 회사명 검색 조각 (개인 이름형 상호 제외)
- public/data/sgg.json             : 시군구 비교·입지 탐색기용 요약 (업종 분류별 공장 수·임대 수·면적 중앙값)
public/data/fi 와 data/agg.json 만 읽으므로 원본 명부 없이도 다시 만들 수 있다."""
import json, os, re, shutil, statistics, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
CORP = re.compile(r'\(주\)|㈜|주식회사|\(유\)|유한회사|유한책임회사|\(합\)|합자회사|합명회사|농업회사법인|영농조합법인|어업회사법인|\(사\)|사단법인|\(재\)|재단법인|\(자\)')

def nname(s):
    return re.sub(r'[^0-9a-zA-Z가-힣]', '', CORP.sub('', s or '')).lower()

def med(xs):
    xs = [x for x in xs if x]
    return round(statistics.median(xs)) if xs else 0

def main():
    A = json.load(open(os.path.join(ROOT, 'data', 'agg.json')))
    short = {r['slug']: r['short'] for r in A['regions']}
    cx_n = collections.Counter((c['sido_slug'], c.get('sgg_slug')) for c in A['complexes'])
    kic_n = collections.Counter((k['sido_slug'], k.get('sgg_slug')) for k in A['kics'])
    kn = A['kname_all']
    out_dir = os.path.join(PUB, 'data', 'n')
    if os.path.exists(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir)
    shards = collections.defaultdict(list)
    meta, sgg_out = [], []
    for si, s in enumerate(sorted(A['sggs'], key=lambda x: (x['sido_slug'], x['slug']))):
        sds, sgs = s['sido_slug'], s['slug']
        rows = json.load(open(os.path.join(PUB, 'data', 'fi', sds, sgs + '.json')))
        meta.append([f'{sds}/{sgs}', f'{short[sds]} {s["sgg"]}'])
        div = collections.defaultdict(lambda: [0, 0, []])
        for idx, (name, code, prod, plan, own, mfg, person) in enumerate(rows):
            if code:
                d = div[code[:2]]
                d[0] += 1
                if own == 2: d[1] += 1
                if mfg: d[2].append(mfg)
            if person:
                continue
            nn = nname(name)
            if not nn:
                continue
            shards[format(ord(nn[0]), 'x')].append([name, si, idx, code])
        a = s['agg']
        sgg_out.append({'k': f'{sds}/{sgs}', 's': short[sds], 'g': s['sgg'], 'n': s['n'], 'pl': a['plan'], 'rt': a['rent'], 'ow': a['own'],
                        'm': round(a['mfg_med'] or 0), 'nw': a['new5'], 'cx': cx_n.get((sds, sgs), 0), 'kc': kic_n.get((sds, sgs), 0),
                        't': [[kn.get(c, c), n] for c, n in a['code'][:5]], 'b': a['mfg_band'],
                        'd': {k: [v[0], v[1], med(v[2])] for k, v in div.items() if k.isdigit() and 10 <= int(k) <= 34}})
    big = 0
    for key, lst in shards.items():
        lst.sort(key=lambda x: nname(x[0]))
        p = os.path.join(out_dir, key + '.json')
        json.dump(lst, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
        big = max(big, os.path.getsize(p))
    json.dump(meta, open(os.path.join(out_dir, '_m.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump(sgg_out, open(os.path.join(PUB, 'data', 'sgg.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print('name shards', len(shards), 'entries', sum(len(v) for v in shards.values()), 'largest', big, 'bytes; sgg.json', os.path.getsize(os.path.join(PUB, 'data', 'sgg.json')))

if __name__ == '__main__':
    main()
