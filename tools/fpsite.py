# -*- coding: utf-8 -*-
"""공장백서 정적 페이지 공통 틀: head(SEO), header, footer, 쓰기 도우미."""
import os, json, html, re, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
SITE = os.environ.get('FP_SITE', 'https://factorypaper.pages.dev').rstrip('/')
BRAND = '공장백서'
BRAND_EN = 'Factory Paper'
TODAY = datetime.date.today().isoformat()
VER = TODAY.replace('-', '')

COMPANY = {
    'name': '주식회사 블랭크', 'ceo': '최시준', 'bizno': '161-86-03494',
    'addr': '서울특별시 강남구 영동대로 602, 6층 제트71(삼성동, 삼성동 미켈란 107)',
    'tel': '010-2384-9580', 'email': 'spaceblank0100@gmail.com',
    'broker': '오르비스 부동산중개법인',
}

PAGES = []  # (path, lang, priority, changefreq, noindex)

def esc(s):
    return html.escape('' if s is None else str(s), quote=True)

def fmt(n, d=0):
    if n is None or n == '':
        return '-'
    try:
        x = float(n)
    except Exception:
        return esc(n)
    if d == 0:
        return f'{round(x):,}'
    return f'{x:,.{d}f}'

def py(m2):
    return '-' if not m2 else f'{m2 / 3.3058:,.0f}'

def pct(a, b, d=1):
    return '-' if not b else f'{a * 100 / b:.{d}f}%'

def img(id_, alt, cls='', sizes='(max-width:900px) 100vw, 50vw', eager=False, w=None, h=None):
    small = id_.endswith('-s')
    base = id_[:-2] if small else id_
    src = f'/img/{base}-s.webp' if small else f'/img/{base}.webp'
    loading = 'eager' if eager else 'lazy'
    wh = f' width="{w}" height="{h}"' if w and h else ''
    c = f' class="{cls}"' if cls else ''
    return (f'<img src="{src}" srcset="/img/{base}-s.webp 720w, /img/{base}.webp 1440w" sizes="{sizes}" '
            f'alt="{esc(alt)}" loading="{loading}" decoding="async"{wh}{c}>')

LOGO_SVG = ('<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="9" fill="#123B6D"/>'
            '<path d="M9 29V17l6 4v-4l6 4v-4l6 4V11h4v18z" fill="#fff"/><rect x="9" y="30.5" width="22" height="2.6" rx="1.3" fill="#F26B1D"/></svg>')

UI = {
    'ko': {
        'nav': [
            ('공장 찾기', '/find/', [('공장 찾기 의뢰', '/find/', '조건을 남기면 맞는 공장을 찾아 드립니다'), ('입지 탐색기', '/explore/', '업종·지역으로 공장이 모인 곳 찾기'),
                                   ('지역 비교', '/compare/', '시군구 최대 4곳을 나란히 비교'), ('공장 데이터', '/data/', '전국 등록공장 22만 곳 지역·업종별 열람'),
                                   ('산업단지', '/complex/', '1,371개 단지 분양률·미분양 필터'), ('지식산업센터', '/kic/', '1,546개 센터 위치·분양 형태')]),
            ('계약 전 검증', '/verify/', [('검증 리포트 신청', '/verify/', '계약 전에 12가지를 확인합니다'), ('리포트 예시 보기', '/verify/sample/', '어떤 결과물을 받는지 미리 보기'),
                                       ('계약 전 체크리스트', '/tools/checklist/', '현장에서 바로 쓰는 점검표'), ('업종 조건 계산기', '/tools/calculator/', '내 업종에 필요한 공장 조건'),
                                       ('진행 조회', '/track/', '접수번호로 진행 상황 확인')]),
            ('공장 가이드', '/guide/', [('처음 오셨나요?', '/start/', '30초 진단으로 할 일 순서 받기'), ('가이드', '/guide/', '공장 임대·등록·인허가 정리'), ('용어사전', '/glossary/', '공장 계약에 나오는 말'),
                                      ('자주 묻는 질문', '/faq/', '이용과 절차 Q&A'), ('서비스 안내', '/service/', '무료 체크부터 입주 세팅까지')]),
            ('커뮤니티', '/community/', [('전체 게시판', '/community/', '공장 이야기가 모이는 곳'), ('공장 Q&A', '/community/qna/', '묻고 답하고 채택받기'),
                                       ('입주·계약 후기', '/community/review/', '직접 겪은 이야기'), ('오늘의 공장 퀴즈', '/quiz/', '하루 한 문제, 포인트 적립')]),
            ('랭킹', '/ranking/', [('활동 랭킹', '/ranking/', '주간·월간·누적 순위'), ('등급·배지 안내', '/levels/', '견습생부터 명장까지')]),
        ],
        'search': '검색', 'login': '로그인', 'signup': '회원가입',
    },
}

