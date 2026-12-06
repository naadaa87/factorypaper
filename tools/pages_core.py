# -*- coding: utf-8 -*-
from fpsite import *  # noqa
from content import GUIDES, FAQ, GLOSSARY

def S(name):
    return f'<script src="/assets/{name}.js?v={VER}" defer></script>'

def opts(name, items, typ='radio', checked=None):
    out = []
    for it in items:
        v, lb = (it if isinstance(it, tuple) else (it, it))
        c = ' checked' if checked and v in checked else ''
        out.append(f'<label class="opt"><input type="{typ}" name="{name}" value="{esc(v)}"{c}><span>{esc(lb)}</span></label>')
    return '<div class="opts">' + ''.join(out) + '</div>'

REGIONS_SHORT = ['서울', '경기 남부', '경기 북부', '경기 서부(시흥·안산·김포)', '인천', '충북', '충남·세종', '대전', '강원', '부산', '울산', '경남', '대구', '경북', '광주', '전남', '전북', '제주', '지역 무관']
INDUSTRY_PICK = ['식품', '화장품', '봉제·의류', '인쇄', '목공·가구', '금속·기계 가공', '플라스틱·고무', '전자·전기 조립', '화학', '기계·장비', '자동차 부품', '포장·물류 가공', '기타']

def contact_fields(prefix=''):
    return f'''
<div class="row2"><div class="field"><label for="{prefix}name">이름<span class="req">*</span></label><input class="in" id="{prefix}name" name="name" required maxlength="40" autocomplete="name"></div>
<div class="field"><label for="{prefix}company">회사명</label><input class="in" id="{prefix}company" name="company" maxlength="60" autocomplete="organization"></div></div>
<div class="row2"><div class="field"><label for="{prefix}phone">연락처<span class="req">*</span></label><input class="in" id="{prefix}phone" name="phone" required inputmode="tel" maxlength="20" placeholder="010-0000-0000" autocomplete="tel"></div>
<div class="field"><label for="{prefix}email">이메일</label><input class="in" id="{prefix}email" name="email" type="email" maxlength="80" autocomplete="email"></div></div>
<div class="field"><span class="lb">연락받기 편한 시간</span>{opts('contact_time', ['오전', '오후', '저녁', '언제든'], 'radio', ['언제든'])}</div>
<label class="agree"><input type="checkbox" name="agree" value="1" required><span><b>[필수]</b> 의뢰 처리를 위한 개인정보 수집·이용에 동의합니다. (이름·연락처·이메일·의뢰 내용, 처리 완료 후 3년 보관) <a class="link" href="/privacy/" target="_blank">자세히</a></span></label>
<label class="agree"><input type="checkbox" name="agree_third" value="1"><span>[선택] 매물 제안을 위해 제휴 개업공인중개사({COMPANY["broker"]})에게 연락처와 조건을 제공하는 데 동의합니다. 동의하지 않으면 공장백서 담당자만 연락드립니다.</span></label>
<label class="agree"><input type="checkbox" name="marketing" value="1"><span>[선택] 새 매물·지원사업 소식을 받아 보겠습니다.</span></label>'''

def wizard(form_id, kind, steps, submit_label, done_title, done_desc):
    tops = ''.join(f'<span class="{"on" if i == 0 else ""}">{i + 1}. {esc(t)}</span>' for i, (t, _) in enumerate(steps))
    bodies = ''.join(f'<div class="wz-step{" on" if i == 0 else ""}" data-step="{i}">{b}</div>' for i, (_, b) in enumerate(steps))
    return f'''<form class="wizard" id="{form_id}" data-api="/api/requests" data-kind="{kind}" novalidate>
<div class="wz-top">{tops}</div>
<div class="wz-body">{bodies}<div class="msg err hide" data-err></div></div>
<div class="wz-foot"><button type="button" class="btn btn-l" data-prev disabled>이전</button><button type="button" class="btn btn-p" data-next>다음</button><button type="submit" class="btn btn-o hide" data-submit>{esc(submit_label)}</button></div>
<div class="done-card hide" data-done><div style="font-size:42px">✅</div><h2>{esc(done_title)}</h2><p class="muted">{done_desc}</p><div class="code" data-code></div><p class="small muted">접수번호와 연락처 뒤 4자리로 <a class="link" href="/track/">진행 조회</a>에서 확인할 수 있습니다.</p><div class="mt2" data-done-extra></div><a class="btn btn-l mt2" href="/">처음으로</a></div>
</form>'''

CHECK12 = [
    ('법적 조건', '⚖️', ['용도지역·지구', '건축물 용도', '공장등록 가능성', '산업단지 요건', '환경 인허가']),
    ('물리적 조건', '🏗️', ['전력 용량과 증설', '층고·바닥하중', '진입로·하역', '용수·배수·가스']),
    ('계약 조건', '📄', ['권리관계', '임대차 조건·특약', '운영 위험(민원·침수 등)']),
]

def check12_html():
    n = 0
    out = []
    for g, e, items in CHECK12:
        lis = ''
        for it in items:
            n += 1
            lis += f'<li><b>{n}</b><span>{esc(it)}</span></li>'
        out.append(f'<div class="grp"><h3>{e} {esc(g)}</h3><ol>{lis}</ol></div>')
    return '<div class="check12">' + ''.join(out) + '</div>'

