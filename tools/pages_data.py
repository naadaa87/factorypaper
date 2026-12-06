# -*- coding: utf-8 -*-
import json, os, re, collections
from fpsite import *  # noqa
from content import GUIDES, GLOSSARY, FAQ, LAW_NOTE
from prep import DIV, DIV_SLUG

NAVY, NAVY3, ORANGE, GRAY = '#123B6D', '#1F4E8A', '#F26B1D', '#CBD5E1'
BANDS = ['30평 미만', '30~100평', '100~200평', '200~500평', '500~1,000평', '1,000평 이상']

def S(name):
    return f'<script src="/assets/{name}.js?v={VER}" defer></script>'

def stat_cards(items):
    return '<div class="stats" style="grid-template-columns:repeat(' + str(min(4, len(items))) + ',1fr)">' + ''.join(
        f'<div class="stat"><b>{v}</b><span>{esc(k)}</span></div>' for k, v in items) + '</div>'

def years_chart(years, start=1990):
    ys = [(y, c) for y, c in years if y >= start]
    if not ys:
        return ''
    mx = max(c for _, c in ys) or 1
    bars_ = ''.join(f'<i style="height:{c * 100 / mx:.1f}%" title="{y}년 {c:,}건"></i>' for y, c in ys)
    return f'<div class="spark" aria-hidden="true">{bars_}</div><div class="legend"><span style="--c:{NAVY3}">최초 등록 연도별 공장 수 ({ys[0][0]}~{ys[-1][0]})</span></div>'

def mix_block(a):
    n = a['n'] or 1
    size = dict(a['size'])
    return f'''
<div class="grid g2">
<div class="box"><h3>입지 구분</h3>{split_bar([("계획입지(산업단지 등)", a["plan"], NAVY), ("개별입지", a["indiv"], ORANGE)])}</div>
<div class="box"><h3>보유 형태</h3>{split_bar([("자가", a["own"], NAVY), ("임대", a["rent"], ORANGE), ("미기재", max(0, a["n"] - a["own"] - a["rent"]), GRAY)])}</div>
<div class="box"><h3>공장 규모</h3>{split_bar([("소기업", size.get("소기업", 0), NAVY3), ("중기업", size.get("중기업", 0), NAVY), ("중견·대기업", size.get("중견기업", 0) + size.get("대기업", 0), ORANGE)])}</div>
<div class="box"><h3>제조시설 면적 분포</h3>{bars(list(zip(BANDS, a["mfg_band"])), total=sum(a["mfg_band"]), limit=6)}</div>
</div>'''

def ind_link(A):
    kn = A['kname']
    return lambda x: f'/industry/{x[0]}/' if x[0] in kn else None

def code_label(A):
    kn = A['kname_all']
    return lambda x: f'{kn.get(x[0], x[0])}'