LANGS = [('ko', '한국어', '/'), ('en', 'English', '/en/'), ('zh', '中文', '/zh/'), ('ja', '日本語', '/ja/')]

def head(title, desc, path, lang='ko', jsonld=None, noindex=False, alt=None, og=None, kind='', extra_head=''):
    url = SITE + path
    og = og or '/img/og.png'
    ogu = og if og.startswith('http') else SITE + og
    t = esc(title)
    hreflang = ''
    if alt:
        for lg, p in alt.items():
            hreflang += f'<link rel="alternate" hreflang="{lg}" href="{SITE}{p}">'
        if 'ko' in alt:
            hreflang += f'<link rel="alternate" hreflang="x-default" href="{SITE}{alt["ko"]}">'
        elif 'en' in alt:
            hreflang += f'<link rel="alternate" hreflang="x-default" href="{SITE}{alt["en"]}">'
    ld = ''
    for j in (jsonld or []):
        ld += '<script type="application/ld+json">' + json.dumps(j, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>'
    loc = {'ko': 'ko_KR', 'en': 'en_US', 'zh': 'zh_CN', 'ja': 'ja_JP'}[lang]
    site_name = BRAND if lang == 'ko' else f'{BRAND_EN} ({BRAND})'
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
{'<meta name="robots" content="noindex,follow">' if noindex else '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">'}
{hreflang}
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(site_name)}">
<meta property="og:locale" content="{loc}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{ogu}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{ogu}">
<meta name="theme-color" content="#ffffff">
<meta name="naver-site-verification" content="">
<meta name="google-site-verification" content="">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/icon-192.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="{BRAND} 가이드" href="/rss.xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/site.css?v={VER}">
{ld}
{extra_head}
</head>
<body data-kind="{esc(kind)}">
<a class="skip" href="#main">본문 바로가기</a>
'''

def header(lang='ko', active='', alt=None):
    alt = alt or {}
    opts = ''.join(f'<option value="{alt.get(lg, p)}"{" selected" if lg == lang else ""}>{n}</option>' for lg, n, p in LANGS)
    langsel = f'<label class="lang"><span class="sr">Language</span><select id="lang-sel" aria-label="Language">{opts}</select></label>'
    search_icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
    menu_icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
    if lang == 'ko':
        nav = ''
        mnav = ''
        for name, href, subs in UI['ko']['nav']:
            on = ' class="on"' if active and href.startswith(active) else ''
            sub = ''.join(f'<a href="{h}">{esc(n)}<span>{esc(d)}</span></a>' for n, h, d in subs)
            nav += f'<li><a href="{href}"{on}>{esc(name)}</a><div class="sub">{sub}</div></li>'
            mnav += f'<div class="g">{esc(name)}</div>' + ''.join(f'<a href="{h}">{esc(n)}</a>' for n, h, d in subs)
        mnav += '<div class="g">편의 기능</div><a href="/saved/">관심 목록·최근 본 페이지</a><a href="#" data-quick>간편 상담 요청</a><a href="#" data-fs onclick="return false">글자 크게</a>'
        mnav += '<div class="g">계정</div><div id="mnav-me"></div><div class="g">Language</div>' + ''.join(f'<a href="{alt.get(lg, p)}">{n}</a>' for lg, n, p in LANGS)
        right = (f'<button class="hd-search" type="button" data-open-search aria-label="검색 (단축키 /)">{search_icon}<span>지역·업종·회사명 검색</span><kbd>/</kbd></button>'
                 f'<a class="icon-btn hide-m" href="/saved/" aria-label="관심 목록" title="관심 목록·최근 본 페이지">☆</a>'
                 f'<span class="hide-m">{langsel}</span><span id="hd-me" style="display:flex;gap:8px"></span>'
                 f'<button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="메뉴" aria-expanded="false">{menu_icon}</button>')
        home = '/'
        brand = f'{LOGO_SVG}<span>{BRAND}</span>'
    else:
        I = INTL_UI[lang]
        nav = ''.join(f'<li><a href="{h}"{" class=on" if active == h else ""}>{esc(n)}</a></li>' for n, h in I['nav'])
        mnav = ''.join(f'<a href="{h}">{esc(n)}</a>' for n, h in I['nav']) + '<div class="g">Language</div>' + ''.join(f'<a href="{alt.get(lg, p)}">{n}</a>' for lg, n, p in LANGS)
        right = (f'<span class="hide-m">{langsel}</span><a class="btn btn-o btn-sm" href="/{lang}/contact/">{esc(I["cta"])}</a>'
                 f'<button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="Menu" aria-expanded="false">{menu_icon}</button>')
        home = f'/{lang}/'
        brand = f'{LOGO_SVG}<span>{BRAND_EN}</span><small>{esc(I["tag"])}</small>'
    return f'''<header class="hd"><div class="wrap hd-in">