def build_core(A, images):
    nat = A['nat']
    total = A['total']
    n_cx = len(A['complexes'])
    n_kic = len(A['kics'])
    alt_home = {'ko': '/', 'en': '/en/', 'zh': '/zh/', 'ja': '/ja/'}

    # ------------------------------------------------------------------ HOME
    top_regions = sorted(A['regions'], key=lambda r: -r['agg']['n'])
    top_sgg = sorted(A['sggs'], key=lambda s: -s['n'])[:12]
    top_codes = A['codes'][:12]
    guides_cards = ''.join(f'''<a class="card card-img" href="/guide/{g["slug"]}/">{img(g["img"] + "-s", g["title"], sizes="(max-width:600px) 100vw, 33vw")}<div class="bd"><span class="badge orange">{esc(g["cat"])}</span><h3 class="mt1">{esc(g["title"])}</h3></div></a>''' for g in GUIDES[:6])
    ind_cards = ''
    for pid, name, href in [('p11', '식품 제조', '/industry/d/food/'), ('p12', '화장품 제조', '/industry/d/chemical/'), ('p13', '봉제·의류', '/industry/d/apparel/'), ('p14', '인쇄', '/industry/d/printing/'),
                            ('p15', '목공·가구', '/industry/d/furniture/'), ('p16', '금속 가공', '/industry/d/fabricated-metal/'), ('p17', '플라스틱 사출', '/industry/d/rubber-plastic/'), ('p18', '전자 조립', '/industry/d/electronics/')]:
        ind_cards += f'<a class="card card-img" href="{href}">{img(pid + "-s", name + " 공장 현장", sizes="(max-width:600px) 50vw, 25vw")}<div class="bd"><h3 class="mb0">{esc(name)}</h3></div></a>'
    region_tiles = ''.join(f'<a class="tile" href="/region/{r["slug"]}/"><b>{esc(r["short"])}</b><span>{fmt(r["agg"]["n"])}</span></a>' for r in top_regions)
    sgg_tiles = ''.join(f'<a class="tile" href="/region/{s["sido_slug"]}/{s["slug"]}/"><b>{esc(s["sgg"])}</b><span>{fmt(s["n"])}</span></a>' for s in top_sgg)
    code_tiles = ''.join(f'<a class="tile" href="/industry/{c["code"]}/"><b style="font-weight:600;font-size:14px">{esc(c["name"])}</b><span>{fmt(c["agg"]["n"])}</span></a>' for c in top_codes)
    import math as _m
    POS = {'인천': (1, 1), '서울': (1, 2), '경기': (1, 3), '강원': (1, 4), '충남': (2, 1), '세종': (2, 2), '충북': (2, 3), '경북': (2, 4),
           '전북': (3, 1), '대전': (3, 2), '대구': (3, 3), '울산': (3, 4), '전남': (4, 1), '광주': (4, 2), '경남': (4, 3), '부산': (4, 4), '제주': (5, 1)}
    _lo = _m.log(min(r['agg']['n'] for r in A['regions'])); _hi = _m.log(max(r['agg']['n'] for r in A['regions']))
    carto = '<div class="carto" role="list" aria-label="시도별 공장 수 지도">'
    for r in A['regions']:
        rr, cc = POS[r['short']]
        o = 0.12 + 0.88 * (_m.log(r['agg']['n']) - _lo) / (_hi - _lo)
        carto += f'<a role="listitem" class="{"lt" if o < 0.5 else ""}" style="grid-row:{rr};grid-column:{cc};--o:{o:.2f}" href="/region/{r["slug"]}/" title="{esc(r["sido"])} 등록공장 {r["agg"]["n"]:,}곳">{esc(r["short"])}<small>{fmt(r["agg"]["n"])}</small></a>'
    carto += '</div>'
    home_faq = FAQ[:6]
    body = f'''
<section class="hero"><div class="wrap hero-grid">
<div>
<span class="eyebrow"><i></i>전국 등록공장 {fmt(total)}곳 · 산업단지 {fmt(n_cx)}곳 · 지식산업센터 {fmt(n_kic)}곳</span>
<h1>공장을 찾을 때도,<br>계약하기 전에도 <em>공장백서</em></h1>
<p class="lead">조건을 남기면 맞는 공장을 찾아 드리고, 봐 둔 공장은 계약 전에 12가지를 확인해 드립니다. 전국 공장 데이터는 누구나 무료로 볼 수 있습니다.</p>
<button type="button" class="search mt3 search-btn" data-open-search aria-label="검색 열기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="ph-t">지역·업종·산업단지·회사명으로 검색</span><span class="btn btn-p">검색</span></button>
<div class="chips">{''.join(f'<button type="button" class="chip" data-chip-q="{q}">{q}</button>' for q in ['화성시', '금형', '시화', '지식산업센터 성수', '식료품', '김포', '배전반'])}</div>
</div>
<div class="hero-cards">
<a class="hero-card" href="/find/" data-ev="home_find">{img('p01-s', '공장 셔터가 열린 소형 공장 외관', eager=True, sizes='150px')}<div class="bd"><span class="tag">공장을 찾고 있어요</span><h3>공장 찾기 의뢰</h3><p>업종과 지역, 면적, 설비 조건만 남기세요. 맞는 후보를 비교표로 정리해 드립니다.</p><span class="go">무료로 의뢰하기 →</span></div></a>
<a class="hero-card" href="/verify/" data-ev="home_verify">{img('p03-s', '현장에서 서류를 대조하는 검증 담당자', eager=True, sizes='150px')}<div class="bd"><span class="tag">봐 둔 공장이 있어요</span><h3>계약 전 검증</h3><p>용도지역, 공장등록, 전력, 층고, 진입로, 권리관계까지 12가지를 근거와 함께 판정합니다.</p><span class="go">검증 신청하기 →</span></div></a>
</div>
</div>
<div class="wrap mt4"><div class="stats">
<div class="stat"><b>{fmt(total)}</b><span>전국 등록공장 명부 (2026.6.30)</span></div>
<div class="stat"><b>{fmt(len(A["sggs"]))}</b><span>시군구별 공장 통계</span></div>
<div class="stat"><b>{fmt(n_cx)}</b><span>산업단지 분양·입주 현황</span></div>
<div class="stat"><b>{fmt(n_kic)}</b><span>지식산업센터 위치·규모</span></div>
</div></div></section>

<section id="home-recent" class="sec hide" style="padding:36px 0 0"></section>

<section class="sec" style="padding-bottom:36px"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">어떤 상황이신가요?</span><h2>상황에 맞는 길부터 안내해 드릴게요</h2></div><a class="link" href="/start/" data-ev="home_start">30초 진단으로 할 일 순서 받기 →</a></div>
<div class="situ">
<a href="/start/?s=first" data-ev="situ_first"><div class="e">🌱</div><h3>첫 공장을 구해요</h3><p>무엇부터 정해야 할지 모르겠다면. 업종 조건 정리부터 순서대로 안내합니다.</p><span class="go">길잡이 보기 →</span></a>
<a href="/start/?s=move" data-ev="situ_move"><div class="e">🚚</div><h3>이전·확장을 준비해요</h3><p>지금 공장의 불편을 기준으로 지역과 조건을 다시 잡아 드립니다.</p><span class="go">길잡이 보기 →</span></a>
<a href="/verify/" data-ev="situ_verify"><div class="e">🔎</div><h3>봐 둔 공장이 있어요</h3><p>계약 전에 12가지를 확인합니다. 어떤 결과물인지 예시부터 보세요.</p><span class="go">검증 알아보기 →</span></a>
<a href="/owners/" data-ev="situ_owner"><div class="e">🏭</div><h3>공장을 내놓고 싶어요</h3><p>공실 정보를 남기면 조건이 맞는 의뢰와 연결합니다.</p><span class="go">공실 등록 →</span></a>
</div>
<div class="tools mt3">
<a class="tool" href="/explore/" data-ev="tool_explore"><span class="ic">🧭</span><div><h3>입지 탐색기</h3><p>내 업종 공장이 모인 지역 순위</p></div></a>
<a class="tool" href="/compare/" data-ev="tool_compare"><span class="ic">⚖️</span><div><h3>지역 비교</h3><p>시군구 4곳까지 나란히</p></div></a>
<a class="tool" href="/tools/calculator/" data-ev="tool_calc"><span class="ic">🧮</span><div><h3>업종 조건 계산기</h3><p>필요 전력·층고·하중</p></div></a>
<a class="tool" href="/tools/checklist/" data-ev="tool_check"><span class="ic">📋</span><div><h3>계약 전 체크리스트</h3><p>답사 때 쓰는 25항목</p></div></a>
</div>
</div></section>

<section class="sec"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">WHY 공장백서</span><h2>매물 목록보다 먼저 필요한 건 확인입니다</h2></div></div>
<div class="grid g4">
<div class="card"><h3>📐 조건부터 정리</h3><p>업종 코드와 설비 목록으로 필요한 전력, 층고, 하중, 진입 차량을 먼저 계산합니다.</p></div>
<div class="card"><h3>🧭 후보를 같은 기준으로</h3><p>후보 공장 2~3곳을 같은 표에 놓고 비교합니다. 임대료 뒤에 숨은 공사비까지 보입니다.</p></div>
<div class="card"><h3>✅ 계약 전 12가지 판정</h3><p>적합·조건부·부적합·미확인으로 판정하고 근거 서류와 실측 사진을 함께 드립니다.</p></div>
<div class="card"><h3>🔓 데이터는 무료 공개</h3><p>가입하지 않아도 지역·업종·산업단지별 공장 현황을 모두 볼 수 있습니다.</p></div>
</div></div></section>

<section class="sec sec-alt"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">HOW IT WORKS</span><h2>의뢰부터 입주까지 네 단계</h2></div><a class="link" href="/process/">진행 절차 자세히 →</a></div>
<div class="steps">
<div class="step"><h3>조건 의뢰</h3><p>무엇을 만들고, 어디에, 얼마나 필요한지 4단계 양식으로 남깁니다. 모르는 항목은 '모름'으로 두셔도 됩니다.</p></div>
<div class="step"><h3>후보 제안</h3><p>조건에 맞는 후보를 찾아 비교표로 보내 드립니다. 원하시면 현장 답사에 동행합니다.</p></div>
<div class="step"><h3>계약 전 검증</h3><p>마음에 드는 곳은 12가지 항목을 서류와 현장에서 확인해 리포트로 정리합니다.</p></div>
<div class="step"><h3>계약·입주 세팅</h3><p>특약 정리, 전력 증설 조율, 공장등록과 인허가 연결, 공간 세팅까지 이어서 돕습니다.</p></div>
</div></div></section>

<section class="sec"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">계약 전 검증 12항목</span><h2>계약서에 도장 찍기 전에 이것만은</h2><p>항목마다 <span class="badge ok">적합</span> <span class="badge warn">조건부</span> <span class="badge bad">부적합</span> <span class="badge">미확인</span> 중 하나로 판정합니다.</p></div><a class="btn btn-o" href="/verify/" data-ev="home_verify2">검증 신청</a></div>
{check12_html()}
</div></section>

<section class="sec sec-alt"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">공장 데이터</span><h2>지역별로 보는 전국 공장</h2><p>시도를 누르면 시군구별 공장 수, 많은 업종, 산업단지와 지식산업센터가 나옵니다.</p></div><a class="link" href="/region/">전체 지역 →</a></div>
<div class="grid g2" style="align-items:start"><div>{carto}<p class="xs muted mt1">색이 진할수록 등록공장이 많은 지역입니다.</p></div>
<div><h3>공장이 많은 시군구</h3><div class="tiles" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">{sgg_tiles}</div>
<p class="mt2"><a class="btn btn-l btn-sm" href="/explore/">업종으로 지역 찾기</a> <a class="btn btn-l btn-sm" href="/compare/">지역 비교하기</a></p></div></div>
<h3 class="mt4">공장이 많은 업종</h3><div class="tiles">{code_tiles}</div>
</div></section>

<section class="sec"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">업종별 공장</span><h2>무엇을 만드시나요?</h2><p>업종마다 필요한 공장 조건이 다릅니다. 업종을 고르면 지역 분포와 평균 면적, 자가·임대 비율을 볼 수 있습니다.</p></div><a class="link" href="/industry/">업종 전체 →</a></div>
<div class="grid g4">{ind_cards}</div>
</div></section>

<section class="sec sec-alt"><div class="wrap">
<div class="sec-hd"><div><span class="kicker">공장 가이드</span><h2>공장 구할 때 많이 묻는 것들</h2></div><a class="link" href="/guide/">가이드 전체 →</a></div>
<div class="grid g3">{guides_cards}</div>
</div></section>

<section class="sec"><div class="wrap">
<div class="grid g2" style="align-items:center">
<div><span class="kicker">커뮤니티 · 랭킹</span><h2>공장 이야기를 나누면 등급이 오릅니다</h2>
<p class="muted">질문에 답하고 채택받으면 포인트가 쌓이고, 견습생에서 명장까지 등급이 올라갑니다. 출석, 퀴즈, 후기 작성으로도 배지를 모을 수 있습니다.</p>
<div class="lvl-grid mt3" style="grid-template-columns:repeat(6,1fr)">{''.join(f'<div class="lvl" style="padding:12px 6px"><div class="ic" style="background:{c};width:36px;height:36px;font-size:13px">{i}</div><b style="font-size:13px">{n}</b></div>' for i, n, c in [(1, '견습생', '#94A3B8'), (2, '기능공', '#64748B'), (3, '반장', '#0EA5E9'), (4, '주임', '#2563EB'), (5, '공장장', '#1E3A8A'), (6, '명장', '#F26B1D')])}</div>
<div class="mt3" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-p" href="/community/">커뮤니티 가기</a><a class="btn btn-l" href="/levels/">등급·배지 안내</a><a class="btn btn-l" href="/quiz/">오늘의 퀴즈</a></div></div>
<div class="box"><h3>지금 커뮤니티에서는</h3><div id="home-posts" class="plist"><p class="muted small" style="padding:14px 0">불러오는 중…</p></div></div>
</div></div></section>

<section class="sec sec-alt"><div class="wrap narrow">
<div class="sec-hd"><div><span class="kicker">FAQ</span><h2>자주 묻는 질문</h2></div><a class="link" href="/faq/">전체 보기 →</a></div>
{faq_html(home_faq)}
</div></section>

<section class="sec"><div class="wrap"><div class="box cta-box" style="padding:36px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap">
<div><h2 style="color:#fff;margin:0 0 6px">조건만 남기면, 공장은 저희가 찾습니다</h2><p class="mb0">의뢰는 무료입니다. 담당자가 내용을 확인한 뒤 연락드립니다.</p></div>
<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-o btn-lg" href="/find/" data-ev="home_find_bottom">공장 찾기 의뢰</a><a class="btn btn-l btn-lg" href="/verify/">계약 전 검증</a></div>
</div></div></section>
'''
    site_ld = {'@context': 'https://schema.org', '@type': 'WebSite', '@id': SITE + '/#website', 'name': BRAND, 'alternateName': BRAND_EN, 'url': SITE + '/', 'inLanguage': 'ko-KR',
               'publisher': {'@id': SITE + '/#org'},
               'potentialAction': {'@type': 'SearchAction', 'target': {'@type': 'EntryPoint', 'urlTemplate': SITE + '/search/?q={search_term_string}'}, 'query-input': 'required name=search_term_string'}}
    svc_ld = {'@context': 'https://schema.org', '@type': 'Service', 'name': '공장 찾기 의뢰·계약 전 검증', 'serviceType': '공장 임대·매매 입지 탐색 및 계약 전 검증', 'provider': {'@id': SITE + '/#org'},
              'areaServed': 'KR', 'hasOfferCatalog': {'@type': 'OfferCatalog', 'name': '공장백서 서비스', 'itemListElement': [
                  {'@type': 'Offer', 'itemOffered': {'@type': 'Service', 'name': '공장 찾기 의뢰'}, 'price': '0', 'priceCurrency': 'KRW'},
                  {'@type': 'Offer', 'itemOffered': {'@type': 'Service', 'name': '계약 전 검증 리포트'}},
                  {'@type': 'Offer', 'itemOffered': {'@type': 'Service', 'name': '업종 조건 계산기'}, 'price': '0', 'priceCurrency': 'KRW'}]}}
    write('/', f'{BRAND} | 공장 찾기·공장 임대·계약 전 검증, 전국 공장 데이터', f'공장 임대·매매를 찾는 기업과 창업자를 위한 {BRAND}. 조건을 남기면 맞는 공장을 찾아 드리고, 계약 전에 용도지역·공장등록·전력·층고 등 12가지를 확인합니다. 전국 등록공장 {fmt(total)}곳, 산업단지 {n_cx}곳 데이터를 무료로 보세요.',
          body, jsonld=[org_ld(), site_ld, svc_ld, faq_ld(home_faq)], alt=alt_home, kind='home', priority=1.0, freq='daily', scripts=S('home'))

    # ------------------------------------------------------------------ FIND
    step1 = f'''
<div class="field"><span class="lb">거래 방식<span class="req">*</span></span>{opts('deal', ['임대', '매매', '둘 다 검토'], 'radio')}</div>
<div class="field"><span class="lb">어떤 상황인가요?</span>{opts('purpose', ['첫 공장 마련', '확장 이전', '추가 공장(2공장)', '단기 생산 공간', '창고 겸 작업장'], 'radio')}</div>
<div class="field"><span class="lb">업종<span class="req">*</span></span>{opts('industry', INDUSTRY_PICK, 'radio')}<div class="hint">한국표준산업분류 코드를 알면 아래에 적어 주세요. 몰라도 괜찮습니다.</div></div>
<div class="row2"><div class="field"><label for="f-product">만드는 제품</label><input class="in" id="f-product" name="product" maxlength="80" placeholder="예) 스테인리스 주방용품, 수제 쿠키"></div>
<div class="field"><label for="f-ksic">업종 코드 (선택)</label><input class="in" id="f-ksic" name="ksic" maxlength="20" placeholder="예) 25934"></div></div>'''
    step2 = f'''
<div class="field"><span class="lb">희망 지역<span class="req">*</span> <span class="muted small">(여러 곳 선택 가능)</span></span>{opts('regions', REGIONS_SHORT, 'checkbox')}</div>
<div class="field"><label for="f-region-memo">구체적인 동네나 조건</label><input class="in" id="f-region-memo" name="region_memo" maxlength="100" placeholder="예) 화성 향남읍 근처, 고속도로 IC 10분 이내"></div>
<div class="row2"><div class="field"><label for="f-amin">필요 면적 (최소, 평)</label><input class="in" id="f-amin" name="area_min" inputmode="numeric" maxlength="6" placeholder="예) 80"></div>
<div class="field"><label for="f-amax">필요 면적 (최대, 평)</label><input class="in" id="f-amax" name="area_max" inputmode="numeric" maxlength="6" placeholder="예) 150"></div></div>
<div class="row2"><div class="field"><label for="f-budget">예산</label><input class="in" id="f-budget" name="budget" maxlength="60" placeholder="예) 보증금 5천 / 월 300 이하, 매매 15억 이내"></div>
<div class="field"><span class="lb">입주 희망 시기</span><select class="sel" name="move_in"><option value="">선택</option><option>1개월 이내</option><option>3개월 이내</option><option>6개월 이내</option><option>6개월 이후</option><option>정해지지 않음</option></select></div></div>'''
    step3 = f'''
<p class="small muted">모르는 항목은 '모름'으로 두세요. 담당자가 설비 목록을 보고 함께 계산합니다. <a class="link" href="/tools/calculator/" target="_blank">업종 조건 계산기</a>로 미리 가늠해 볼 수도 있습니다.</p>
<div class="row2"><div class="field"><span class="lb">필요 전력</span><select class="sel" name="power"><option>모름</option><option>50kW 미만</option><option>50~100kW</option><option>100~300kW</option><option>300kW 이상</option></select></div>
<div class="field"><span class="lb">유효 층고</span><select class="sel" name="height"><option>모름</option><option>4m 이하도 가능</option><option>5m 이상</option><option>7m 이상</option><option>9m 이상</option></select></div></div>
<div class="row2"><div class="field"><span class="lb">호이스트</span>{opts('hoist', ['필요 없음', '필요(2.8t 이하)', '필요(5t 이상)', '모름'], 'radio')}</div>
<div class="field"><span class="lb">주로 드나드는 차량</span>{opts('vehicle', ['1톤 이하', '2.5~5톤', '11톤 이상·트레일러', '모름'], 'radio')}</div></div>
<div class="field"><span class="lb">필요한 시설 <span class="muted small">(해당하는 것 모두)</span></span>{opts('facilities', ['급수·배수(세척)', '폐수 처리', '도시가스', '냉장·냉동', '집진·배기', '사무실', '주차 공간', '야간 작업'], 'checkbox')}</div>
<div class="field"><span class="lb">소음·냄새·분진</span>{opts('odor_noise', ['거의 없음', '조금 있음', '많음(배출시설 있음)', '모름'], 'radio')}</div>'''
    step4 = f'''
<div class="field"><label for="f-memo">더 알려 주실 내용</label><textarea class="ta" id="f-memo" name="memo" maxlength="2000" placeholder="설비 목록, 현재 공장의 불편한 점, 꼭 피하고 싶은 조건 등을 적어 주세요."></textarea></div>
{contact_fields('f-')}'''
    form = wizard('find-form', 'find', [('무엇을', step1), ('어디에·얼마나', step2), ('설비 조건', step3), ('연락·동의', step4)], '공장 찾기 의뢰하기',
                  '의뢰가 접수됐습니다', '담당자가 내용을 확인한 뒤 영업일 기준 1~2일 안에 연락드립니다.')
    faq_find = [('의뢰하면 비용이 드나요?', '의뢰와 후보 제안은 무료입니다. 계약이 성사되면 제휴 개업공인중개사와 법정 한도 안에서 협의한 중개보수가 발생할 수 있습니다.'),
                ('조건을 잘 모르는데 의뢰해도 되나요?', '네. 모르는 항목은 비워 두시면 담당자가 통화로 함께 정리합니다.'),
                ('몇 곳이나 제안받을 수 있나요?', '조건에 맞는 후보를 보통 3곳 안팎으로 추려 같은 기준의 비교표로 드립니다. 조건이 까다로우면 대기 의뢰로 두고 새 매물이 나오면 알려 드립니다.')]
    body = page_head('공장 찾기 의뢰', '업종과 지역, 면적, 설비 조건을 남기시면 맞는 공장을 찾아 비교표로 정리해 드립니다. 의뢰는 무료이고 3분이면 됩니다.', [('홈', '/'), ('공장 찾기 의뢰', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap layout"><div>{form}</div>
<aside class="aside">
<div class="box"><h3>진행 순서</h3><ol class="small" style="padding-left:18px;margin:0;color:var(--ink-2)"><li>의뢰 접수 후 담당자 확인 전화</li><li>조건에 맞는 후보 탐색</li><li>후보 비교표 전달</li><li>현장 답사(원하면 동행)</li><li>계약 전 검증 → 계약</li></ol></div>
<div class="box">{img('i06-s', '후보 공장 비교 일러스트', sizes='320px')}<h3 class="mt2">후보는 같은 기준으로 비교합니다</h3><p class="small muted mb0">반입구 폭, 하역 공간, 전력, 층고를 한 표에 놓고 봅니다.</p></div>
<div class="box"><h3>자주 묻는 질문</h3>{faq_html(faq_find)}</div>
</aside></div></section>'''
    write('/find/', f'공장 찾기 의뢰 | 공장 임대·매매 조건 의뢰 - {BRAND}', '업종·지역·면적·전력·층고 조건을 남기면 맞는 공장 임대·매매 후보를 찾아 비교표로 정리해 드립니다. 의뢰 무료, 3분이면 끝납니다.',
          body, crumbs=[('홈', '/'), ('공장 찾기 의뢰', None)], jsonld=[faq_ld(faq_find)], kind='find', active='/find/', priority=0.9, freq='weekly', scripts=S('forms'))

    # ------------------------------------------------------------------ VERIFY
    vstep1 = f'''
<div class="field"><label for="v-addr">공장 주소<span class="req">*</span></label><input class="in" id="v-addr" name="address" required maxlength="160" placeholder="도로명 또는 지번 주소"><div class="hint">호실이 있으면 함께 적어 주세요. 매물 링크가 있다면 아래 메모에 붙여 주세요.</div></div>
<div class="field"><span class="lb">검증 범위<span class="req">*</span></span>{opts('report_type', [('V-01 서류 검증', 'V-01 서류 검증 — 공적 서류로 법적·계약 조건 확인'), ('V-02 현장 검증', 'V-02 현장 검증 — 서류 + 현장 실측·사진'), ('V-03 인허가 사전 확인', 'V-03 인허가 사전 확인 — 업종별 등록·환경 인허가 가능성'), ('V-04 매수 실사', 'V-04 매수 실사 — 매수 전 종합 점검')], 'radio')}</div>
<div class="row2"><div class="field"><span class="lb">거래 방식</span>{opts('deal', ['임대', '매매'], 'radio')}</div>
<div class="field"><span class="lb">계약 일정</span><select class="sel" name="move_in"><option value="">선택</option><option>가계약 전</option><option>1주 이내 계약 예정</option><option>2주 이내 계약 예정</option><option>한 달 이후</option></select></div></div>'''
    vstep2 = f'''
<div class="field"><span class="lb">업종<span class="req">*</span></span>{opts('industry', INDUSTRY_PICK, 'radio')}</div>
<div class="field"><label for="v-product">만드는 제품·주요 설비</label><input class="in" id="v-product" name="product" maxlength="120" placeholder="예) CNC 선반 3대, 컴프레서 1대 / 식품 오븐 2대"></div>
<div class="field"><span class="lb">특히 걱정되는 점 <span class="muted small">(모두 선택)</span></span>{opts('concerns', ['업종이 들어갈 수 있는지', '공장등록이 되는지', '전력이 충분한지', '설비가 들어가는지', '화물차 진입', '배수·폐수', '권리관계(근저당 등)', '임대 조건·특약', '민원·침수'], 'checkbox')}</div>
<div class="field"><label for="v-memo">메모</label><textarea class="ta" id="v-memo" name="memo" maxlength="2000" placeholder="매물 링크, 중개사에게 들은 내용, 확인하고 싶은 구체적인 사항"></textarea></div>'''
    vstep3 = contact_fields('v-')
    vform = wizard('verify-form', 'verify', [('공장과 범위', vstep1), ('업종과 걱정', vstep2), ('연락·동의', vstep3)], '검증 신청하기',
                   '검증 신청이 접수됐습니다', '담당자가 범위와 일정, 금액을 확인해 연락드립니다. 금액은 착수 전에 알려 드리며 판정 결과와 상관없이 같습니다.')
    vfaq = [('검증 리포트에는 무엇이 들어가나요?', '12개 항목별 판정(적합·조건부·부적합·미확인), 판정 근거(공적 서류·실측값·사진), 계약 전에 해야 할 일과 특약 제안이 들어갑니다.'),
            ('부적합이 나오면 비용을 돌려받나요?', '리포트 비용은 판정 결과와 상관없이 같습니다. 대신 계약하지 않아도 될 이유를 근거와 함께 드리는 것이 리포트의 목적입니다.'),
            ('얼마나 걸리나요?', '서류 검증은 보통 2~3영업일, 현장 검증은 일정 조율 후 답사일로부터 2~3영업일 안에 드립니다. 급한 계약 일정이 있으면 접수 때 알려 주세요.'),
            ('검증과 중개를 같은 곳에서 하면 공정한가요?', '검증 담당과 중개 담당을 나누고, 리포트 비용은 중개 결과와 연동하지 않습니다. 이해관계가 있는 매물은 리포트에 그 사실을 밝힙니다.')]
    samples = ''.join(f'<div class="card card-img">{img(i, t + " 검증 장면", sizes="(max-width:600px) 50vw, 16vw")}<div class="bd"><h3 style="font-size:15px" class="mb0">{esc(t)}</h3></div></div>' for i, t in [('p19-s', '반입구 폭 실측'), ('p20-s', '보 아래 유효 높이'), ('p21-s', '전력 설비와 서류 대조'), ('p22-s', '세척 구역 배수로'), ('p23-s', '환기·집진 배관'), ('p24-s', '검증 결과 상담')])
    body = page_head('계약 전 검증 리포트', '봐 둔 공장이 있다면 계약서에 도장 찍기 전에 확인하세요. 법적 조건, 물리적 조건, 계약 조건 12가지를 서류와 현장에서 확인해 판정합니다.', [('홈', '/'), ('계약 전 검증', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap">
<div class="answer"><b>한 줄 요약</b><p>공장 계약 전에 용도지역·건축물 용도·공장등록 가능성·산업단지 요건·환경 인허가, 전력·층고와 하중·진입로·용수와 배수, 권리관계·임대차 조건·운영 위험을 확인해 항목별로 적합/조건부/부적합/미확인을 판정합니다.</p></div>
{check12_html()}
<div class="grid g6 mt3">{samples}</div>
<div class="layout mt4"><div><h2>검증 신청</h2>{vform}</div>
<aside class="aside">
<div class="box"><h3>검증 범위</h3><table class="tbl"><tbody>
<tr><td><b>V-01</b> 서류 검증</td><td class="small muted">토지이용계획, 건축물대장, 등기, 공장등록 현황</td></tr>
<tr><td><b>V-02</b> 현장 검증</td><td class="small muted">V-01 + 실측(층고·반입구·전력·배수)과 사진</td></tr>
<tr><td><b>V-03</b> 인허가 확인</td><td class="small muted">업종별 공장등록·환경 인허가 가능성</td></tr>
<tr><td><b>V-04</b> 매수 실사</td><td class="small muted">매수 전 법적·물리적 종합 점검</td></tr></tbody></table>
<p class="small muted mt2 mb0" id="price-note">금액은 범위와 거리에 따라 착수 전에 알려 드립니다.</p></div>
<div class="box">{img('i08-s', '검증 리포트 전달 일러스트', sizes='320px')}<p class="small muted mt2 mb0">판정에는 반드시 근거(서류·실측값·사진)를 붙입니다. 확인할 수 없는 항목은 '미확인'으로 남기고 이유를 적습니다.</p></div>
<div class="box"><h3>자주 묻는 질문</h3>{faq_html(vfaq)}</div>
</aside></div></div></section>'''
    howto = {'@context': 'https://schema.org', '@type': 'HowTo', 'name': '공장 계약 전 12가지 확인하는 법', 'step': [{'@type': 'HowToStep', 'name': it} for _, _, items in CHECK12 for it in items]}
    write('/verify/', f'공장 계약 전 검증 리포트 | 용도지역·공장등록·전력·층고 12가지 확인 - {BRAND}', '공장 임대·매매 계약 전에 용도지역, 건축물 용도, 공장등록 가능성, 전력, 층고·하중, 진입로, 배수, 권리관계 등 12가지를 서류와 현장에서 확인해 판정하는 검증 리포트.',
          body, crumbs=[('홈', '/'), ('계약 전 검증', None)], jsonld=[faq_ld(vfaq), howto], kind='verify', active='/verify/', priority=0.9, freq='weekly', scripts=S('forms'))

    # ------------------------------------------------------------------ TRACK
    body = page_head('진행 조회', '접수번호와 연락처 뒤 4자리를 넣으면 의뢰 진행 상황을 볼 수 있습니다.', [('홈', '/'), ('진행 조회', None)]) + '''
<section class="sec" style="padding-top:36px"><div class="wrap narrow">
<form id="track-form" class="box form"><div class="row2"><div class="field"><label for="t-code">접수번호</label><input class="in" id="t-code" name="code" required placeholder="FP-261205-ABCD" maxlength="20" style="text-transform:uppercase"></div>
<div class="field"><label for="t-ph">연락처 뒤 4자리</label><input class="in" id="t-ph" name="last4" required inputmode="numeric" maxlength="4" pattern="\\d{4}"></div></div>
<button class="btn btn-p" type="submit">조회하기</button><div class="msg err hide" data-err></div></form>
<div id="track-result" class="mt3"></div>
<p class="small muted mt3">회원으로 의뢰하셨다면 <a class="link" href="/mypage/">마이페이지</a>에서 모든 의뢰를 볼 수 있습니다.</p>
</div></section>'''
    write('/track/', f'의뢰 진행 조회 - {BRAND}', '공장 찾기 의뢰와 계약 전 검증 신청의 진행 상황을 접수번호로 확인합니다.', body, crumbs=[('홈', '/'), ('진행 조회', None)], kind='track', noindex=True, scripts=S('forms'))

    # ------------------------------------------------------------------ SERVICE
    svc_rows = [
        ('C', '무료 체크', [('C-01', '업종 조건 계산기', '업종·설비로 필요한 전력·층고·하중·차량 가늠', '/tools/calculator/'), ('C-02', '공장 데이터 열람', '지역·업종·산업단지·지식산업센터 현황', '/data/'), ('C-03', '계약 전 체크리스트', '현장에서 바로 쓰는 점검표', '/tools/checklist/')]),
        ('R', '의뢰·제안', [('R-01', '공장 찾기 의뢰', '조건 접수와 담당자 확인', '/find/'), ('R-02', '후보 제안서', '조건에 맞는 후보 3곳 안팎 비교표', '/find/'), ('R-03', '동행 답사', '현장에서 함께 확인', '/find/')]),
        ('V', '검증 리포트', [('V-01', '서류 검증', '공적 서류로 법적·계약 조건 확인', '/verify/'), ('V-02', '현장 검증', '실측과 사진을 더한 판정', '/verify/'), ('V-03', '인허가 사전 확인', '업종별 등록·환경 인허가 가능성', '/verify/'), ('V-04', '매수 실사', '매수 전 종합 점검', '/verify/')]),
        ('M', '중개 (제휴 개업공인중개사)', [('M-01', '임대차 중개', '임차 대리·조건 협상', '/find/'), ('M-02', '매매 중개', '매수 대리·실사 연계', '/find/'), ('M-03', '공동중개', '기존 중개사와 협업', '/owners/')]),
        ('S', '입주 세팅', [('S-01', '전력 증설 조율', '한전 상담·공사 일정 관리', '/find/'), ('S-02', '인허가·등록 연결', '공장등록과 업종 인허가 전문가 연결', '/find/'), ('S-03', '공간 세팅', '배치·바닥·조명·환기 공사', '/find/'), ('S-04', '원상복구', '퇴거 시 복구 범위 정리와 공사', '/find/')]),
        ('O', '운영 관리', [('O-01', '시설관리', '정기 점검과 보수', '/owners/'), ('O-02', '관리비 정산', '다임차 공장 관리비 배분', '/owners/'), ('O-03', '공실 임대대행', '공장주를 위한 임차인 모집', '/owners/')]),
    ]
    rows = ''
    for code, grp, items in svc_rows:
        rows += f'<div class="box"><h3><span class="badge navy">{code}</span> {esc(grp)}</h3><table class="tbl"><tbody>' + ''.join(f'<tr><td style="width:72px"><b>{c}</b></td><td><a class="link" href="{h}">{esc(n)}</a><div class="small muted">{esc(d)}</div></td></tr>' for c, n, d, h in items) + '</tbody></table></div>'
    body = page_head('서비스 안내', '무료로 쓸 수 있는 도구부터 의뢰, 검증, 중개, 입주 세팅, 운영 관리까지. 필요한 만큼만 쓰시면 됩니다.', [('홈', '/'), ('서비스 안내', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap"><div class="grid g3">{rows}</div>
<div class="grid g2 mt4">
<div class="box"><h2 style="font-size:22px">요금 원칙</h2><ul class="prose" style="font-size:15.5px;margin:0">
<li>무료 체크(C)와 공장 찾기 의뢰(R-01)는 무료입니다.</li>
<li>검증 리포트(V)는 범위별 정찰제로, 착수 전에 금액을 알려 드립니다. 판정 결과나 계약 성사와 상관없이 같습니다.</li>
<li>중개(M)는 제휴 개업공인중개사({COMPANY["broker"]})가 맡으며, 주택 외 부동산 중개보수 상한(거래금액의 0.9%) 안에서 협의합니다.</li>
<li>플랫폼 운영사({COMPANY["name"]})는 중개보수를 받지 않습니다.</li>
<li>매물 광고비, 리드 판매 수수료는 받지 않습니다.</li></ul><div id="price-table" class="mt2"></div></div>
<div class="box"><h2 style="font-size:22px">이해 상충을 막는 장치</h2><ul class="prose" style="font-size:15.5px;margin:0">
<li>검증 담당과 중개 담당을 나눕니다.</li><li>리포트 비용은 중개 결과와 연동하지 않습니다.</li><li>판정마다 근거 자료를 붙이고, 확인 못 한 항목은 '미확인'으로 남깁니다.</li><li>이해관계가 있는 매물은 리포트에 그 사실을 적습니다.</li><li>부적합 판정도 기록으로 남깁니다.</li></ul></div>
</div></div></section>'''
    write('/service/', f'서비스 안내와 요금 원칙 - {BRAND}', '공장백서의 무료 체크, 공장 찾기 의뢰, 계약 전 검증 리포트, 중개, 입주 세팅, 운영 관리 서비스와 요금 원칙, 이해 상충 방지 장치를 안내합니다.',
          body, crumbs=[('홈', '/'), ('서비스 안내', None)], kind='service', active='/guide/', priority=0.7, scripts=S('forms'))

    # ------------------------------------------------------------------ PROCESS
    proc = [('p43', '1. 조건 의뢰', '온라인 양식이나 전화로 업종, 지역, 면적, 설비 조건을 남깁니다. 담당자가 1~2영업일 안에 연락해 빠진 조건을 함께 채웁니다.'),
            ('i05', '2. 조건 정리', '업종 코드와 설비 목록으로 필요한 전력, 유효 층고, 바닥하중, 진입 차량, 배수 조건을 숫자로 정리합니다.'),
            ('i06', '3. 후보 제안', '조건에 맞는 후보를 찾아 같은 기준의 비교표로 보냅니다. 맞는 매물이 없으면 대기 의뢰로 두고 새 매물을 알립니다.'),
            ('i07', '4. 현장 답사', '원하시면 답사에 동행해 반입구 폭, 층고, 수전설비, 배수로를 현장에서 함께 봅니다.'),
            ('i08', '5. 계약 전 검증', '마음에 드는 후보는 12가지 항목을 판정한 검증 리포트로 정리합니다. 애매한 항목은 특약 문구까지 제안합니다.'),
            ('p47', '6. 계약과 입주', '제휴 중개사가 계약을 진행하고, 전력 증설·공장등록·공간 세팅이 필요하면 이어서 연결합니다.')]
    cards = ''.join(f'<div class="card card-img">{img(i + "-s", t, sizes="(max-width:600px) 100vw, 33vw")}<div class="bd"><h3>{esc(t)}</h3><p>{esc(d)}</p></div></div>' for i, t, d in proc)
    howto2 = {'@context': 'https://schema.org', '@type': 'HowTo', 'name': '공장백서로 공장을 찾고 계약하는 과정', 'step': [{'@type': 'HowToStep', 'name': t, 'text': d} for _, t, d in proc]}
    body = page_head('진행 절차', '의뢰부터 입주까지 여섯 단계로 진행합니다. 어느 단계에서 멈춰도 괜찮습니다.', [('홈', '/'), ('진행 절차', None)]) + f'<section class="sec" style="padding-top:36px"><div class="wrap"><div class="grid g3">{cards}</div><div class="center mt4"><a class="btn btn-o btn-lg" href="/find/">공장 찾기 의뢰</a> <a class="btn btn-l btn-lg" href="/verify/">계약 전 검증</a></div></div></section>'
    write('/process/', f'공장 찾기 진행 절차 - {BRAND}', '공장 찾기 의뢰, 조건 정리, 후보 제안, 현장 답사, 계약 전 검증, 계약과 입주까지 공장백서의 여섯 단계 진행 절차.', body,
          crumbs=[('홈', '/'), ('진행 절차', None)], jsonld=[howto2], kind='process', priority=0.6)

    # ------------------------------------------------------------------ CALCULATOR
    body = page_head('업종 조건 계산기', '업종과 설비를 넣으면 필요한 전력, 유효 층고, 바닥하중, 반입구, 진입 차량, 인허가 확인 사항을 가늠해 드립니다.', [('홈', '/'), ('도구', '/tools/calculator/'), ('업종 조건 계산기', None)]) + '''
<section class="sec" style="padding-top:36px"><div class="wrap layout"><div>
<form id="calc" class="box form">
<div class="field"><span class="lb">업종</span><select class="sel" name="ind" id="c-ind"></select></div>
<div class="field"><span class="lb">설비 목록</span><div id="c-eq"></div><button type="button" class="btn btn-l btn-sm mt1" id="c-add">+ 설비 추가</button><div class="hint">명판의 소비전력(kW), 무게(t), 높이(m)를 넣어 주세요. 마력(HP)이면 0.75를 곱하면 kW입니다.</div></div>
<div class="row3"><div class="field"><label>작업 인원</label><input class="in" name="workers" inputmode="numeric" value="5"></div>
<div class="field"><label>하루 출고 차량</label><select class="sel" name="truck"><option value="1">1톤 이하</option><option value="5" selected>2.5~5톤</option><option value="11">11톤</option><option value="25">25톤·트레일러</option></select></div>
<div class="field"><label>적재 높이(m)</label><input class="in" name="stack" inputmode="decimal" value="2"></div></div>
<div class="field"><span class="lb">공정 특성</span><div class="opts"><label class="opt"><input type="checkbox" name="wet" value="1"><span>물 사용·세척</span></label><label class="opt"><input type="checkbox" name="cold" value="1"><span>냉장·냉동</span></label><label class="opt"><input type="checkbox" name="dust" value="1"><span>분진·도장·배기</span></label><label class="opt"><input type="checkbox" name="noise" value="1"><span>소음·진동 큼</span></label><label class="opt"><input type="checkbox" name="air" value="1"><span>압축공기</span></label><label class="opt"><input type="checkbox" name="night" value="1"><span>야간 작업</span></label></div></div>
<button class="btn btn-p" type="submit">계산하기</button>
</form>
<div id="calc-out" class="mt3"></div></div>
<aside class="aside"><div class="box"><h3>계산 결과는 출발점입니다</h3><p class="small muted">설비 동시 가동률, 기동 전류, 건물 구조에 따라 실제 값은 달라집니다. 계약 전에는 전기·구조 전문가 확인이나 <a class="link" href="/verify/">현장 검증</a>을 권합니다.</p></div>
<div class="box"><h3>결과로 바로 의뢰</h3><p class="small muted">계산한 조건을 그대로 담아 공장 찾기 의뢰를 남길 수 있습니다.</p><a class="btn btn-o btn-block" href="/find/" id="calc-to-find">이 조건으로 의뢰하기</a></div></aside>
</div></section>'''
    app_ld = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': '공장 업종 조건 계산기', 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW'}, 'provider': {'@id': SITE + '/#org'}}
    write('/tools/calculator/', f'공장 업종 조건 계산기 | 필요 전력·층고·하중 계산 - {BRAND}', '업종과 설비 목록을 넣으면 공장에 필요한 전력(kW), 유효 층고, 바닥하중, 반입구 폭, 진입 차량과 인허가 확인 사항을 무료로 계산합니다.',
          body, crumbs=[('홈', '/'), ('업종 조건 계산기', None)], jsonld=[app_ld], kind='calc', active='/verify/', priority=0.8, scripts=S('calc'))

    # ------------------------------------------------------------------ CHECKLIST
    groups = [
        ('서류로 확인', ['토지이용계획: 용도지역·지구·구역', '건축물대장: 용도(공장/제조업소/창고), 면적, 위반건축물 표시', '등기부등본: 소유자, 근저당·압류·가처분', '공장등록 현황: 기존 등록 업체와 말소 여부', '산업단지라면 입주 가능 업종과 입주계약 절차', '계약전력과 전기요금 고지서']),
        ('현장에서 실측', ['반입구 실제 폭 ___m × 높이 ___m', '유효 층고(보·배관 아래) ___m', '동선 최소 폭 ___m', '수전설비 용량·삼상 여부', '분전반 여유 차단기', '바닥 균열·수평, 하중 표시', '배수로 위치·경사, 그리스트랩 공간', '배기 덕트 경로, 창문·환기', '호이스트 정격 하중·검사 기록']),
        ('주변과 운영', ['진입 도로 폭, 회차 공간, 대형차 진입 시간 제한', '주변 주택가와 거리(민원 위험)', '침수 흔적, 누수 자국, 동파 위험', '주차, 대중교통, 직원 출퇴근', '야간 작업 가능 여부']),
        ('계약서 특약', ['전력 증설 비용 부담과 퇴거 시 처리', '원상복구 범위(입주 사진 첨부)', '공장등록·인허가 협조, 기존 등록 말소', '관리비 항목과 정산 방식', '계약 해지 조건(인허가 불가 시 등)']),
    ]
    gl = ''.join(f'<div class="box"><h3>{esc(g)}</h3><ul style="list-style:none;padding:0;margin:0">' + ''.join(f'<li style="padding:8px 0;border-top:1px dashed var(--line);display:flex;gap:10px"><input type="checkbox" style="width:18px;height:18px;accent-color:var(--navy);margin-top:4px"><span>{esc(i)}</span></li>' for i in items) + '</ul></div>' for g, items in groups)
    body = page_head('공장 계약 전 체크리스트', '현장 답사 때 인쇄해 들고 가세요. 서류, 실측, 주변 환경, 특약까지 25개 항목입니다.', [('홈', '/'), ('계약 전 체크리스트', None)],
                     '<div class="mt2 no-print"><button class="btn btn-p btn-sm" onclick="print()">인쇄하기</button> <a class="btn btn-l btn-sm" href="/verify/">검증을 맡기고 싶어요</a></div>') + f'<section class="sec" style="padding-top:36px"><div class="wrap"><div class="grid g2">{gl}</div><p class="small muted mt3">항목 설명은 <a class="link" href="/guide/factory-lease-checklist/">공장 임대 계약 전 꼭 확인할 12가지</a>에 정리돼 있습니다.</p></div></section>'
    write('/tools/checklist/', f'공장 계약 전 체크리스트 (인쇄용 25항목) - {BRAND}', '공장 임대·매매 현장 답사 때 쓰는 인쇄용 체크리스트. 서류 확인, 현장 실측, 주변 환경, 계약 특약까지 25개 항목.', body,
          crumbs=[('홈', '/'), ('계약 전 체크리스트', None)], kind='checklist', active='/verify/', priority=0.7)

    # ------------------------------------------------------------------ OWNERS
    body = page_head('공장주·건물주·중개사', '비어 있는 공장이나 곧 나갈 공장이 있다면 알려 주세요. 조건에 맞는 의뢰와 연결합니다.', [('홈', '/'), ('공장주·중개사', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap layout"><div>
<div class="note mb2">공인중개사법에 따라 매물의 표시·광고는 개업공인중개사만 할 수 있습니다. 남겨 주신 정보는 제휴 중개법인({COMPANY["broker"]})이 확인한 뒤 의뢰와 연결하며, 사이트에 그대로 게시하지 않습니다.</div>
<form class="box form" id="listing-form" data-api="/api/listings">
<div class="field"><span class="lb">등록하시는 분<span class="req">*</span></span>{opts('role', ['공장주·건물주', '현 임차인(퇴거 예정)', '개업공인중개사', '기타'], 'radio')}</div>
<div class="field"><label>공장 주소<span class="req">*</span></label><input class="in" name="address" required maxlength="160"></div>
<div class="row3"><div class="field"><label>면적(평)</label><input class="in" name="area" maxlength="20"></div><div class="field"><label>층</label><input class="in" name="floor" maxlength="20" placeholder="예) 1층 단층"></div><div class="field"><label>거래 방식</label><select class="sel" name="deal"><option>임대</option><option>매매</option><option>임대·매매</option></select></div></div>
<div class="row3"><div class="field"><label>전력(kW)</label><input class="in" name="power" maxlength="20"></div><div class="field"><label>층고(m)</label><input class="in" name="height" maxlength="20"></div><div class="field"><label>호이스트</label><input class="in" name="hoist" maxlength="20" placeholder="예) 2.8t 1기"></div></div>
<div class="field"><label>설명</label><textarea class="ta" name="memo" maxlength="2000" placeholder="입주 가능 시기, 업종 제한, 진입 차량, 특이사항"></textarea></div>
<div class="row2"><div class="field"><label>이름<span class="req">*</span></label><input class="in" name="name" required maxlength="40"></div><div class="field"><label>연락처<span class="req">*</span></label><input class="in" name="phone" required maxlength="20"></div></div>
<div class="field"><label>회사명·중개사무소</label><input class="in" name="company" maxlength="60"></div>
<label class="agree"><input type="checkbox" name="agree" value="1" required><span><b>[필수]</b> 공실 정보 확인과 연결을 위해 개인정보를 수집·이용하고 제휴 중개법인에 제공하는 데 동의합니다.</span></label>
<button class="btn btn-p" type="submit">공실 정보 보내기</button><div class="msg hide" data-msg></div></form></div>
<aside class="aside"><div class="box">{img('p67-s', '공간 사진을 준비하는 공장주', sizes='320px')}<h3 class="mt2">이렇게 연결됩니다</h3><ol class="small" style="padding-left:18px;margin:0;color:var(--ink-2)"><li>정보 확인 전화</li><li>현장 확인과 사진 촬영</li><li>조건이 맞는 대기 의뢰에 제안</li><li>답사와 계약 진행</li></ol></div>
<div class="box"><h3>운영 관리도 맡길 수 있어요</h3><p class="small muted mb0">여러 임차인이 쓰는 공장의 관리비 정산, 시설 점검, 공실 임대대행을 함께 운영합니다.</p></div></aside></div></section>'''
    write('/owners/', f'공장 공실 등록 | 공장주·건물주·중개사 - {BRAND}', '비어 있는 공장이나 퇴거 예정 공장 정보를 남기면 조건에 맞는 공장 찾기 의뢰와 연결합니다. 공장 시설관리·관리비 정산·임대대행도 안내합니다.',
          body, crumbs=[('홈', '/'), ('공장주·중개사', None)], kind='owners', priority=0.6, scripts=S('forms'))

    # ------------------------------------------------------------------ CORRECTION
    body = page_head('정보 정정·삭제 요청', '공장 데이터에 잘못된 내용이 있거나 노출을 원하지 않으시면 알려 주세요.', [('홈', '/'), ('정보 정정·삭제 요청', None)]) + '''
<section class="sec" style="padding-top:36px"><div class="wrap narrow">
<p class="muted">공장백서의 공장 데이터는 한국산업단지공단 팩토리온의 공개 등록 현황을 정리한 것입니다. 원본이 바뀌어도 반영까지 시간이 걸릴 수 있습니다. 요청은 확인 후 영업일 기준 5일 안에 처리하고 결과를 알려 드립니다.</p>
<form class="box form" id="corr-form" data-api="/api/corrections">
<div class="field"><label>공장 페이지 주소 또는 회사명<span class="req">*</span></label><input class="in" name="factory_name" required maxlength="160" id="corr-target"></div>
<div class="field"><span class="lb">요청 종류<span class="req">*</span></span><div class="opts"><label class="opt"><input type="radio" name="kind" value="정정" checked><span>내용 정정</span></label><label class="opt"><input type="radio" name="kind" value="삭제"><span>노출 중단(삭제)</span></label><label class="opt"><input type="radio" name="kind" value="폐업·이전"><span>폐업·이전 알림</span></label></div></div>
<div class="field"><label>내용<span class="req">*</span></label><textarea class="ta" name="body" required maxlength="2000"></textarea></div>
<div class="row2"><div class="field"><label>이름<span class="req">*</span></label><input class="in" name="name" required maxlength="40"></div><div class="field"><label>연락처 또는 이메일<span class="req">*</span></label><input class="in" name="contact" required maxlength="80"></div></div>
<label class="agree"><input type="checkbox" name="agree" value="1" required><span><b>[필수]</b> 요청 처리를 위한 개인정보 수집·이용에 동의합니다. (처리 완료 후 1년 보관)</span></label>
<button class="btn btn-p" type="submit">요청 보내기</button><div class="msg hide" data-msg></div></form></div></section>'''
    write('/correction/', f'공장 정보 정정·삭제 요청 - {BRAND}', '공장백서 공장 데이터의 정정, 노출 중단, 폐업·이전 알림을 요청합니다.', body, crumbs=[('홈', '/'), ('정보 정정·삭제 요청', None)], kind='correction', priority=0.3, scripts=S('forms'))

    # ------------------------------------------------------------------ COMMUNITY (static shells)
    from rules_py import BOARDS
    tabs = '<a href="/community/" data-board="">전체</a>' + ''.join(f'<a href="/community/{b["key"]}/" data-board="{b["key"]}">{esc(b["name"])}</a>' for b in BOARDS)
    for b in [None] + BOARDS:
        key = b['key'] if b else ''
        name = b['name'] if b else '커뮤니티'
        desc = b['desc'] if b else '공장을 찾는 사람, 운영하는 사람, 중개하고 설계하는 사람이 모여 공장 이야기를 나눕니다.'
        path = f'/community/{key}/' if key else '/community/'
        crumbs = [('홈', '/'), ('커뮤니티', '/community/' if key else None)] + ([(name, None)] if key else [])
        body = page_head(name, desc, crumbs) + f'''
<section class="sec" style="padding-top:24px"><div class="wrap layout"><div>
<nav class="board-tabs" id="board-tabs">{tabs}</nav>
<div class="dl-head"><div class="filter"><select class="sel" id="p-sort"><option value="new">최신순</option><option value="hot">인기순</option><option value="views">조회순</option>{'<option value="open">답변 대기</option>' if key == 'qna' else ''}</select><input class="in" id="p-q" type="search" placeholder="게시판 검색"></div><a class="btn btn-p" href="/community/write/?board={key}" data-ev="write_btn">글쓰기</a></div>
<div id="plist" class="plist" data-board="{key}"><p class="muted small" style="padding:20px 0">불러오는 중…</p></div><div class="pager" id="ppager"></div>
</div>
<aside class="aside">
<div class="box" id="side-me"><h3>내 활동</h3><p class="small muted">로그인하면 글과 답변, 출석으로 포인트를 모을 수 있어요.</p><a class="btn btn-p btn-sm" href="/login/">로그인</a> <a class="btn btn-l btn-sm" href="/signup/">회원가입</a></div>
<div class="box"><h3>이번 주 활동 랭킹</h3><div id="side-rank" class="small muted">불러오는 중…</div><a class="link small" href="/ranking/">전체 랭킹 →</a></div>
<div class="box"><h3>게시판 규칙</h3><ul class="small" style="padding-left:18px;margin:0;color:var(--ink-2)"><li>가격·면적 등 거래 조건이 담긴 매물 홍보 글은 올릴 수 없습니다(공인중개사법). 공실은 <a class="link" href="/owners/">공실 등록</a>을 이용하세요.</li><li>개인 연락처, 실명 비방, 광고성 글은 숨김 처리됩니다.</li><li>신고가 3건 이상 쌓인 글은 자동으로 가려진 뒤 검토합니다.</li></ul></div>
</aside></div></section>'''
        write(path, f'{name} - {BRAND} 커뮤니티', desc, body, crumbs=crumbs, kind='community', active='/community/', priority=0.6, freq='daily', scripts=S('community'))
    body = page_head('게시글', '', [('홈', '/'), ('커뮤니티', '/community/'), ('게시글', None)]) + '<section class="sec" style="padding-top:24px"><div class="wrap layout"><article id="post"><p class="muted">불러오는 중…</p></article><aside class="aside"><div class="box"><h3>이 게시판의 다른 글</h3><div id="more-posts" class="small"></div></div><div class="box"><h3>공장을 찾고 계신가요?</h3><p class="small muted">조건을 남기면 담당자가 맞는 공장을 찾아 드립니다.</p><a class="btn btn-o btn-block" href="/find/">공장 찾기 의뢰</a></div></aside></div></section>'
    write('/community/post/', f'게시글 - {BRAND} 커뮤니티', '공장백서 커뮤니티 게시글', body, kind='post', active='/community/', noindex=True, scripts=S('community'))
    board_opts = ''.join(f'<option value="{b["key"]}"{" data-admin=1" if b.get("adminOnly") else ""}>{esc(b["name"])}</option>' for b in BOARDS)
    body = page_head('글쓰기', '', [('홈', '/'), ('커뮤니티', '/community/'), ('글쓰기', None)]) + f'''<section class="sec" style="padding-top:24px"><div class="wrap narrow">
<form id="write-form" class="box form"><div class="row2"><div class="field"><label>게시판</label><select class="sel" name="board" id="w-board">{board_opts}</select></div><div class="field"><label>지역 (선택)</label><select class="sel" name="region"><option value="">선택 안 함</option>{''.join(f'<option>{esc(r["short"])}</option>' for r in A["regions"])}</select></div></div>
<div class="field"><label>제목</label><input class="in" name="title" required maxlength="100"></div>
<div class="field"><label>내용</label><textarea class="ta" name="body" required maxlength="10000" style="min-height:280px" placeholder="공장 이야기를 자유롭게 나눠 주세요. 거래 조건이 담긴 매물 홍보는 올릴 수 없습니다."></textarea></div>
<div class="field"><label>태그 (쉼표로 구분)</label><input class="in" name="tags" maxlength="100" placeholder="예) 전력증설, 지식산업센터, 화성"></div>
<div style="display:flex;gap:8px"><button class="btn btn-p" type="submit">등록하기</button><a class="btn btn-l" href="/community/">취소</a></div><div class="msg err hide" data-err></div></form></div></section>'''
    write('/community/write/', f'글쓰기 - {BRAND} 커뮤니티', '공장백서 커뮤니티 글쓰기', body, kind='write', active='/community/', noindex=True, scripts=S('community'))

    # ------------------------------------------------------------------ AUTH
    social = '''<div class="grid" style="gap:10px"><a class="btn btn-kakao btn-block" href="/api/auth/kakao/start" data-social="kakao" data-ev="login_kakao"><b>💬</b> 카카오로 계속하기</a><a class="btn btn-google btn-block" href="/api/auth/google/start" data-social="google" data-ev="login_google"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> Google로 계속하기</a></div><p class="center small muted" style="margin:16px 0">또는 이메일로</p>'''
    body = f'''<section class="sec"><div class="wrap" style="max-width:440px"><h1 style="font-size:28px" class="center">로그인</h1><p class="center muted">공장백서 계정으로 의뢰 현황과 커뮤니티 활동을 이어 가세요.</p>
<div class="box mt3">{social}<form id="login-form" class="form"><div class="field"><label>이메일</label><input class="in" type="email" name="email" required autocomplete="email"></div><div class="field"><label>비밀번호</label><input class="in" type="password" name="password" required autocomplete="current-password"></div><button class="btn btn-p btn-block" type="submit">로그인</button><div class="msg err hide" data-err></div></form></div>
<p class="center small muted mt2">아직 계정이 없나요? <a class="link" href="/signup/">회원가입</a></p></div></section>'''
    write('/login/', f'로그인 - {BRAND}', '공장백서 로그인: 카카오, 구글, 이메일로 로그인합니다.', body, kind='login', noindex=True, scripts=S('auth'))
    from rules_py import MEMBER_TYPES
    body = f'''<section class="sec"><div class="wrap" style="max-width:480px"><h1 style="font-size:28px" class="center">회원가입</h1><p class="center muted">가입하면 <b style="color:var(--orange-2)">100P</b>와 🔑 첫 출근 배지를 드립니다.</p>
<div class="box mt3">{social}<form id="signup-form" class="form">
<div class="field"><label>이메일</label><input class="in" type="email" name="email" required autocomplete="email"></div>
<div class="field"><label>비밀번호</label><input class="in" type="password" name="password" required minlength="8" autocomplete="new-password"><div class="hint">8자 이상, 영문과 숫자를 섞어 주세요.</div></div>
<div class="field"><label>닉네임</label><input class="in" name="nickname" required minlength="2" maxlength="16" pattern="[가-힣a-zA-Z0-9_.\\-]{{2,16}}"><div class="hint">2~16자 한글·영문·숫자</div></div>
<div class="field"><span class="lb">나는</span>{opts('member_type', [(m['key'], m['name']) for m in MEMBER_TYPES], 'radio', ['seeker'])}</div>
<label class="agree"><input type="checkbox" name="agree_terms" value="1" required><span><b>[필수]</b> <a class="link" href="/terms/" target="_blank">이용약관</a>과 <a class="link" href="/privacy/" target="_blank">개인정보처리방침</a>에 동의합니다. 만 14세 이상입니다.</span></label>
<label class="agree"><input type="checkbox" name="marketing" value="1"><span>[선택] 새 매물·지원사업 소식을 받겠습니다.</span></label>
<button class="btn btn-p btn-block" type="submit">가입하기</button><div class="msg err hide" data-err></div></form></div>
<p class="center small muted mt2">이미 계정이 있나요? <a class="link" href="/login/">로그인</a></p></div></section>'''
    write('/signup/', f'회원가입 - {BRAND}', '공장백서 회원가입: 카카오, 구글, 이메일로 가입하고 포인트와 배지를 받으세요.', body, kind='signup', noindex=True, scripts=S('auth'))
    body = page_head('마이페이지', '', [('홈', '/'), ('마이페이지', None)]) + '<section class="sec" style="padding-top:24px"><div class="wrap" id="mypage"><p class="muted">불러오는 중…</p></div></section>'
    write('/mypage/', f'마이페이지 - {BRAND}', '내 등급, 포인트, 배지, 의뢰 현황, 알림', body, kind='mypage', noindex=True, scripts=S('auth'))
    body = '<section class="sec"><div class="wrap" id="member"><p class="muted">불러오는 중…</p></div></section>'
    write('/member/', f'회원 프로필 - {BRAND}', '공장백서 회원 프로필', body, kind='member', noindex=True, scripts=S('rank'))

    # ------------------------------------------------------------------ RANKING / LEVELS / QUIZ
    body = page_head('활동 랭킹', '글과 답변, 채택, 출석으로 모은 포인트 순위입니다. 매주 월요일, 매월 1일에 새로 시작합니다.', [('홈', '/'), ('랭킹', None)]) + '''
<section class="sec" style="padding-top:24px"><div class="wrap layout"><div>
<nav class="board-tabs" id="rank-tabs"><a href="#week" data-p="week" class="on">주간</a><a href="#month" data-p="month">월간</a><a href="#all" data-p="all">누적</a><a href="#answer" data-p="answer">채택왕</a></nav>
<div id="podium" class="podium"></div><div id="rank-list" class="box" style="padding:0"></div></div>
<aside class="aside"><div class="box" id="my-rank"><h3>내 순위</h3><p class="small muted">로그인하면 내 순위를 볼 수 있어요.</p></div>
<div class="box"><h3>포인트 모으는 법</h3><div id="point-rules" class="small">%%RULES%%</div><a class="link small" href="/levels/">등급·배지 안내 →</a></div></aside></div></section>'''
    from rules_py import POINTS as _P
    body = body.replace('%%RULES%%', '<table class="tbl"><tbody>' + ''.join(f'<tr><td>{esc(p["label"])}</td><td class="r"><b>+{p["pt"]}P</b></td></tr>' for k, p in _P.items() if p['pt'] and k not in ('signup', 'profile')) + '</tbody></table>')
    write('/ranking/', f'활동 랭킹 - {BRAND}', '공장백서 커뮤니티 주간·월간·누적 포인트 랭킹과 채택왕 순위.', body, crumbs=[('홈', '/'), ('랭킹', None)], kind='ranking', active='/ranking/', priority=0.5, freq='daily', scripts=S('rank'))
    from rules_py import LEVELS, BADGES, POINTS
    lv = ''.join(f'<div class="lvl"><div class="ic" style="background:{l["color"]}">Lv{l["lv"]}</div><b>{esc(l["name"])}</b><div class="small muted">{fmt(l["min"])}P 이상</div><div class="xs mt1" style="color:var(--ink-2)">{esc(l["perk"])}</div></div>' for l in LEVELS)
    bd = ''.join(f'<div class="bdg"><div class="e">{b["emoji"]}</div><b>{esc(b["name"])}</b><span>{esc(b["desc"])}</span></div>' for b in BADGES)
    pr = ''.join(f'<tr><td>{esc(p["label"])}</td><td class="r"><b>+{p["pt"]}P</b></td><td class="r muted">{("하루 " + str(p["daily"]) + "회") if p["daily"] else "-"}</td></tr>' for k, p in POINTS.items() if p['pt'])
    body = page_head('등급·포인트·배지 안내', '공장백서에서 활동하면 포인트가 쌓이고 등급이 오릅니다. 견습생에서 시작해 명장까지 올라가 보세요.', [('홈', '/'), ('등급·배지 안내', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap"><h2>등급</h2><div class="lvl-grid">{lv}</div>
<div class="grid g2 mt4"><div><h2>포인트 적립</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>활동</th><th class="r">포인트</th><th class="r">한도</th></tr></thead><tbody>{pr}</tbody></table></div><p class="small muted mt2">포인트는 활동 점수이며 현금이나 상품으로 바꿀 수 없습니다. 같은 글을 반복 등록하거나 서로 추천을 주고받는 등 부정한 방법으로 얻은 포인트는 회수합니다.</p></div>
<div><h2>배지 {len(BADGES)}종</h2><div class="badge-grid">{bd}</div></div></div></div></section>'''
    write('/levels/', f'등급·포인트·배지 안내 - {BRAND}', '견습생, 기능공, 반장, 주임, 공장장, 명장 6단계 등급과 포인트 적립 기준, 배지 획득 조건을 안내합니다.', body,
          crumbs=[('홈', '/'), ('등급·배지 안내', None)], kind='levels', active='/ranking/', priority=0.4)
    body = page_head('오늘의 공장 퀴즈', '하루 한 문제, 맞히면 10P. 7번 맞히면 🧠 공장 박사 배지를 드립니다.', [('홈', '/'), ('오늘의 공장 퀴즈', None)]) + '<section class="sec" style="padding-top:36px"><div class="wrap narrow"><div class="box" id="quiz"><p class="muted">불러오는 중…</p></div></div></section>'
    write('/quiz/', f'오늘의 공장 퀴즈 - {BRAND}', '공장 임대·등록·산업단지 상식을 하루 한 문제씩 풀고 포인트를 모으세요.', body, crumbs=[('홈', '/'), ('오늘의 공장 퀴즈', None)], kind='quiz', active='/community/', priority=0.3, scripts=S('rank'))

    # ------------------------------------------------------------------ SEARCH
    body = page_head('검색', '', [('홈', '/'), ('검색', None)]) + '''<section class="sec" style="padding-top:24px"><div class="wrap">
<form class="search" id="search-page-form" role="search" style="max-width:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="sp-q" placeholder="지역·업종·산업단지·지식산업센터·가이드" aria-label="검색어"><button class="btn btn-p">검색</button></form>
<div id="sp-res" class="mt3"></div></div></section>'''
    write('/search/', f'검색 - {BRAND}', '공장백서 검색', body, kind='search', noindex=True, scripts=S('explorer'))

    # ------------------------------------------------------------------ ABOUT / LEGAL
    body = page_head(f'{BRAND} 소개', '공장에 관한 정보를 한 권의 백서처럼 정리하고, 공장을 찾는 일과 계약 전 확인을 함께 합니다.', [('홈', '/'), ('소개', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap layout"><div class="prose">
<p>공장을 구하는 일은 집이나 상가를 구하는 일과 다릅니다. 같은 100평이라도 업종이 들어갈 수 있는지, 전기가 충분한지, 설비가 문을 통과하는지, 공장등록이 되는지에 따라 쓸 수 있는 공간이 되기도 하고 못 쓰는 공간이 되기도 합니다. 그런데 이런 정보는 서류 여러 장과 현장 여기저기에 흩어져 있습니다.</p>
<p>{BRAND}는 이 흩어진 정보를 모아 정리하는 일에서 출발했습니다. 전국 등록공장 {fmt(total)}건, 산업단지 {n_cx}곳, 지식산업센터 {n_kic}곳의 공개 데이터를 지역과 업종별로 누구나 볼 수 있게 했고, 공장을 찾는 분이 조건을 남기면 맞는 후보를 찾아 같은 기준으로 비교해 드립니다. 마음에 드는 공장이 생기면 계약 전에 12가지를 확인해 근거와 함께 판정합니다.</p>
<h2>우리가 지키는 원칙</h2>
<ul><li><b>확인이 먼저입니다.</b> 매물 목록을 늘리기보다 한 곳을 제대로 확인하는 데 시간을 씁니다.</li>
<li><b>근거를 남깁니다.</b> 판정마다 서류와 실측값, 사진을 붙이고, 확인하지 못한 것은 확인하지 못했다고 적습니다.</li>
<li><b>돈의 흐름을 나눕니다.</b> 검증 비용은 중개 결과와 연결하지 않습니다. 플랫폼 운영사는 중개보수를 받지 않습니다.</li>
<li><b>데이터는 열어 둡니다.</b> 공장 데이터는 가입 없이 볼 수 있습니다.</li></ul>
<h2>운영</h2>
<p>{BRAND}는 {COMPANY["name"]}가 운영합니다. 10년 넘게 340곳 이상의 공간을 기획하고 운영해 온 경험을 바탕으로, 공간 브랜딩(Core Mood)과 시설관리(지유코퍼레이션) 역량을 공장 입주 세팅과 운영 관리에 연결합니다. 공장 매물의 표시·광고와 중개는 제휴 개업공인중개사({COMPANY["broker"]})가 맡습니다.</p>
<h2>AI 활용 고지</h2>
<p>사이트의 현장 사진과 일러스트는 이해를 돕기 위해 생성형 AI로 연출한 이미지이며 실제 매물이 아닙니다. 데이터 정리와 원고 작성 일부에 AI 도구를 활용했고, 사람이 검토해 게시합니다. 검증 리포트의 판정은 담당자가 서류와 현장 확인을 거쳐 내립니다.</p>
</div><aside class="aside"><div class="box">{img('p48-s', '입주를 마친 작업장의 저녁', sizes='320px')}<p class="small muted mt2 mb0">입주를 마친 작업장에 불이 켜지는 순간까지 함께합니다.</p></div>
<div class="box"><h3>문의</h3><p class="small mb0">{COMPANY["name"]}<br>{COMPANY["addr"]}<br><a class="link" href="mailto:{COMPANY["email"]}">{COMPANY["email"]}</a><br><a class="link" href="tel:{COMPANY["tel"].replace("-", "")}">{COMPANY["tel"]}</a></p></div></aside></div></section>'''
    write('/about/', f'{BRAND} 소개 | 공장 찾기와 계약 전 검증 - {BRAND}', f'{BRAND}는 전국 공장 공개 데이터를 정리하고, 공장 찾기 의뢰와 계약 전 검증을 함께하는 서비스입니다. 운영 원칙과 운영사, AI 활용 고지.', body,
          crumbs=[('홈', '/'), ('소개', None)], jsonld=[org_ld()], kind='about', priority=0.5)

    src = f'''<div class="tbl-wrap"><table class="tbl"><thead><tr><th>자료</th><th>기준일</th><th>공표일</th><th>출처</th><th>사이트 반영</th></tr></thead><tbody>
<tr><td>전국 등록공장 현황</td><td>2026-06-30</td><td>2026-11-03</td><td>한국산업단지공단 팩토리온</td><td>지역·업종 통계, 공장 상세 (전화번호·성별 종업원 수 제외)</td></tr>
<tr><td>전국 지식산업센터 현황</td><td>2026-11-30</td><td>2026-12-01</td><td>한국산업단지공단 팩토리온</td><td>지식산업센터 목록·상세</td></tr>
<tr><td>산업단지 현황</td><td>공표 기준</td><td>-</td><td>한국산업단지공단 산업입지 통계</td><td>산업단지 목록·분양률</td></tr>
<tr><td>시도·시군구 공표 공장 수</td><td>2026-06-30</td><td>2026-11-03</td><td>한국산업단지공단</td><td>명부 대조값</td></tr></tbody></table></div>'''
    body = page_head('데이터 출처와 기준', '공장백서가 보여 주는 숫자가 어디에서 왔고, 어떻게 정리했는지 밝힙니다.', [('홈', '/'), ('데이터 출처와 기준', None)]) + f'''
<section class="sec" style="padding-top:36px"><div class="wrap narrow prose">{src}
<h2>정리 원칙</h2><ul><li>원본 명부 {fmt(total)}행을 그대로 사용하고, 시도·시군구 공표 공장 수와의 차이는 각 지역 페이지에 함께 표시합니다.</li>
<li>전화번호, 성별·국적별 종업원 수는 싣지 않습니다. 종업원 합계와 면적, 업종, 주소 등 사업장 정보만 보여 줍니다.</li>
<li>개인 이름으로 보이는 상호({fmt(A["noindex"])}건)는 검색엔진 색인에서 제외합니다.</li>
<li>산업단지별 등록공장 통계는 명부의 단지명 표기를 기준으로 연결한 참고값이며, 일부 단지는 연결되지 않았습니다.</li>
<li>면적은 ㎡ 원값과 평(1평=3.3058㎡) 환산값을 함께 씁니다.</li></ul>
<h2>정정·삭제</h2><p>잘못된 내용이나 노출 중단 요청은 <a href="/correction/">정보 정정·삭제 요청</a>으로 받습니다.</p></div></section>'''
    write('/data-sources/', f'공장 데이터 출처와 기준 - {BRAND}', '공장백서 공장 데이터의 출처(한국산업단지공단 팩토리온), 기준일, 정리 원칙, 개인정보 제외 기준을 밝힙니다.', body,
          crumbs=[('홈', '/'), ('데이터 출처와 기준', None)], kind='sources', priority=0.4,
          jsonld=[{'@context': 'https://schema.org', '@type': 'Dataset', 'name': '공장백서 전국 등록공장 정리 데이터', 'description': '한국산업단지공단 팩토리온 전국 등록공장 현황을 지역·업종별로 정리한 데이터', 'url': SITE + '/data/',
                   'creator': {'@id': SITE + '/#org'}, 'temporalCoverage': '2026-06-30', 'spatialCoverage': 'South Korea', 'isBasedOn': 'https://www.femis.go.kr', 'license': 'https://www.kogl.or.kr/info/license.do'}])

    terms = f'''<h2>제1조 (목적)</h2><p>이 약관은 {COMPANY["name"]}(이하 "회사")가 운영하는 {BRAND}(이하 "서비스")의 이용 조건과 절차, 회사와 회원의 권리·의무를 정합니다.</p>
<h2>제2조 (서비스)</h2><p>회사는 공장 데이터 열람, 공장 찾기 의뢰 접수, 계약 전 검증 리포트, 커뮤니티, 포인트·등급 제도를 제공합니다. 공장 매물의 표시·광고와 중개는 회사와 제휴한 개업공인중개사가 하며, 회사는 중개행위를 하지 않고 중개보수를 받지 않습니다.</p>
<h2>제3조 (회원가입)</h2><p>만 14세 이상인 사람은 이메일 또는 카카오·구글 계정으로 가입할 수 있습니다. 다른 사람의 정보를 도용하거나 사실과 다른 정보를 입력하면 이용을 제한할 수 있습니다.</p>
<h2>제4조 (공장 데이터)</h2><p>공장 데이터는 공공기관이 공개한 자료를 정리한 것으로 실제 현황과 다를 수 있습니다. 회사는 데이터의 정확성을 보증하지 않으며, 중요한 결정 전에는 원본 기관과 현장 확인을 권합니다. 데이터를 자동화된 방법으로 대량 수집하는 행위는 금지합니다.</p>
<h2>제5조 (검증 리포트)</h2><p>검증 리포트는 의뢰 시점에 확인 가능한 서류와 현장 상태를 바탕으로 한 의견이며 법률 자문이 아닙니다. 리포트 범위, 금액, 일정은 착수 전에 따로 안내하고 동의를 받습니다. 회사의 고의 또는 중대한 과실로 리포트에 명백한 오류가 있는 경우의 보상 기준은 착수 안내 시 함께 고지합니다.</p>
<h2>제6조 (게시물)</h2><p>회원은 다음 게시물을 올릴 수 없습니다. ① 거래 조건이 담긴 부동산 매물 표시·광고 ② 타인의 개인정보, 비방, 허위 사실 ③ 영리 목적 광고 ④ 법령에 어긋나는 내용. 회사는 이러한 게시물을 숨기거나 삭제할 수 있고, 반복되면 이용을 제한할 수 있습니다. 게시물의 저작권은 작성자에게 있으며, 회사는 서비스 운영과 홍보 범위에서 이를 이용할 수 있습니다.</p>
<h2>제7조 (포인트와 등급)</h2><p>포인트는 활동 기록을 위한 점수로 현금이나 재화로 바꿀 수 없습니다. 부정한 방법으로 얻은 포인트는 회수하며 등급 기준과 혜택은 공지 후 바뀔 수 있습니다.</p>
<h2>제8조 (탈퇴)</h2><p>회원은 언제든 마이페이지에서 탈퇴할 수 있습니다. 탈퇴하면 개인정보는 처리방침에 따라 파기하고, 게시물은 작성자 표시를 지운 채 남을 수 있습니다.</p>
<h2>제9조 (분쟁)</h2><p>이 약관은 대한민국 법률에 따르며, 분쟁은 민사소송법상 관할 법원에서 해결합니다.</p><p class="muted">시행일: {TODAY}</p>'''
    write('/terms/', f'이용약관 - {BRAND}', '공장백서 이용약관', page_head('이용약관', '', [('홈', '/'), ('이용약관', None)]) + f'<section class="sec" style="padding-top:36px"><div class="wrap narrow prose">{terms}</div></section>', kind='terms', priority=0.2)
    privacy = f'''<p>{COMPANY["name"]}(이하 "회사")는 개인정보 보호법을 지키며, 이용자의 개인정보를 다음과 같이 처리합니다.</p>
<h2>1. 수집 항목과 목적</h2><table><thead><tr><th>구분</th><th>항목</th><th>목적</th><th>보관 기간</th></tr></thead><tbody>
<tr><td>회원가입(이메일)</td><td>이메일, 비밀번호(암호화), 닉네임, 회원 유형</td><td>회원 식별, 커뮤니티·포인트</td><td>탈퇴 시까지</td></tr>
<tr><td>회원가입(카카오·구글)</td><td>서비스 고유 식별자, 이메일(제공 동의 시), 프로필 이름</td><td>간편 로그인</td><td>탈퇴 시까지</td></tr>
<tr><td>공장 찾기·검증 의뢰</td><td>이름, 연락처, 이메일, 회사명, 의뢰 내용</td><td>의뢰 처리, 연락</td><td>처리 완료 후 3년</td></tr>
<tr><td>공실 등록·정정 요청</td><td>이름, 연락처, 내용</td><td>확인과 연결, 요청 처리</td><td>처리 완료 후 1년</td></tr>
<tr><td>자동 수집</td><td>무작위 방문 식별값, 방문 페이지, 유입 경로, 기기 종류</td><td>서비스 개선, 통계</td><td>13개월</td></tr></tbody></table>
<p>방문 통계에는 IP 주소를 저장하지 않으며, 광고 추적 쿠키를 쓰지 않습니다. 로그인 유지를 위한 필수 쿠키만 사용합니다.</p>
<h2>2. 제3자 제공</h2><p>의뢰 시 [선택] 동의한 경우에 한해 매물 제안을 위해 {COMPANY["broker"]}에 이름, 연락처, 의뢰 조건을 제공합니다. 제공받는 자는 의뢰 처리 목적으로만 이용하고 처리 완료 후 3년 안에 파기합니다. 동의하지 않아도 의뢰는 접수됩니다.</p>
<h2>3. 처리 위탁</h2><p>서비스 운영을 위해 Cloudflare, Inc.(웹 호스팅·데이터베이스)에 처리를 위탁하며, 데이터는 해외 서버에 저장될 수 있습니다. 간편 로그인은 카카오, Google의 인증을 이용합니다.</p>
<h2>4. 이용자의 권리</h2><p>이용자는 언제든 자신의 개인정보 열람, 정정, 삭제, 처리 정지를 요구할 수 있으며 마이페이지 또는 아래 연락처로 요청할 수 있습니다.</p>
<h2>5. 파기</h2><p>보관 기간이 끝나거나 목적을 이루면 지체 없이 복구할 수 없는 방법으로 파기합니다.</p>
<h2>6. 안전성 확보</h2><p>비밀번호는 단방향 암호화(PBKDF2)로 저장하고, 관리자 접근을 제한하며, 전송 구간은 HTTPS로 암호화합니다.</p>
<h2>7. 개인정보 보호책임자</h2><p>책임자: {COMPANY["ceo"]} (대표) · <a href="mailto:{COMPANY["email"]}">{COMPANY["email"]}</a> · {COMPANY["tel"]}</p>
<p>개인정보 침해 신고·상담: 개인정보침해신고센터(국번 없이 118), 개인정보분쟁조정위원회(1833-6972)</p><p class="muted">시행일: {TODAY}</p>'''
    write('/privacy/', f'개인정보처리방침 - {BRAND}', '공장백서 개인정보처리방침', page_head('개인정보처리방침', '', [('홈', '/'), ('개인정보처리방침', None)]) + f'<section class="sec" style="padding-top:36px"><div class="wrap narrow prose">{privacy}</div></section>', kind='privacy', priority=0.2)

    # ------------------------------------------------------------------ ADMIN
    adm = '''<div class="adm"><nav class="adm-nav" id="adm-nav"><a class="logo" href="/" style="padding:6px 10px 14px">''' + LOGO_SVG + '''<span>공장백서</span></a>
<div class="grp">분석</div><a data-tab="kpi" class="on">📊 KPI 대시보드</a><a data-tab="traffic">🌐 유입·페이지</a>
<div class="grp">운영</div><a data-tab="requests">📥 의뢰 관리</a><a data-tab="listings">📍 공실 제보</a><a data-tab="corrections">🔍 정정 요청</a>
<div class="grp">커뮤니티</div><a data-tab="posts">📝 게시물</a><a data-tab="reports">🚨 신고</a><a data-tab="users">👥 회원</a>
<div class="grp">설정</div><a data-tab="settings">⚙️ 설정</a><a onclick="ADM.logout()">↩ 로그아웃</a></nav>
<main class="adm-main" id="adm-main"><div class="box" style="max-width:420px;margin:60px auto" id="adm-login"><h2>관리자</h2><p class="small muted">관리자 계정으로 로그인했거나, 관리자 키를 입력하세요.</p><form id="adm-key-form" class="form"><input class="in" type="password" id="adm-key" placeholder="관리자 키" autocomplete="off"><button class="btn btn-p">들어가기</button><div class="msg err hide" data-err></div></form></div></main></div>
<div class="toast" id="adm-toast"></div>'''
    write('/admin/', f'관리자 - {BRAND}', '관리자', adm, kind='admin', noindex=True, bare=True,
          scripts=f'<script src="/assets/app.js?v={VER}" defer></script><script src="/assets/admin.js?v={VER}" defer></script>')