def build_data(A, images):
    nat = A['nat']
    regions = A['regions']
    reg_by = {r['sido']: r for r in regions}
    sggs = A['sggs']
    sgg_by = {(s['sido'], s['sgg']): s for s in sggs}
    codes = A['codes']
    code_by = {c['code']: c for c in codes}
    complexes = A['complexes']
    kics = A['kics']
    total = A['total']
    kn = A['kname_all']
    divs = A['divs']
    div_by = {d['div']: d for d in divs}
    cx_by_sido = collections.defaultdict(list)
    for c in complexes:
        cx_by_sido[c['sido']].append(c)
    kic_by_sido = collections.defaultdict(list)
    for k in kics:
        kic_by_sido[k['sido']].append(k)
    sgg_link = lambda x: (f'/region/{reg_by[x[0]]["slug"]}/{sgg_by[(x[0], x[1])]["slug"]}/' if (x[0], x[1]) in sgg_by else None)
    sido_link = lambda x: f'/region/{reg_by[x[0]]["slug"]}/' if x[0] in reg_by else None
    il, cl = ind_link(A), code_label(A)
    div_link = lambda x: f'/industry/d/{DIV_SLUG[x[0]]}/' if x[0] in DIV_SLUG else None
    div_label = lambda x: DIV.get(x[0], x[0])

    # -------------------------------------------------------------- /data/
    body = page_head('전국 공장 데이터', f'한국산업단지공단 팩토리온의 전국 등록공장 명부 {fmt(total)}건을 지역·업종·입지별로 정리했습니다. 가입 없이 모두 볼 수 있습니다.', [('홈', '/'), ('공장 데이터', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap">
<div class="answer"><b>한눈에</b><p>전국 등록공장 명부는 {fmt(total)}건(기준일 2026-06-30)입니다. 경기도가 {pct(reg_by["경기도"]["agg"]["n"], total)}로 가장 많고, 계획입지 {pct(nat["plan"], total)}·개별입지 {pct(nat["indiv"], total)}, 자가 {pct(nat["own"], total)}·임대 {pct(nat["rent"], total)}입니다. 제조시설 면적의 중앙값은 {fmt(nat["mfg_med"])}㎡(약 {py(nat["mfg_med"])}평)입니다.</p></div>
{stat_cards([("등록공장 명부", fmt(total)), ("시군구", fmt(len(sggs))), ("산업단지", fmt(len(complexes))), ("지식산업센터", fmt(len(kics)))])}
<div class="grid g4 mt3">
<a class="card" href="/region/"><h3>📍 지역별</h3><p>17개 시도, {len(sggs)}개 시군구의 공장 수와 업종 구성</p></a>
<a class="card" href="/industry/"><h3>🏭 업종별</h3><p>{len(codes)}개 세부 업종과 24개 제조업 분류</p></a>
<a class="card" href="/complex/"><h3>🗺️ 산업단지</h3><p>{len(complexes):,}개 단지의 분양률과 입주·가동 업체</p></a>
<a class="card" href="/kic/"><h3>🏢 지식산업센터</h3><p>{len(kics):,}개 센터의 위치와 면적, 분양 형태</p></a></div>
<div class="grid g2 mt4">
<div class="box"><h3>시도별 공장 수</h3>{bars(nat["sido"], total=total, link=sido_link, limit=17)}</div>
<div class="box"><h3>제조업 분류별 공장 수</h3>{bars(nat["div"], total=total, label=div_label, link=div_link, limit=17)}</div>
</div>
<div class="box mt3"><h3>공장 수가 많은 시군구</h3>{bars(nat["sgg"], total=total, label=lambda x: f"{x[0]} {x[1]}", link=sgg_link, limit=20, value=lambda x: x[2])}</div>
<div class="mt3">{mix_block(nat)}</div>
<div class="grid g2 mt3"><div class="box"><h3>많은 세부 업종</h3>{bars(nat["code"], total=total, label=cl, link=il, limit=20)}</div>
<div class="box"><h3>용도지역 (명부 기재 기준)</h3>{bars(nat["zone"], total=total, limit=8)}<h3 class="mt3">공장이 등록된 해</h3>{years_chart(nat["years"])}</div></div>
<p class="small muted mt3">출처: 한국산업단지공단 팩토리온 전국 등록공장 현황(기준일 2026-06-30). 정리 기준은 <a class="link" href="/data-sources/">데이터 출처와 기준</a>을 보세요.</p>
</div></section>'''
    ds = {'@context': 'https://schema.org', '@type': 'Dataset', 'name': '전국 등록공장 현황 정리 (지역·업종별)', 'description': f'전국 등록공장 명부 {total:,}건을 시도·시군구·업종·입지별로 정리한 통계', 'url': SITE + '/data/',
          'creator': {'@id': SITE + '/#org'}, 'isBasedOn': 'https://www.femis.go.kr', 'temporalCoverage': '2026-06-30', 'spatialCoverage': '대한민국', 'variableMeasured': ['공장 수', '계획입지', '개별입지', '자가', '임대', '제조시설면적']}
    write('/data/', f'전국 공장 데이터 | 시도·시군구·업종별 등록공장 현황 {total:,}건 - {BRAND}', f'전국 등록공장 {total:,}건을 시도·시군구·업종·입지·자가/임대별로 정리한 공장 통계. 산업단지 {len(complexes):,}곳, 지식산업센터 {len(kics):,}곳 현황까지 무료로 확인하세요.',
          body, crumbs=[('홈', '/'), ('공장 데이터', None)], jsonld=[ds], kind='data', active='/find/', priority=0.9, freq='weekly')

    # -------------------------------------------------------------- /region/
    blocks = ''
    for r in regions:
        ss = sorted([s for s in sggs if s['sido'] == r['sido']], key=lambda s: -s['n'])
        tiles = ''.join(f'<a class="tile" href="/region/{r["slug"]}/{s["slug"]}/"><b>{esc(s["sgg"])}</b><span>{fmt(s["n"])}</span></a>' for s in ss)
        blocks += f'<div class="mt4"><div class="sec-hd" style="margin-bottom:12px"><h2 style="font-size:22px;margin:0"><a href="/region/{r["slug"]}/">{esc(r["sido"])}</a> <span class="muted small">{fmt(r["agg"]["n"])}곳</span></h2><a class="link small" href="/region/{r["slug"]}/">{esc(r["short"])} 전체 보기 →</a></div><div class="tiles">{tiles}</div></div>'
    sido_tiles = ''.join(f'<a class="tile" href="/region/{r["slug"]}/"><b>{esc(r["sido"])}</b><span>{fmt(r["agg"]["n"])}</span></a>' for r in regions)
    body = page_head('지역별 공장 현황', '시도와 시군구를 고르면 공장 수, 많은 업종, 입지와 보유 형태, 산업단지와 지식산업센터를 볼 수 있습니다.', [('홈', '/'), ('공장 데이터', '/data/'), ('지역별', None)]) + f'<section class="sec" style="padding-top:24px"><div class="wrap"><div class="tiles">{sido_tiles}</div>{blocks}</div></section>'
    write('/region/', f'지역별 공장 현황 | 17개 시도·{len(sggs)}개 시군구 - {BRAND}', '전국 17개 시도와 258개 시군구별 등록공장 수, 업종 구성, 산업단지와 지식산업센터 현황을 확인하세요.', body,
          crumbs=[('홈', '/'), ('공장 데이터', '/data/'), ('지역별', None)], kind='region-hub', active='/find/', priority=0.8, freq='weekly')

    for r in regions:
        a = r['agg']
        sd = r['sido']
        ss = sorted([s for s in sggs if s['sido'] == sd], key=lambda s: -s['n'])
        cxs = sorted(cx_by_sido[sd], key=lambda c: -(c['tenants'] or 0))
        kcs = kic_by_sido[sd]
        top_sgg = ss[0] if ss else None
        top_code = a['code'][0] if a['code'] else None
        path = f'/region/{r["slug"]}/'
        crumbs = [('홈', '/'), ('공장 데이터', '/data/'), ('지역별', '/region/'), (sd, None)]
        cx_rows = ''.join(f'<tr><td><a class="link" href="/complex/{c["id"]}/">{esc(c["name"])}</a></td><td>{esc(c["type_full"])}</td><td>{esc(c["sgg"])}</td><td>{esc(c["status"])}</td><td class="r">{fmt(c["tenants"])}</td><td class="r">{fmt(c["rate"], 1) if c["rate"] is not None else "-"}%</td></tr>' for c in cxs[:40])
        kic_tiles = ''.join(f'<a class="tile" href="/kic/{k["id"]}/"><b style="font-weight:600;font-size:14px">{esc(k["name"])}</b><span>{esc(k["sgg"])}</span></a>' for k in sorted(kcs, key=lambda k: -(k['bld'] or 0))[:24])
        qas = [
            (f'{sd}에는 공장이 몇 개 있나요?', f'2026년 6월 30일 기준 전국 등록공장 명부에 {sd} 소재 공장은 {fmt(a["n"])}건으로 전국의 {pct(a["n"], total)}입니다.' + (f' 공표 공장 수는 {fmt(r["official"])}곳입니다.' if r.get('official') else '')),
            (f'{sd}에서 공장이 가장 많은 시군구는 어디인가요?', (f'가장 많은 곳은 {top_sgg["sgg"]}({fmt(top_sgg["n"])}건)이고, 그다음은 ' + ', '.join(f'{s["sgg"]}({fmt(s["n"])})' for s in ss[1:4]) + ' 순입니다.') if top_sgg else '자료가 없습니다.'),
            (f'{sd}에 많은 업종은 무엇인가요?', (f'대표업종 기준으로 가장 많은 업종은 {kn.get(top_code[0], top_code[0])}({fmt(top_code[1])}건)입니다. 제조업 분류로는 ' + ', '.join(f'{DIV.get(d, d)}({fmt(c)})' for d, c in a['div'][:3]) + ' 순입니다.') if top_code else '자료가 없습니다.'),
            (f'{sd} 공장은 임대가 많나요, 자가가 많나요?', f'명부 기준 자가 {pct(a["own"], a["n"])}, 임대 {pct(a["rent"], a["n"])}입니다. 산업단지 같은 계획입지는 {pct(a["plan"], a["n"])}, 개별입지는 {pct(a["indiv"], a["n"])}입니다.'),
        ]
        body = page_head(f'{sd} 공장 현황', f'{sd}의 등록공장 {fmt(a["n"])}곳을 시군구·업종·입지별로 정리했습니다. 산업단지 {len(cxs)}곳, 지식산업센터 {len(kcs)}곳 정보도 함께 봅니다.', crumbs) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap">
<div class="answer"><b>요약</b><p>{qas[0][1]} 공장이 가장 많은 시군구: {esc(top_sgg["sgg"]) if top_sgg else "-"}, 가장 많은 업종: {esc(kn.get(top_code[0], "")) if top_code else "-"}. 제조시설 면적 중앙값은 {fmt(a["mfg_med"])}㎡(약 {py(a["mfg_med"])}평), 최근 5년(2021년 이후) 처음 등록된 공장은 {fmt(a["new5"])}곳입니다.</p></div>
{stat_cards([("등록공장 명부", fmt(a["n"])), ("공표 공장 수", fmt(r.get("official"))), ("임대 비율", pct(a["rent"], a["n"])), ("제조시설 중앙값", f'{py(a["mfg_med"])}평')])}
<h2 class="mt4">시군구별 공장</h2><div class="tiles">{"".join(f'<a class="tile" href="/region/{r["slug"]}/{s["slug"]}/"><b>{esc(s["sgg"])}</b><span>{fmt(s["n"])}</span></a>' for s in ss)}</div>
<div class="grid g2 mt4"><div class="box"><h3>많은 세부 업종</h3>{bars(a["code"], total=a["n"], label=cl, link=il, limit=12)}</div><div class="box"><h3>제조업 분류</h3>{bars(a["div"], total=a["n"], label=div_label, link=div_link, limit=12)}</div></div>
<div class="mt3">{mix_block(a)}</div>
<div class="grid g2 mt3"><div class="box"><h3>용도지역</h3>{bars(a["zone"], total=a["n"], limit=8)}</div><div class="box"><h3>공장이 등록된 해</h3>{years_chart(a["years"])}</div></div>
<h2 class="mt4">{esc(sd)} 산업단지 <span class="muted small">{len(cxs)}곳</span></h2>
<div class="tbl-wrap"><table class="tbl"><thead><tr><th>단지명</th><th>유형</th><th>시군</th><th>상태</th><th class="r">입주업체</th><th class="r">분양률</th></tr></thead><tbody>{cx_rows}</tbody></table></div>
{f'<p class="small mt1"><a class="link" href="/complex/#{r["slug"]}">{esc(sd)} 산업단지 전체 {len(cxs)}곳 보기 →</a></p>' if len(cxs) > 40 else ''}
<h2 class="mt4">{esc(sd)} 지식산업센터 <span class="muted small">{len(kcs)}곳</span></h2><div class="tiles">{kic_tiles or '<p class="muted">등록된 센터가 없습니다.</p>'}</div>
{f'<p class="small mt1"><a class="link" href="/kic/#{r["slug"]}">{esc(sd)} 지식산업센터 전체 보기 →</a></p>' if len(kcs) > 24 else ''}
<div class="grid g2 mt4"><div><h2>자주 묻는 질문</h2>{faq_html(qas)}</div>
<div class="box cta-box"><h3>{esc(r["short"])}에서 공장을 찾고 계신가요?</h3><p>업종과 면적, 설비 조건을 남기시면 {esc(sd)} 안에서 맞는 후보를 찾아 비교표로 드립니다.</p><a class="btn btn-o" href="/find/" data-ev="region_find">공장 찾기 의뢰</a></div></div>
</div></section>'''
        ld = {'@context': 'https://schema.org', '@type': 'Dataset', 'name': f'{sd} 등록공장 현황', 'description': f'{sd} 등록공장 {a["n"]:,}건의 시군구·업종·입지별 통계', 'url': SITE + path,
              'spatialCoverage': {'@type': 'Place', 'name': sd}, 'temporalCoverage': '2026-06-30', 'creator': {'@id': SITE + '/#org'}, 'isBasedOn': 'https://www.femis.go.kr'}
        write(path, f'{sd} 공장 현황 | 시군구·업종별 등록공장 {a["n"]:,}곳, 산업단지·지식산업센터 - {BRAND}',
              f'{sd} 등록공장 {a["n"]:,}곳의 시군구별 분포, 많은 업종, 계획·개별입지와 자가·임대 비율, 산업단지 {len(cxs)}곳과 지식산업센터 {len(kcs)}곳 현황. {sd} 공장 임대·매매 찾기 전에 확인하세요.',
              body, crumbs=crumbs, jsonld=[ld, faq_ld(qas)], kind='region', active='/find/', priority=0.8, freq='weekly')

        for s in ss:
            sa = s['agg']
            sp = f'/region/{r["slug"]}/{s["slug"]}/'
            name = f'{r["short"]} {s["sgg"]}'
            crumbs2 = [('홈', '/'), ('지역별', '/region/'), (sd, path), (s['sgg'], None)]
            scx = [c for c in cxs if c.get('sgg_slug') == s['slug']]
            skc = [k for k in kcs if k.get('sgg_slug') == s['slug']]
            topc = sa['code'][0] if sa['code'] else None
            samp = ''.join(f'<tr><td><a class="link" href="/factory/{r["slug"]}/{s["slug"]}/{idx}/">{esc(nm)}</a></td><td>{esc(kn.get(cd, ""))}</td><td class="small muted">{esc(pr)}</td><td class="r">{fmt(m)}㎡</td></tr>' for m, idx, nm, cd, pr in s['samples'][:20])
            qas2 = [
                (f'{s["sgg"]}에는 공장이 몇 개 있나요?', f'전국 등록공장 명부(2026.6.30) 기준 {sd} {s["sgg"]} 공장은 {fmt(s["n"])}건입니다.' + (f' 공표 공장 수는 {fmt(s["official"])}곳입니다.' if s.get('official') else '')),
                (f'{s["sgg"]}에 많은 업종은?', (f'가장 많은 업종은 {kn.get(topc[0], topc[0])}({fmt(topc[1])}건)이고, 그다음은 ' + ', '.join(f'{kn.get(c, c)}({fmt(n)})' for c, n in sa['code'][1:4]) + ' 순입니다.') if topc else '자료가 없습니다.'),
                (f'{s["sgg"]} 공장은 산업단지에 많나요?', f'계획입지(산업단지 등) {pct(sa["plan"], s["n"])}, 개별입지 {pct(sa["indiv"], s["n"])}입니다. 자가 {pct(sa["own"], s["n"])}, 임대 {pct(sa["rent"], s["n"])}입니다.'),
            ]
            body = page_head(f'{name} 공장 현황', f'{sd} {s["sgg"]}의 등록공장 {fmt(s["n"])}곳을 업종·입지·면적별로 정리하고, 공장 목록을 검색할 수 있게 했습니다.', crumbs2) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap">
<div class="answer"><b>요약</b><p>{qas2[0][1]} {qas2[1][1]} 제조시설 면적 중앙값은 {fmt(sa["mfg_med"])}㎡(약 {py(sa["mfg_med"])}평)입니다.</p></div>
{stat_cards([("등록공장 명부", fmt(s["n"])), ("계획입지 비율", pct(sa["plan"], s["n"])), ("임대 비율", pct(sa["rent"], s["n"])), ("제조시설 중앙값", f'{py(sa["mfg_med"])}평')])}
<div class="grid g2 mt4"><div class="box"><h3>많은 세부 업종</h3>{bars(sa["code"], total=s["n"], label=cl, link=il, limit=10)}</div><div class="box"><h3>제조업 분류</h3>{bars(sa["div"], total=s["n"], label=div_label, link=div_link, limit=10)}</div></div>
<div class="mt3">{mix_block(sa)}</div>
<h2 class="mt4">{esc(s["sgg"])} 공장 목록</h2>
<p class="small muted">회사명, 업종, 생산품으로 찾아보세요. 개인 이름으로 보이는 상호도 목록에는 나오지만 검색엔진에는 노출하지 않습니다.</p>
<div id="fx" data-sido="{r["slug"]}" data-sgg="{s["slug"]}" data-n="{s["n"]}" data-chunk="{A["chunk"]}">
<div class="dl-head"><div class="filter"><input class="in" type="search" id="fx-q" placeholder="회사명·생산품 검색"><select class="sel" id="fx-plan"><option value="">입지 전체</option><option value="1">계획입지</option><option value="0">개별입지</option></select><select class="sel" id="fx-own"><option value="">보유 전체</option><option value="1">자가</option><option value="2">임대</option></select><select class="sel" id="fx-sort"><option value="">기본 순</option><option value="area">제조면적 큰 순</option><option value="name">이름 순</option></select></div><span class="small muted" id="fx-count"></span></div>
<div class="tbl-wrap"><table class="tbl"><thead><tr><th>회사명</th><th>대표 업종</th><th>생산품</th><th class="r">제조면적</th></tr></thead><tbody id="fx-body"><tr><td colspan="4" class="muted">불러오는 중…</td></tr></tbody></table></div><div class="pager" id="fx-pager"></div></div>
<noscript><div class="tbl-wrap mt2"><table class="tbl"><tbody>{samp}</tbody></table></div></noscript>
<details class="mt2"><summary class="small muted" style="cursor:pointer">제조시설 면적이 큰 공장 20곳</summary><div class="tbl-wrap mt1"><table class="tbl"><tbody>{samp}</tbody></table></div></details>
{('<h2 class="mt4">' + esc(s["sgg"]) + ' 산업단지</h2><div class="tiles">' + ''.join(f'<a class="tile" href="/complex/{c["id"]}/"><b>{esc(c["name"])}</b><span>{esc(c["type"])}</span></a>' for c in scx) + '</div>') if scx else ''}
{('<h2 class="mt4">' + esc(s["sgg"]) + ' 지식산업센터</h2><div class="tiles">' + ''.join(f'<a class="tile" href="/kic/{k["id"]}/"><b style="font-weight:600;font-size:14px">{esc(k["name"])}</b><span>{esc(k["sale"] or k["reg"])}</span></a>' for k in skc[:40]) + '</div>') if skc else ''}
<div class="grid g2 mt4"><div><h2>자주 묻는 질문</h2>{faq_html(qas2)}</div>
<div class="box cta-box"><h3>{esc(s["sgg"])}에서 공장을 찾으세요?</h3><p>업종과 면적, 전력·층고 조건을 남기시면 {esc(s["sgg"])}와 가까운 지역에서 후보를 찾아 드립니다.</p><a class="btn btn-o" href="/find/" data-ev="sgg_find">공장 찾기 의뢰</a> <a class="btn btn-l" style="background:transparent;color:#fff;border-color:#4A6A93" href="/verify/">계약 전 검증</a></div></div>
<p class="small muted mt3">같은 {esc(sd)}의 다른 시군구: {" · ".join(f'<a class="link" href="/region/{r["slug"]}/{x["slug"]}/">{esc(x["sgg"])}</a>' for x in ss if x["slug"] != s["slug"])}</p>
</div></section>'''
            ld = {'@context': 'https://schema.org', '@type': 'Dataset', 'name': f'{sd} {s["sgg"]} 등록공장 현황', 'description': f'{sd} {s["sgg"]} 등록공장 {s["n"]:,}건의 업종·입지·면적 통계와 공장 목록', 'url': SITE + sp,
                  'spatialCoverage': {'@type': 'Place', 'name': f'{sd} {s["sgg"]}'}, 'temporalCoverage': '2026-06-30', 'creator': {'@id': SITE + '/#org'}}
            write(sp, f'{name} 공장 현황·공장 목록 {s["n"]:,}곳 | 업종·임대 비율 - {BRAND}',
                  f'{sd} {s["sgg"]} 등록공장 {s["n"]:,}곳의 업종 구성, 계획·개별입지, 자가·임대 비율, 제조시설 면적과 공장 목록. {s["sgg"]} 공장 임대·매매를 찾는다면 먼저 확인하세요.',
                  body, crumbs=crumbs2, jsonld=[ld, faq_ld(qas2)], kind='sgg', active='/find/', priority=0.7, freq='monthly', scripts=S('explorer'))

    # -------------------------------------------------------------- /industry/
    rows = ''
    for d in divs:
        incodes = [c for c in codes if c['div'] == d['div']]
        rows += f'<div class="box mt3"><div class="sec-hd" style="margin-bottom:10px"><h3 style="margin:0"><a href="/industry/d/{d["slug"]}/">{d["div"]} {esc(d["name"])} 제조업</a> <span class="muted small">{fmt(d["agg"]["n"])}곳</span></h3><a class="link small" href="/industry/d/{d["slug"]}/">분류 보기 →</a></div><div class="tiles">' + ''.join(f'<a class="tile" href="/industry/{c["code"]}/"><b style="font-weight:600;font-size:14px">{esc(c["name"])}</b><span>{fmt(c["agg"]["n"])}</span></a>' for c in incodes) + '</div></div>'
    others = [c for c in codes if c['div'] not in DIV]
    if others:
        rows += '<div class="box mt3"><h3>제조업 외 업종</h3><div class="tiles">' + ''.join(f'<a class="tile" href="/industry/{c["code"]}/"><b style="font-weight:600;font-size:14px">{esc(c["name"])}</b><span>{fmt(c["agg"]["n"])}</span></a>' for c in others) + '</div></div>'
    body = page_head('업종별 공장 현황', f'한국표준산업분류 대표업종 기준으로 {len(codes)}개 세부 업종의 지역 분포, 면적, 입지와 보유 형태를 정리했습니다.', [('홈', '/'), ('공장 데이터', '/data/'), ('업종별', None)]) + f'''
<section class="sec" style="padding-top:24px"><div class="wrap"><div class="tiles">{''.join(f'<a class="tile" href="/industry/d/{d["slug"]}/"><b style="font-size:14px">{d["div"]} {esc(d["name"])}</b><span>{fmt(d["agg"]["n"])}</span></a>' for d in divs)}</div>{rows}
<p class="small muted mt3">공장 15곳 이상이 대표업종으로 등록한 세부 업종만 별도 페이지로 만들었습니다.</p></div></section>'''
    write('/industry/', f'업종별 공장 현황 | 세부 업종 {len(codes)}개 지역 분포·면적 - {BRAND}', '식료품, 금속가공, 플라스틱, 전자부품, 기계 등 업종별 등록공장 수와 지역 분포, 제조시설 면적, 자가·임대 비율을 확인하세요.', body,
          crumbs=[('홈', '/'), ('공장 데이터', '/data/'), ('업종별', None)], kind='industry-hub', active='/find/', priority=0.8, freq='weekly')

    def industry_body(title, a, extra_top='', related=''):
        topsd = a['sido'][0] if a['sido'] else None
        return f'''
{stat_cards([("등록공장", fmt(a["n"])), ("전국 대비", pct(a["n"], total, 2)), ("임대 비율", pct(a["rent"], a["n"])), ("제조시설 중앙값", f'{py(a["mfg_med"])}평')])}
{extra_top}
<div class="grid g2 mt4"><div class="box"><h3>시도별</h3>{bars(a["sido"], total=a["n"], link=sido_link, limit=17)}</div><div class="box"><h3>많은 시군구</h3>{bars(a["sgg"], total=a["n"], label=lambda x: f"{x[0]} {x[1]}", link=sgg_link, value=lambda x: x[2], limit=15)}</div></div>
<div class="mt3">{mix_block(a)}</div>
<div class="grid g2 mt3"><div class="box"><h3>많이 모인 산업단지 (명부 기재)</h3>{bars(a["complex"], total=a["n"], limit=10)}</div><div class="box"><h3>용도지역</h3>{bars(a["zone"], total=a["n"], limit=8)}<h3 class="mt3">공장이 등록된 해</h3>{years_chart(a["years"])}</div></div>{related}'''

    for d in divs:
        a = d['agg']
        p = f'/industry/d/{d["slug"]}/'
        nm = f'{d["name"]} 제조업'
        crumbs = [('홈', '/'), ('업종별', '/industry/'), (nm, None)]
        topsd = a['sido'][0] if a['sido'] else ('-', 0)
        qas = [(f'{nm} 공장은 몇 개인가요?', f'대표업종이 {nm}(한국표준산업분류 {d["div"]})인 등록공장은 {fmt(a["n"])}곳으로 전국 명부의 {pct(a["n"], total)}입니다.'),
               (f'{nm} 공장은 어느 지역에 많나요?', f'가장 많은 곳은 {topsd[0]}({fmt(topsd[1])}곳)이고, 그다음은 ' + ', '.join(f'{x[0]}({fmt(x[1])})' for x in a['sido'][1:4]) + ' 순입니다.'),
               (f'{nm} 공장의 평균 규모는?', f'제조시설 면적 중앙값은 {fmt(a["mfg_med"])}㎡(약 {py(a["mfg_med"])}평), 부지 면적 중앙값은 {fmt(a["land_med"])}㎡입니다. 임대 비율은 {pct(a["rent"], a["n"])}입니다.')]
        incodes = [c for c in codes if c['div'] == d['div']]
        rel = '<h2 class="mt4">세부 업종</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>코드</th><th>업종</th><th class="r">공장 수</th><th class="r">임대 비율</th><th class="r">제조면적 중앙값</th></tr></thead><tbody>' + ''.join(
            f'<tr><td>{c["code"]}</td><td><a class="link" href="/industry/{c["code"]}/">{esc(c["name"])}</a></td><td class="r">{fmt(c["agg"]["n"])}</td><td class="r">{pct(c["agg"]["rent"], c["agg"]["n"])}</td><td class="r">{py(c["agg"]["mfg_med"])}평</td></tr>' for c in incodes) + '</tbody></table></div>'
        rel += f'<div class="grid g2 mt4"><div><h2>자주 묻는 질문</h2>{faq_html(qas)}</div><div class="box cta-box"><h3>{esc(nm)} 공장을 찾고 계신가요?</h3><p>업종에 맞는 전력·층고·배수 조건을 먼저 계산해 보고, 조건에 맞는 공장을 의뢰하세요.</p><a class="btn btn-o" href="/find/">공장 찾기 의뢰</a> <a class="btn btn-l" href="/tools/calculator/">조건 계산기</a></div></div>'
        body = page_head(f'{nm} 공장 현황', f'대표업종이 {nm}(KSIC {d["div"]})인 등록공장 {fmt(a["n"])}곳의 지역 분포와 규모, 입지를 정리했습니다.', crumbs) + f'<section class="sec" style="padding-top:28px"><div class="wrap"><div class="answer"><b>요약</b><p>{qas[0][1]} {qas[1][1]}</p></div>{industry_body(nm, a, related=rel)}</div></section>'
        write(p, f'{nm} 공장 현황 | 지역 분포·면적·임대 비율 {a["n"]:,}곳 - {BRAND}', f'{nm}(KSIC {d["div"]}) 등록공장 {a["n"]:,}곳의 시도·시군구 분포, 제조시설 면적, 계획·개별입지, 자가·임대 비율과 세부 업종. {nm} 공장 임대·매매 전에 확인하세요.',
              body, crumbs=crumbs, jsonld=[faq_ld(qas)], kind='division', active='/find/', priority=0.7)

    for c in codes:
        a = c['agg']
        p = f'/industry/{c["code"]}/'
        nm = c['name']
        dname = DIV.get(c['div'])
        crumbs = [('홈', '/'), ('업종별', '/industry/')] + ([(dname + ' 제조업', f'/industry/d/{DIV_SLUG[c["div"]]}/')] if dname else []) + [(nm, None)]
        topsd = a['sido'][0] if a['sido'] else ('-', 0)
        topsg = a['sgg'][0] if a['sgg'] else ('-', '-', 0)
        qas = [(f'{nm} 공장은 몇 개인가요?', f'대표업종이 {nm}(KSIC {c["code"]})인 등록공장은 {fmt(a["n"])}곳입니다(2026.6.30 기준).'),
               (f'{nm} 공장은 어디에 많나요?', f'시도별로는 {topsd[0]}({fmt(topsd[1])}곳), 시군구별로는 {topsg[0]} {topsg[1]}({fmt(topsg[2])}곳)이 가장 많습니다.'),
               (f'{nm} 공장은 얼마나 큰가요?', f'제조시설 면적 중앙값은 {fmt(a["mfg_med"])}㎡(약 {py(a["mfg_med"])}평)입니다. 계획입지 {pct(a["plan"], a["n"])}, 임대 {pct(a["rent"], a["n"])}입니다.')]
        smp = ''.join(f'<tr><td><a class="link" href="/factory/{sds}/{sgs}/{idx}/">{esc(n2)}</a></td><td>{esc(sd)} {esc(sg)}</td><td class="r">{fmt(m)}㎡</td></tr>' for m, sds, sgs, idx, n2, sg, sd in c['samples'][:20])
        sib = [x for x in codes if x['div'] == c['div'] and x['code'] != c['code']][:12]
        rel = (f'<h2 class="mt4">제조시설 면적이 큰 {esc(nm)} 공장</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>회사명</th><th>지역</th><th class="r">제조시설 면적</th></tr></thead><tbody>{smp}</tbody></table></div>' if smp else '') + \
              (('<h2 class="mt4">같은 분류의 다른 업종</h2><div class="tiles">' + ''.join(f'<a class="tile" href="/industry/{x["code"]}/"><b style="font-weight:600;font-size:14px">{esc(x["name"])}</b><span>{fmt(x["agg"]["n"])}</span></a>' for x in sib) + '</div>') if sib else '') + \
              f'<div class="grid g2 mt4"><div><h2>자주 묻는 질문</h2>{faq_html(qas)}</div><div class="box cta-box"><h3>{esc(nm)} 공장을 구하시나요?</h3><p>업종 코드 {c["code"]}로 들어갈 수 있는 용도지역과 산업단지, 필요한 전력과 층고를 함께 확인해 드립니다.</p><a class="btn btn-o" href="/find/">공장 찾기 의뢰</a> <a class="btn btn-l" href="/tools/calculator/">조건 계산기</a></div></div>'
        body = page_head(f'{nm} 공장 현황', f'한국표준산업분류 {c["code"]} {nm}를 대표업종으로 등록한 공장 {fmt(a["n"])}곳의 지역과 규모입니다.', crumbs) + f'<section class="sec" style="padding-top:28px"><div class="wrap"><div class="answer"><b>요약</b><p>{qas[0][1]} {qas[1][1]} {qas[2][1]}</p></div>{industry_body(nm, a, related=rel)}</div></section>'
        write(p, f'{nm} 공장 현황 (KSIC {c["code"]}) | 지역·면적·임대 비율 - {BRAND}', f'{nm}(KSIC {c["code"]}) 등록공장 {a["n"]:,}곳: {topsd[0]}·{topsg[1]} 등 지역 분포, 제조시설 면적 중앙값 {py(a["mfg_med"])}평, 임대 비율 {pct(a["rent"], a["n"])}. 공장 임대·매매 전에 확인하세요.',
              body, crumbs=crumbs, jsonld=[faq_ld(qas)], kind='industry', active='/find/', priority=0.6)

    # -------------------------------------------------------------- /complex/
    blocks = ''
    for r in regions:
        cs = sorted(cx_by_sido[r['sido']], key=lambda c: (c['type'] != '국가', -(c['tenants'] or 0)))
        if not cs:
            continue
        blocks += f'<h2 class="mt4" id="{r["slug"]}">{esc(r["sido"])} <span class="muted small">{len(cs)}곳</span></h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>단지명</th><th>유형</th><th>시군</th><th>상태</th><th class="r">지정면적(천㎡)</th><th class="r">입주</th><th class="r">가동</th><th class="r">분양률</th></tr></thead><tbody>' + ''.join(
            f'<tr><td><a class="link" href="/complex/{c["id"]}/">{esc(c["name"])}</a></td><td>{esc(c["type"])}</td><td>{esc(c["sgg"])}</td><td>{esc(c["status"])}</td><td class="r">{fmt(c["area"])}</td><td class="r">{fmt(c["tenants"])}</td><td class="r">{fmt(c["running"])}</td><td class="r">{fmt(c["rate"], 1) if c["rate"] is not None else "-"}%</td></tr>' for c in cs) + '</tbody></table></div>'
    tc = collections.Counter(c['type_full'] for c in complexes)
    body = page_head('전국 산업단지 현황', f'국가·일반·도시첨단산업단지와 농공단지 {len(complexes):,}곳의 지정면적, 분양률, 입주·가동 업체 수를 시도별로 정리했습니다.', [('홈', '/'), ('공장 데이터', '/data/'), ('산업단지', None)]) + f'''
<section class="sec" style="padding-top:24px"><div class="wrap">{stat_cards([(k, fmt(v)) for k, v in tc.most_common(4)])}
<div class="tiles mt3">{''.join(f'<a class="tile" href="#{r["slug"]}"><b>{esc(r["short"])}</b><span>{len(cx_by_sido[r["sido"]])}</span></a>' for r in regions)}</div>{blocks}</div></section>'''
    write('/complex/', f'전국 산업단지 현황 {len(complexes):,}곳 | 분양률·입주업체 - {BRAND}', f'전국 국가·일반·도시첨단산업단지와 농공단지 {len(complexes):,}곳의 지정면적, 산업시설 분양률, 입주·가동 업체 수를 시도별로 확인하세요.', body,
          crumbs=[('홈', '/'), ('공장 데이터', '/data/'), ('산업단지', None)], kind='complex-hub', active='/find/', priority=0.8, freq='monthly')
    for c in complexes:
        p = f'/complex/{c["id"]}/'
        r = reg_by[c['sido']]
        crumbs = [('홈', '/'), ('산업단지', '/complex/'), (c['sido'], f'/region/{r["slug"]}/'), (c['name'], None)]
        full = c['name'] if c['name'].endswith(('단지', '산단')) else f'{c["name"]} {c["type_full"]}'
        run = f'{c["running"] * 100 / c["tenants"]:.1f}%' if c['tenants'] and c['running'] is not None else '-'
        kv = [('유형', c['type_full']), ('위치', f'{c["sido"]} {c["sgg"]}'), ('조성 상태', c['status']), ('지정면적', f'{fmt(c["area"])}천㎡'), ('관리면적', f'{fmt(c["manage"])}천㎡'),
              ('산업시설 면적', f'{fmt(c["ind_all"])}천㎡'), ('분양 대상', f'{fmt(c["ind_target"])}천㎡'), ('분양', f'{fmt(c["ind_sold"])}천㎡'), ('미분양', f'{fmt(c["ind_unsold"])}천㎡'),
              ('분양률', f'{fmt(c["rate"], 1)}%' if c['rate'] is not None else '-'), ('입주업체', f'{fmt(c["tenants"])}개사'), ('가동업체', f'{fmt(c["running"])}개사 (가동률 {run})')]
        if c.get('split'):
            kv.append(('비고', f'{c["split"]}에 걸친 단지로 시도별로 나눠 집계'))
        kvh = '<dl class="kv">' + ''.join(f'<dt>{esc(k)}</dt><dd>{esc(v)}</dd>' for k, v in kv) + '</dl>'
        reg = c.get('reg')
        regh = ''
        if reg:
            regh = f'''<h2 class="mt4">등록공장 명부로 본 {esc(c["name"])}</h2><p class="small muted">명부의 단지명 '{esc(reg["name"])}' 기준으로 연결한 참고값입니다.</p>
{stat_cards([("명부 공장 수", fmt(reg["n"])), ("임대 비율", pct(reg["rent"], reg["n"])), ("제조시설 중앙값", f'{py(reg["mfg_med"])}평'), ("자가", fmt(reg["own"]))])}
<div class="grid g2 mt3"><div class="box"><h3>많은 업종</h3>{bars(reg["code"], total=reg["n"], label=cl, link=il, limit=8)}</div><div class="box"><h3>제조업 분류</h3>{bars(reg["div"], total=reg["n"], label=div_label, link=div_link, limit=6)}</div></div>'''
        sib = [x for x in cx_by_sido[c['sido']] if x['sgg'] == c['sgg'] and x['id'] != c['id']][:12]
        sgl = f'/region/{r["slug"]}/{c["sgg_slug"]}/' if c.get('sgg_slug') else f'/region/{r["slug"]}/'
        qas = [(f'{full}은 어디에 있나요?', f'{c["sido"]} {c["sgg"]}에 있는 {c["type_full"]}입니다. 조성 상태는 {c["status"]}입니다.'),
               (f'{full} 분양률은?', f'산업시설 분양 대상 {fmt(c["ind_target"])}천㎡ 중 {fmt(c["ind_sold"])}천㎡가 분양돼 분양률은 {fmt(c["rate"], 1)}%입니다. 미분양 면적은 {fmt(c["ind_unsold"])}천㎡입니다.' if c['rate'] is not None else '분양률 자료가 없습니다.'),
               (f'{full}에는 몇 개 회사가 있나요?', f'입주업체 {fmt(c["tenants"])}개사 중 {fmt(c["running"])}개사가 가동 중입니다.')]
        body = page_head(full, f'{c["sido"]} {c["sgg"]} · {c["type_full"]} · {c["status"]}', crumbs) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap layout"><div>
<div class="answer"><b>요약</b><p>{qas[0][1]} {qas[1][1]} {qas[2][1]}</p></div>
{kvh}{regh}
{('<h2 class="mt4">같은 지역 산업단지</h2><div class="tiles">' + ''.join(f'<a class="tile" href="/complex/{x["id"]}/"><b>{esc(x["name"])}</b><span>{esc(x["type"])}</span></a>' for x in sib) + '</div>') if sib else ''}
<h2 class="mt4">자주 묻는 질문</h2>{faq_html(qas)}
<p class="small muted mt3">자료: 한국산업단지공단 산업단지 현황. 입주 가능 업종과 임대 조건은 관리기관에 확인하세요. <a class="link" href="/guide/industrial-complex-lease/">산업단지 공장 임대 시 주의점</a></p>
</div><aside class="aside"><div class="box">{img('p73-s', '하천을 따라 자리 잡은 산업단지 전경 (AI 연출)', sizes='320px')}<p class="small muted mt2 mb0">이미지는 이해를 돕기 위한 연출이며 해당 단지 사진이 아닙니다.</p></div>
<div class="box cta-box"><h3>이 단지에서 공장을 찾으세요?</h3><p>입주 가능 업종 확인부터 임대·분양 매물 탐색까지 도와드립니다.</p><a class="btn btn-o btn-block" href="/find/" data-ev="complex_find">공장 찾기 의뢰</a></div>
<div class="box"><a class="link" href="{sgl}">{esc(c["sido"])} {esc(c["sgg"])} 공장 현황 →</a></div></aside></div></section>'''
        ld = {'@context': 'https://schema.org', '@type': 'Place', 'name': full, 'address': {'@type': 'PostalAddress', 'addressRegion': c['sido'], 'addressLocality': c['sgg'], 'addressCountry': 'KR'},
              'additionalProperty': [{'@type': 'PropertyValue', 'name': '분양률', 'value': c['rate'], 'unitText': '%'}, {'@type': 'PropertyValue', 'name': '입주업체', 'value': c['tenants']}]}
        write(p, f'{full} | 분양률 {fmt(c["rate"], 1) if c["rate"] is not None else "-"}%·입주업체 {fmt(c["tenants"])}개사 - {BRAND}',
              f'{c["sido"]} {c["sgg"]} {full}의 지정면적, 산업시설 분양률, 미분양 면적, 입주·가동 업체 수와 많은 업종. 산업단지 공장 임대·분양 전에 확인하세요.',
              body, crumbs=crumbs, jsonld=[ld, faq_ld(qas)], kind='complex', active='/find/', priority=0.5)

    # -------------------------------------------------------------- /kic/
    blocks = ''
    for r in regions:
        ks = sorted(kic_by_sido[r['sido']], key=lambda k: (k['sgg'], k['name']))
        if not ks:
            continue
        blocks += f'<h2 class="mt4" id="{r["slug"]}">{esc(r["sido"])} <span class="muted small">{len(ks)}곳</span></h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>센터명</th><th>시군구</th><th>구분</th><th>분양 형태</th><th class="r">건축면적(㎡)</th><th>입지</th></tr></thead><tbody>' + ''.join(
            f'<tr><td><a class="link" href="/kic/{k["id"]}/">{esc(k["name"])}</a></td><td>{esc(k["sgg"])}</td><td>{esc(k["reg"])}</td><td>{esc(k["sale"]) or "-"}</td><td class="r">{fmt(k["bld"])}</td><td>{esc(k["site"])}</td></tr>' for k in ks) + '</tbody></table></div>'
    regc = collections.Counter(k['reg'] for k in kics)
    body = page_head('전국 지식산업센터 현황', f'전국 지식산업센터 {len(kics):,}곳(승인 {regc.get("승인", 0)}곳, 등록 {regc.get("등록", 0)}곳)의 위치, 면적, 분양 형태를 시도별로 정리했습니다.', [('홈', '/'), ('공장 데이터', '/data/'), ('지식산업센터', None)]) + f'''
<section class="sec" style="padding-top:24px"><div class="wrap"><div class="answer"><b>요약</b><p>전국 지식산업센터는 {len(kics):,}곳이며 경기도 {len(kic_by_sido["경기도"])}곳, 서울 {len(kic_by_sido["서울특별시"])}곳으로 수도권이 대부분입니다(기준일 2026-11-30). 제조업으로 입주하려면 화물 엘리베이터와 바닥하중을 먼저 확인하세요. <a class="link" href="/guide/knowledge-industry-center/">입주 조건 가이드</a></p></div>
<div class="tiles">{''.join(f'<a class="tile" href="#{r["slug"]}"><b>{esc(r["short"])}</b><span>{len(kic_by_sido[r["sido"]])}</span></a>' for r in regions if kic_by_sido[r["sido"]])}</div>{blocks}</div></section>'''
    write('/kic/', f'전국 지식산업센터 현황 {len(kics):,}곳 | 위치·면적·분양 형태 - {BRAND}', f'전국 지식산업센터 {len(kics):,}곳의 시도·시군구별 위치, 건축면적, 제조면적, 분양·임대 형태와 산업단지 여부를 확인하세요.', body,
          crumbs=[('홈', '/'), ('공장 데이터', '/data/'), ('지식산업센터', None)], kind='kic-hub', active='/find/', priority=0.8, freq='monthly')
    for k in kics:
        p = f'/kic/{k["id"]}/'
        r = reg_by[k['sido']]
        crumbs = [('홈', '/'), ('지식산업센터', '/kic/'), (k['sido'], f'/region/{r["slug"]}/'), (k['name'], None)]
        kv = [('구분', f'{k["reg"]} ({k["status"]})'), ('도로명 주소', k['road'] or '-'), ('지번 주소', k['jibun'] or '-'), ('입지', k['site'] or '-'), ('산업단지', k['complex'] or '-'),
              ('용지면적', f'{fmt(k["land"])}㎡ (약 {py(k["land"])}평)'), ('건축면적', f'{fmt(k["bld"])}㎡ (약 {py(k["bld"])}평)'), ('제조면적', f'{fmt(k["mfg"])}㎡ (약 {py(k["mfg"])}평)'), ('부대면적', f'{fmt(k["aux"])}㎡'),
              ('분양 형태', k['sale'] or '-'), ('용도지역', ' · '.join(x for x in [k['zone1'], k['zone2']] if x) or '-'), ('지목', k['jimok'] or '-'), ('관할기관', k['agency'] or '-'), ('설치 주체', k['builder'] or '-'), ('시행·관리', k['company'] or '-')]
        kvh = '<dl class="kv">' + ''.join(f'<dt>{esc(a_)}</dt><dd>{esc(b_)}</dd>' for a_, b_ in kv) + '</dl>'
        sib = [x for x in kic_by_sido[k['sido']] if x['sgg'] == k['sgg'] and x['id'] != k['id']][:16]
        qas = [(f'{k["name"]}은 어디에 있나요?', f'{k["road"] or k["jibun"] or (k["sido"] + " " + k["sgg"])}에 있는 지식산업센터입니다' + (f'({k["complex"]} 안)' if k['complex'] else '') + '.'),
               (f'{k["name"]}은 분양인가요, 임대인가요?', f'분양 형태는 {k["sale"]}로 기재돼 있습니다. 실제 공실과 조건은 관리단이나 중개사에 확인하세요.' if k['sale'] else '분양 형태가 기재돼 있지 않습니다. 관리단이나 중개사에 확인하세요.'),
               (f'{k["name"]}에서 제조업을 할 수 있나요?', f'제조면적이 {fmt(k["mfg"])}㎡로 기재돼 있습니다. 설비 반입 전 화물 엘리베이터, 바닥하중, 층고, 배기·배수를 확인해야 합니다.')]
        sgl = f'/region/{r["slug"]}/{k["sgg_slug"]}/' if k.get('sgg_slug') else f'/region/{r["slug"]}/'
        body = page_head(k['name'], f'{k["sido"]} {k["sgg"]} · 지식산업센터 · {k["reg"]}', crumbs) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap layout"><div>
<div class="answer"><b>요약</b><p>{qas[0][1]} 건축면적 {fmt(k["bld"])}㎡(약 {py(k["bld"])}평), 제조면적 {fmt(k["mfg"])}㎡, 분양 형태 {esc(k["sale"] or "미기재")}입니다.</p></div>
{kvh}
{('<h2 class="mt4">같은 지역 지식산업센터</h2><div class="tiles">' + ''.join(f'<a class="tile" href="/kic/{x["id"]}/"><b style="font-weight:600;font-size:14px">{esc(x["name"])}</b><span>{fmt(x["bld"])}㎡</span></a>' for x in sib) + '</div>') if sib else ''}
<h2 class="mt4">자주 묻는 질문</h2>{faq_html(qas)}
<p class="small muted mt3">자료: 한국산업단지공단 팩토리온 전국 지식산업센터 현황(2026-11-30).</p>
</div><aside class="aside"><div class="box">{img('p09-s', '지식산업센터 화물 동선 (AI 연출)', sizes='320px')}<p class="small muted mt2 mb0">이미지는 연출이며 해당 센터 사진이 아닙니다.</p></div>
<div class="box cta-box"><h3>이 센터 호실을 보고 계신가요?</h3><p>화물 엘리베이터, 바닥하중, 전력, 배기를 계약 전에 확인해 드립니다.</p><a class="btn btn-o btn-block" href="/verify/" data-ev="kic_verify">계약 전 검증</a><a class="btn btn-l btn-block mt1" style="background:transparent;color:#fff;border-color:#4A6A93" href="/find/">공장 찾기 의뢰</a></div>
<div class="box"><a class="link" href="{sgl}">{esc(k["sido"])} {esc(k["sgg"])} 공장 현황 →</a></div></aside></div></section>'''
        ld = {'@context': 'https://schema.org', '@type': 'Place', 'name': k['name'], 'description': '지식산업센터',
              'address': {'@type': 'PostalAddress', 'streetAddress': k['road'] or k['jibun'], 'addressRegion': k['sido'], 'addressLocality': k['sgg'], 'addressCountry': 'KR'}}
        write(p, f'{k["name"]} 지식산업센터 | {k["sido"]} {k["sgg"]} 면적·분양 형태 - {BRAND}', f'{k["sido"]} {k["sgg"]} {k["name"]}의 주소, 용지·건축·제조면적, 분양 형태, 용도지역, 관할기관. 지식산업센터 제조 호실 입주 전에 확인하세요.',
              body, crumbs=crumbs, jsonld=[ld, faq_ld(qas)], kind='kic', active='/find/', priority=0.5)

    # -------------------------------------------------------------- guides
    cats = collections.OrderedDict()
    for g in GUIDES:
        cats.setdefault(g['cat'], []).append(g)
    lst = ''
    for cat, gs in cats.items():
        lst += f'<h2 class="mt4">{esc(cat)}</h2><div class="grid g3">' + ''.join(f'<a class="card card-img" href="/guide/{g["slug"]}/">{img(g["img"] + "-s", g["title"], sizes="(max-width:600px) 100vw, 33vw")}<div class="bd"><h3>{esc(g["title"])}</h3><p class="small">{esc(g["desc"][:90])}…</p></div></a>' for g in gs) + '</div>'
    body = page_head('공장 가이드', '공장 임대와 매매, 공장등록, 용도지역, 산업단지와 지식산업센터, 전력과 층고까지. 공장을 구할 때 필요한 내용을 정리했습니다.', [('홈', '/'), ('공장 가이드', None)]) + f'<section class="sec" style="padding-top:12px"><div class="wrap">{lst}<p class="mt4"><a class="btn btn-l" href="/glossary/">용어사전 보기</a> <a class="btn btn-l" href="/faq/">자주 묻는 질문</a></p></div></section>'
    il_ld = {'@context': 'https://schema.org', '@type': 'ItemList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': f'{SITE}/guide/{g["slug"]}/', 'name': g['title']} for i, g in enumerate(GUIDES)]}
    write('/guide/', f'공장 가이드 | 공장 임대·매매·공장등록·산업단지 정리 - {BRAND}', '공장 임대 계약 전 확인할 것, 공장등록 기준, 용도지역별 공장 입지, 지식산업센터와 산업단지 입주 조건, 전력·층고, 중개보수까지 공장 구하는 데 필요한 가이드.',
          body, crumbs=[('홈', '/'), ('공장 가이드', None)], jsonld=[il_ld], kind='guide-hub', active='/guide/', priority=0.8, freq='weekly')
    from fpsite import COMPANY as C
    for g in GUIDES:
        p = f'/guide/{g["slug"]}/'
        crumbs = [('홈', '/'), ('공장 가이드', '/guide/'), (g['title'], None)]
        bodyh = g['body'].replace('{broker}', C['broker'])
        heads = re.findall(r'<h2(?: id="([^"]+)")?>(.*?)</h2>', bodyh)
        k = 0
        def add_id(m):
            nonlocal k
            k += 1
            if 'id=' in m.group(0):
                return m.group(0)
            return f'<h2 id="s{k}">{m.group(1)}</h2>'
        bodyh = re.sub(r'<h2(?: id="[^"]+")?>(.*?)</h2>', add_id, bodyh)
        heads = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', bodyh)
        toc = '<nav class="box toc"><h3>목차</h3><ol>' + ''.join(f'<li><a href="#{i}">{re.sub("<[^>]+>", "", t)}</a></li>' for i, t in heads) + '</ol></nav>'
        rel = [x for x in GUIDES if x['slug'] != g['slug'] and x['cat'] == g['cat']][:3] + [x for x in GUIDES if x['slug'] != g['slug'] and x['cat'] != g['cat']][:3]
        relh = ''.join(f'<li><a class="link" href="/guide/{x["slug"]}/">{esc(x["title"])}</a></li>' for x in rel[:5])
        terms = [t for t in GLOSSARY if t[2] == g['slug']][:6]
        termh = ('<div class="box"><h3>이 글의 용어</h3><ul class="small" style="padding-left:18px;margin:0">' + ''.join(f'<li><a class="link" href="/glossary/#{re.sub(r"\s+", "-", t[0])}">{esc(t[0])}</a></li>' for t in terms) + '</ul></div>') if terms else ''
        lds = [{'@context': 'https://schema.org', '@type': 'Article', 'headline': g['title'], 'description': g['desc'], 'image': f'{SITE}/img/{g["img"]}.webp', 'datePublished': g['date'], 'dateModified': TODAY,
                'author': {'@type': 'Organization', 'name': BRAND, 'url': SITE + '/'}, 'publisher': {'@id': SITE + '/#org'}, 'mainEntityOfPage': SITE + p, 'inLanguage': 'ko-KR',
                'about': g['cat'], 'speakable': {'@type': 'SpeakableSpecification', 'cssSelector': ['.answer p']}}]
        if g.get('faq'):
            lds.append(faq_ld(g['faq']))
        if g.get('howto'):
            lds.append({'@context': 'https://schema.org', '@type': 'HowTo', 'name': g['title'], 'step': [{'@type': 'HowToStep', 'position': i + 1, 'name': s_, 'text': s_} for i, s_ in enumerate(g['howto'])]})
        body = f'''<section class="ph"><div class="wrap narrow">{crumbs_html(crumbs)}<span class="badge orange">{esc(g["cat"])}</span><h1 class="mt1">{esc(g["title"])}</h1><p class="lead">{esc(g["desc"])}</p><p class="small muted mt2 mb0">{BRAND} 편집팀 · 업데이트 {TODAY}</p></div></section>
<section class="sec" style="padding-top:28px"><div class="wrap layout"><article>
<div class="answer"><b>핵심 답변</b><p>{esc(g["answer"])}</p></div>
<figure>{img(g["img"], g["title"] + " 관련 이미지 (AI 연출)", sizes="(max-width:900px) 100vw, 800px")}<figcaption>이해를 돕기 위한 AI 연출 이미지입니다.</figcaption></figure>
<div class="prose">{bodyh}</div>
{('<h2 class="mt4">자주 묻는 질문</h2>' + faq_html(g["faq"])) if g.get("faq") else ''}
<div class="mt3">{LAW_NOTE}</div>
<div class="box cta-box mt3"><h3>혼자 확인하기 어렵다면</h3><p>조건을 남기시면 맞는 공장을 찾아 드리고, 봐 둔 공장은 계약 전에 12가지를 확인해 드립니다.</p><a class="btn btn-o" href="/find/" data-ev="guide_find">공장 찾기 의뢰</a> <a class="btn btn-l" style="background:transparent;color:#fff;border-color:#4A6A93" href="/verify/">계약 전 검증</a></div>
</article><aside class="aside">{toc}{termh}<div class="box"><h3>함께 보면 좋은 글</h3><ul class="small" style="padding-left:18px;margin:0">{relh}</ul></div>
<div class="box"><h3>커뮤니티에 물어보기</h3><p class="small muted">비슷한 경험이 있는 분들께 직접 물어보세요.</p><a class="btn btn-l btn-sm" href="/community/write/?board=qna">질문 올리기</a></div></aside></div></section>'''
        write(p, f'{g["title"]} - {BRAND}', g['desc'], body, crumbs=crumbs, jsonld=lds, kind='guide', active='/guide/', priority=0.8, freq='monthly', og=f'/img/{g["img"]}.webp')

    # glossary
    items = sorted(GLOSSARY, key=lambda t: t[0])
    gl = ''.join(f'<div class="box mt2" id="{re.sub(r"\s+", "-", t)}"><h3>{esc(t)}</h3><p class="mb0">{esc(d)}</p><a class="link small" href="/guide/{s}/">관련 가이드 →</a></div>' for t, d, s in items)
    idx = ' · '.join(f'<a class="link" href="#{re.sub(r"\s+", "-", t)}">{esc(t)}</a>' for t, _, _ in items)
    dts = {'@context': 'https://schema.org', '@type': 'DefinedTermSet', 'name': '공장 용어사전', 'url': SITE + '/glossary/',
           'hasDefinedTerm': [{'@type': 'DefinedTerm', 'name': t, 'description': d, 'url': f'{SITE}/glossary/#{re.sub(r"\s+", "-", t)}'} for t, d, _ in items]}
    body = page_head('공장 용어사전', f'공장 계약과 인허가에서 자주 나오는 말 {len(items)}개를 쉽게 풀었습니다.', [('홈', '/'), ('공장 가이드', '/guide/'), ('용어사전', None)]) + f'<section class="sec" style="padding-top:28px"><div class="wrap narrow"><p class="small">{idx}</p>{gl}</div></section>'
    write('/glossary/', f'공장 용어사전 | 공장등록·계획입지·유효 층고·계약전력 뜻 - {BRAND}', '공장등록, 공장건축면적, 계획입지, 개별입지, 지식산업센터, 용도지역, 유효 층고, 바닥하중, 계약전력, 배출시설, 원상복구 등 공장 용어의 뜻.',
          body, crumbs=[('홈', '/'), ('공장 가이드', '/guide/'), ('용어사전', None)], jsonld=[dts], kind='glossary', active='/guide/', priority=0.6)
    # faq
    body = page_head('자주 묻는 질문', '서비스 이용과 공장 데이터, 회원과 포인트에 관한 질문을 모았습니다.', [('홈', '/'), ('자주 묻는 질문', None)]) + f'<section class="sec" style="padding-top:28px"><div class="wrap narrow">{faq_html(FAQ)}<div class="box mt3"><h3>찾는 답이 없나요?</h3><p class="small muted">커뮤니티 공장 Q&A에 질문하거나 이메일로 문의해 주세요.</p><a class="btn btn-p btn-sm" href="/community/write/?board=qna">질문하기</a> <a class="btn btn-l btn-sm" href="mailto:{C["email"]}">이메일 문의</a></div></div></section>'
    write('/faq/', f'자주 묻는 질문 - {BRAND}', '공장백서 이용, 공장 찾기 의뢰 비용, 검증 리포트, 공장 데이터 출처, 정보 정정, 회원과 포인트에 관한 자주 묻는 질문.', body,
          crumbs=[('홈', '/'), ('자주 묻는 질문', None)], jsonld=[faq_ld(FAQ)], kind='faq', active='/guide/', priority=0.6)

    # -------------------------------------------------------------- search index
    idx = []
    for r in regions:
        idx.append(['r', r['sido'], f'/region/{r["slug"]}/', f'{r["short"]} 공장 {r["agg"]["n"]:,}', '', r['agg']['n']])
    for s in sggs:
        r = reg_by[s['sido']]
        idx.append(['r', f'{r["short"]} {s["sgg"]}', f'/region/{r["slug"]}/{s["slug"]}/', f'{s["sido"]} 공장 {s["n"]:,}', '', s['n']])
    for d in divs:
        idx.append(['i', f'{d["name"]} 제조업', f'/industry/d/{d["slug"]}/', f'KSIC {d["div"]} · {d["agg"]["n"]:,}곳', '', d['agg']['n']])
    for c in codes:
        idx.append(['i', c['name'], f'/industry/{c["code"]}/', f'KSIC {c["code"]} · {c["agg"]["n"]:,}곳', '', c['agg']['n']])
    for c in complexes:
        idx.append(['c', c['name'] if c['name'].endswith('단지') else f'{c["name"]} {c["type_full"]}', f'/complex/{c["id"]}/', f'{c["sido"]} {c["sgg"]} · {c["type"]}', '', c['tenants'] or 1])
    for k in kics:
        idx.append(['k', k['name'], f'/kic/{k["id"]}/', f'{k["sido"]} {k["sgg"]} 지식산업센터', '', 2])
    for g in GUIDES:
        idx.append(['g', g['title'], f'/guide/{g["slug"]}/', g['cat'] + ' ' + g['desc'][:60], '', 500])
    for t, d, s in GLOSSARY:
        idx.append(['t', t, f'/glossary/#{re.sub(r"\s+", "-", t)}', d[:60], '', 300])
    for n, h, d in [('공장 찾기 의뢰', '/find/', '공장 임대 매매 의뢰'), ('계약 전 검증 리포트', '/verify/', '검증 체크 확인'), ('업종 조건 계산기', '/tools/calculator/', '전력 층고 하중 계산'),
                    ('계약 전 체크리스트', '/tools/checklist/', '점검표 인쇄'), ('진행 조회', '/track/', '접수번호'), ('공실 등록', '/owners/', '공장주 건물주 중개사'), ('커뮤니티', '/community/', '게시판 질문'), ('랭킹', '/ranking/', '포인트 등급'), ('입지 탐색기', '/explore/', '업종 지역 순위 특화도 어디'), ('지역 비교', '/compare/', '시군구 비교'), ('상황별 길잡이', '/start/', '처음 시작 진단 순서'), ('검증 리포트 예시', '/verify/sample/', '샘플 결과물'), ('관심 목록', '/saved/', '찜 최근 본')]:
        idx.append(['p', n, h, d, '', 1000])
    with open(os.path.join(PUB, 'data', 'search.json'), 'w', encoding='utf-8') as f:
        json.dump(idx, f, ensure_ascii=False, separators=(',', ':'))
    return idx