<a class="logo" href="{home}" aria-label="{BRAND} 홈">{brand}</a>
<nav aria-label="주 메뉴" style="flex:1"><ul class="gnb">{nav}</ul></nav>
<div class="hd-r">{right}</div>
</div><nav class="mnav" id="mnav" aria-label="모바일 메뉴">{mnav}</nav></header>
<div class="sov" id="sov" role="dialog" aria-label="검색"><div class="box"><div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="지역·업종·산업단지·지식산업센터·궁금한 말" aria-label="검색어"></div><div class="sres"></div></div></div>
'''

def footer(lang='ko'):
    C = COMPANY
    ai = {'ko': '사이트의 현장 사진과 일러스트는 이해를 돕기 위해 생성형 AI로 연출한 이미지입니다. 실제 매물이나 특정 공장을 촬영한 사진이 아닙니다.',
          'en': 'Photos and illustrations on this site are AI-generated for illustration only and do not depict actual listings.',
          'zh': '本网站的照片与插图均为生成式AI制作的示意图，并非实际房源或特定工厂的照片。',
          'ja': '当サイトの写真・イラストは生成AIによるイメージで、実際の物件や特定の工場を撮影したものではありません。'}[lang]
    data = {'ko': '공장 데이터 출처: 한국산업단지공단 팩토리온 전국 등록공장 현황(기준일 2026-06-30)·지식산업센터 현황(2026-11-30)·산업단지 현황. 공개 정보를 보기 쉽게 정리했으며 실제 현황과 다를 수 있습니다.',
            'en': 'Factory data: Korea Industrial Complex Corp. (FactoryOn) public registry, as of 2026-06-30. Figures may differ from current status.',
            'zh': '工厂数据来源：韩国产业园区公团 FactoryOn 公开登记信息（截至2026-06-30），可能与实际情况存在差异。',
            'ja': '工場データ出典：韓国産業団地公団 FactoryOn 公開登録情報（2026-06-30時点）。実際の状況と異なる場合があります。'}[lang]
    if lang == 'ko':
        cols = '''
<div><h4>공장 찾기</h4><ul><li><a href="/find/">공장 찾기 의뢰</a></li><li><a href="/explore/">입지 탐색기</a></li><li><a href="/compare/">지역 비교</a></li><li><a href="/data/">공장 데이터</a></li><li><a href="/region/">지역별 공장</a></li><li><a href="/industry/">업종별 공장</a></li><li><a href="/complex/">산업단지</a></li><li><a href="/kic/">지식산업센터</a></li></ul></div>
<div><h4>계약 전 검증</h4><ul><li><a href="/verify/">검증 리포트</a></li><li><a href="/verify/sample/">리포트 예시</a></li><li><a href="/tools/checklist/">계약 전 체크리스트</a></li><li><a href="/tools/calculator/">업종 조건 계산기</a></li><li><a href="/track/">진행 조회</a></li><li><a href="/owners/">공장주·중개사</a></li></ul></div>
<div><h4>배우기</h4><ul><li><a href="/start/">처음 오셨나요?</a></li><li><a href="/guide/">공장 가이드</a></li><li><a href="/glossary/">용어사전</a></li><li><a href="/faq/">자주 묻는 질문</a></li><li><a href="/community/">커뮤니티</a></li><li><a href="/ranking/">랭킹</a></li></ul></div>
<div><h4>공장백서</h4><ul><li><a href="/about/">소개</a></li><li><a href="/saved/">관심 목록</a></li><li><a href="/service/">서비스·요금 원칙</a></li><li><a href="/data-sources/">데이터 출처와 기준</a></li><li><a href="/correction/">정보 정정·삭제 요청</a></li><li><a href="/terms/">이용약관</a></li><li><a href="/privacy/"><b>개인정보처리방침</b></a></li></ul></div>'''
        biz = (f'<b>{C["name"]}</b> · 대표 {C["ceo"]} · 사업자등록번호 {C["bizno"]}<br>{C["addr"]}<br>'
               f'고객센터 <a href="tel:{C["tel"].replace("-", "")}">{C["tel"]}</a> · <a href="mailto:{C["email"]}">{C["email"]}</a><br>'
               f'공장 매물의 표시·광고와 중개는 개업공인중개사({C["broker"]})가 맡으며, {C["name"]}는 중개보수를 받지 않습니다.<br>{data}<br>{ai}<br>© {datetime.date.today().year} {BRAND}. All rights reserved.')
        lead = '공장을 찾는 일부터 계약 전 확인, 입주 준비까지. 공장에 관한 정보를 한 권의 백서처럼 정리합니다.'
    else:
        I = INTL_UI[lang]
        cols = '<div><h4>' + esc(I['menu']) + '</h4><ul>' + ''.join(f'<li><a href="{h}">{esc(n)}</a></li>' for n, h in I['nav']) + '</ul></div>'
        cols += f'<div><h4>Korean</h4><ul><li><a href="/">한국어 사이트</a></li><li><a href="/data/">공장 데이터</a></li><li><a href="/guide/">공장 가이드</a></li></ul></div>'
        biz = (f'<b>BLANK Co., Ltd. ({C["name"]})</b> · CEO Choi Si-jun · Business Reg. No. {C["bizno"]}<br>602 Yeongdong-daero, 6F Z71, Gangnam-gu, Seoul, Korea<br>'
               f'<a href="mailto:{C["email"]}">{C["email"]}</a><br>{data}<br>{ai}<br>© {datetime.date.today().year} {BRAND_EN}.')
        lead = I['flead']
    return f'''<footer class="ft"><div class="wrap">
<div class="ft-grid"><div><a class="logo" href="/">{LOGO_SVG}<span>{BRAND}</span></a><p class="mt2 small">{esc(lead)}</p></div>{cols}</div>
<div class="biz">{biz}</div>
{'<p class="mt2 no-print"><button type="button" class="btn btn-l btn-sm" data-fs>글자 크게</button> <button type="button" class="btn btn-l btn-sm" data-quick>간편 상담 요청</button></p>' if lang == 'ko' else ''}
</div></footer>
<script src="/assets/app.js?v={VER}" defer></script>
<script src="/assets/plus.js?v={VER}" defer></script>
'''

def crumbs_html(crumbs):
    if not crumbs:
        return ''
    lis = ''.join(f'<li><a href="{h}">{esc(n)}</a></li>' if h else f'<li aria-current="page">{esc(n)}</li>' for n, h in crumbs)
    return f'<ol class="crumb">{lis}</ol>'

def crumbs_ld(crumbs):
    items = []
    for i, (n, h) in enumerate(crumbs):
        it = {'@type': 'ListItem', 'position': i + 1, 'name': n}
        if h:
            it['item'] = SITE + h
        items.append(it)
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': items}

def write(path, title, desc, body, lang='ko', jsonld=None, crumbs=None, noindex=False, alt=None, og=None,
          kind='', active='', scripts='', priority=0.5, freq='monthly', extra_head='', bare=False):
    """path: '/find/' 형식. index.html 로 기록한다."""
    lds = list(jsonld or [])
    if crumbs:
        lds.append(crumbs_ld(crumbs))
    doc = head(title, desc, path, lang, lds, noindex, alt, og, kind, extra_head)
    if bare:
        doc += body + scripts + '<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body></html>'
    else:
        doc += header(lang, active, alt) + '<main id="main">' + body + '</main>' + footer(lang) + scripts + '<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body></html>'
    fp = os.path.join(PUB, path.strip('/'), 'index.html') if path.endswith('/') else os.path.join(PUB, path.lstrip('/'))
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    doc = re.sub(r'\n\s*\n', '\n', doc)
    with open(fp, 'w', encoding='utf-8') as f:
        f.write(doc)
    PAGES.append((path, lang, priority, freq, noindex))

def page_head(title, lead='', crumbs=None, extra=''):
    return f'''<section class="ph"><div class="wrap">{crumbs_html(crumbs)}<h1>{esc(title)}</h1>{f'<p class="lead">{lead}</p>' if lead else ''}{extra}</div></section>'''

def org_ld():
    C = COMPANY
    return {
        '@context': 'https://schema.org', '@type': 'Organization', '@id': SITE + '/#org', 'name': BRAND,
        'alternateName': [BRAND_EN, 'Factory Paper', '공장 백서'], 'url': SITE + '/', 'logo': SITE + '/img/icon-512.png',
        'email': C['email'], 'telephone': '+82-10-2384-9580',
        'parentOrganization': {'@type': 'Organization', 'name': C['name'], 'taxID': C['bizno'],
                               'address': {'@type': 'PostalAddress', 'streetAddress': '영동대로 602, 6층 제트71', 'addressLocality': '강남구',
                                           'addressRegion': '서울특별시', 'addressCountry': 'KR'}},
        'areaServed': {'@type': 'Country', 'name': 'South Korea'},
        'knowsAbout': ['공장 임대', '공장 매매', '공장등록', '산업단지', '지식산업센터', '계획입지', '개별입지', '용도지역', '공장 계약 전 확인'],
    }

def bars(items, total=None, label=lambda x: x[0], value=lambda x: x[1], link=None, limit=10):
    items = list(items)[:limit]
    if not items:
        return '<p class="muted small">자료가 없습니다.</p>'
    mx = max(value(x) for x in items) or 1
    out = []
    for x in items:
        v = value(x)
        lb = esc(label(x))
        if link:
            h = link(x)
            if h:
                lb = f'<a href="{h}">{lb}</a>'
        share = f' <span class="muted xs">{pct(v, total)}</span>' if total else ''
        out.append(f'<div class="bar"><span class="t" title="{esc(label(x))}">{lb}</span><span class="b"><i style="width:{v * 100 / mx:.1f}%"></i></span><span class="v">{fmt(v)}{share}</span></div>')
    return '<div class="bars">' + ''.join(out) + '</div>'

def split_bar(parts):
    tot = sum(v for _, v, _ in parts) or 1
    s = ''.join(f'<i style="width:{v * 100 / tot:.2f}%;background:{c}"></i>' for _, v, c in parts)
    lg = ''.join(f'<span style="--c:{c}">{esc(n)} {fmt(v)} ({v * 100 / tot:.1f}%)</span>' for n, v, c in parts)
    return f'<div class="split">{s}</div><div class="legend">{lg}</div>'

def faq_html(qas):
    return '<div class="faq">' + ''.join(f'<details><summary>{esc(q)}</summary><div>{a}</div></details>' for q, a in qas) + '</div>'

def faq_ld(qas):
    strip = lambda s: re.sub(r'<[^>]+>', '', s)
    return {'@context': 'https://schema.org', '@type': 'FAQPage',
            'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': strip(a)}} for q, a in qas]}

# 외국어 UI 문자열
INTL_UI = {
    'en': {'nav': [('Home', '/en/'), ('Services', '/en/services/'), ('How it works', '/en/process/'), ('Regions', '/en/regions/'),
                   ('Investor guide', '/en/guide/'), ('FAQ', '/en/faq/'), ('Contact', '/en/contact/')],
           'cta': 'Inquire', 'tag': 'Find & verify factories in Korea', 'menu': 'Menu',
           'flead': 'Factory Paper helps companies find industrial space in Korea and check it before they sign.'},
    'zh': {'nav': [('首页', '/zh/'), ('服务', '/zh/services/'), ('流程', '/zh/process/'), ('地区数据', '/zh/regions/'),
                   ('投资指南', '/zh/guide/'), ('常见问题', '/zh/faq/'), ('咨询', '/zh/contact/')],
           'cta': '在线咨询', 'tag': '韩国工厂寻找与签约前核查', 'menu': '菜单',
           'flead': '工厂白书帮助企业在韩国寻找工厂空间，并在签约前完成核查。'},
    'ja': {'nav': [('ホーム', '/ja/'), ('サービス', '/ja/services/'), ('ご利用の流れ', '/ja/process/'), ('地域データ', '/ja/regions/'),
                   ('進出ガイド', '/ja/guide/'), ('よくある質問', '/ja/faq/'), ('お問い合わせ', '/ja/contact/')],
           'cta': 'お問い合わせ', 'tag': '韓国の工場探しと契約前チェック', 'menu': 'メニュー',
           'flead': '工場白書は、韓国で工場スペースを探す企業の物件探しと契約前の確認をサポートします。'},
}
