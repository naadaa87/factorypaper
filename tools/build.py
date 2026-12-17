# -*- coding: utf-8 -*-
"""공장백서 정적 사이트 빌드.
사용: python3 tools/build.py  (먼저 tools/prep.py 로 data/agg.json 과 public/data 를 만든다)
결과물은 public/ 에 생기며 Cloudflare Pages가 그대로 배포한다."""
import os, sys, json, shutil, hashlib, re, html, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fpsite
from fpsite import *  # noqa
from content import GUIDES, FAQ, GLOSSARY, QUIZ
import pages_core, pages_data, pages_intl, pages_plus, prep_plus

KEEP = {'assets', 'img', 'data'}

def clean():
    for name in os.listdir(PUB):
        p = os.path.join(PUB, name)
        if name in KEEP:
            continue
        if os.path.isdir(p):
            shutil.rmtree(p)
        elif name.endswith(('.html', '.xml', '.txt', '.json', '.webmanifest', '.svg')) or name.startswith('_'):
            os.remove(p)

def make_images():
    from PIL import Image, ImageDraw, ImageFont
    f_b = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
    f_m = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
    def logo(d, x, y, s):
        d.rounded_rectangle([x, y, x + s, y + s], radius=int(s * .22), fill='#123B6D')
        k = s / 40
        pts = [(9, 29), (9, 17), (15, 21), (15, 17), (21, 21), (21, 17), (27, 21), (27, 11), (31, 11), (31, 29)]
        d.polygon([(x + a * k, y + b * k) for a, b in pts], fill='#FFFFFF')
        d.rounded_rectangle([x + 9 * k, y + 30.5 * k, x + 31 * k, y + 33.1 * k], radius=int(1.3 * k), fill='#F26B1D')
    # og image
    im = Image.new('RGB', (1200, 630), '#FFFFFF')
    d = ImageDraw.Draw(im)
    try:
        ph = Image.open(os.path.join(PUB, 'img', 'p01.webp')).convert('RGB')
        ph = ph.resize((520, int(ph.height * 520 / ph.width)))
        ph = ph.crop((0, 0, 520, 630)) if ph.height >= 630 else ph.resize((520, 630))
        im.paste(ph, (680, 0))
        d.rectangle([680, 0, 686, 630], fill='#F26B1D')
    except Exception as e:
        print('og photo skipped', e)
    logo(d, 70, 80, 84)
    d.text((70, 200), '공장백서', font=ImageFont.truetype(f_b, 92, index=1), fill='#123B6D')
    d.text((72, 330), '공장 찾기 · 계약 전 검증', font=ImageFont.truetype(f_m, 40, index=1), fill='#111827')
    d.text((72, 392), '전국 공장 데이터 22만 건 무료 공개', font=ImageFont.truetype(f_m, 30, index=1), fill='#6B7280')
    d.rounded_rectangle([72, 480, 330, 540], radius=14, fill='#F26B1D')
    d.text((96, 490), '무료 의뢰하기', font=ImageFont.truetype(f_b, 30, index=1), fill='#FFFFFF')
    im.save(os.path.join(PUB, 'img', 'og.png'), optimize=True)
    for s in (192, 512):
        ic = Image.new('RGBA', (s, s), (255, 255, 255, 0))
        logo(ImageDraw.Draw(ic), 0, 0, s)
        ic.save(os.path.join(PUB, 'img', f'icon-{s}.png'))

def write_txt(name, text):
    with open(os.path.join(PUB, name), 'w', encoding='utf-8') as f:
        f.write(text)

def sitemaps(factory_urls):
    groups = {'pages': [], 'regions': [], 'industries': [], 'complexes': [], 'kic': [], 'intl': [], 'guides': []}
    for path, lang, pr, fq, noindex in fpsite.PAGES:
        if noindex:
            continue
        if lang != 'ko':
            g = 'intl'
        elif path.startswith('/region/'):
            g = 'regions'
        elif path.startswith('/industry/'):
            g = 'industries'
        elif path.startswith('/complex/'):
            g = 'complexes'
        elif path.startswith('/kic/'):
            g = 'kic'
        elif path.startswith('/guide/') or path in ('/glossary/', '/faq/'):
            g = 'guides'
        else:
            g = 'pages'
        groups[g].append((path, pr, fq))
    files = []
    def wr(name, rows):
        x = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        for p, pr, fq in rows:
            x.append(f'<url><loc>{SITE}{p}</loc><lastmod>{TODAY}</lastmod><changefreq>{fq}</changefreq><priority>{pr:.1f}</priority></url>')
        x.append('</urlset>')
        write_txt(name, '\n'.join(x))
        files.append(name)
    for g, rows in groups.items():
        if rows:
            wr(f'sitemap-{g}.xml', rows)
    per = 45000
    for i in range(0, len(factory_urls), per):
        wr(f'sitemap-factories-{i // per + 1}.xml', [(u, 0.3, 'yearly') for u in factory_urls[i:i + per]])
    idx = ['<?xml version="1.0" encoding="UTF-8"?>', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    idx += [f'<sitemap><loc>{SITE}/{f}</loc><lastmod>{TODAY}</lastmod></sitemap>' for f in files]
    idx.append('</sitemapindex>')
    write_txt('sitemap.xml', '\n'.join(idx))
    return files

def strip(s):
    s = re.sub(r'<(script|style)[^>]*>.*?</\1>', '', s, flags=re.S)
    s = re.sub(r'</(p|h2|h3|li|tr)>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    return html.unescape(re.sub(r'\n\s*\n+', '\n\n', s)).strip()

def seo_files(A, indexnow_key):
    nat = A['nat']; total = A['total']
    write_txt('robots.txt', f'''# {BRAND}
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /mypage/
Disallow: /community/write/
Disallow: /search/

User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Yeti
Allow: /
User-agent: Daum
Allow: /

Sitemap: {SITE}/sitemap.xml
''')
    top = sorted(A['regions'], key=lambda r: -r['agg']['n'])
    reg_lines = '\n'.join(f'- [{r["sido"]} 공장 현황]({SITE}/region/{r["slug"]}/): 등록공장 {r["agg"]["n"]:,}곳, 계획입지 {pct(r["agg"]["plan"], r["agg"]["n"])}, 임대 {pct(r["agg"]["rent"], r["agg"]["n"])}' for r in top)
    guide_lines = '\n'.join(f'- [{g["title"]}]({SITE}/guide/{g["slug"]}/): {g["answer"]}' for g in GUIDES)
    write_txt('llms.txt', f'''# {BRAND} ({BRAND_EN})

> {BRAND}는 한국에서 공장 임대·매매를 찾는 기업과 제조 창업자를 위한 서비스입니다. 조건을 받으면 맞는 공장 후보를 찾아 비교해 주고(공장 찾기 의뢰), 계약 전에 용도지역·건축물 용도·공장등록 가능성·산업단지 요건·환경 인허가·전력·층고와 하중·진입로·용수와 배수·권리관계·임대차 조건·운영 위험 12가지를 확인해 판정합니다(계약 전 검증 리포트). 한국산업단지공단 팩토리온 공개 자료로 만든 전국 공장 데이터를 무료로 공개합니다.

운영: {COMPANY["name"]} (사업자등록번호 {COMPANY["bizno"]}). 매물 표시·광고와 중개는 제휴 개업공인중개사({COMPANY["broker"]})가 맡고, 운영사는 중개보수를 받지 않습니다.

## 핵심 수치 (기준일 2026-06-30, 지식산업센터 2026-11-30)
- 전국 등록공장 명부 {total:,}건, 계획입지 {nat["plan"]:,}건({pct(nat["plan"], total)}), 개별입지 {nat["indiv"]:,}건({pct(nat["indiv"], total)})
- 자가 {nat["own"]:,}건({pct(nat["own"], total)}), 임대 {nat["rent"]:,}건({pct(nat["rent"], total)})
- 제조시설 면적 중앙값 {nat["mfg_med"]}㎡(약 {py(nat["mfg_med"])}평)
- 산업단지 {len(A["complexes"]):,}곳, 지식산업센터 {len(A["kics"]):,}곳, 시군구 {len(A["sggs"])}곳

## 주요 페이지
- [공장 찾기 의뢰]({SITE}/find/): 무료. 업종·지역·면적·설비 조건 접수
- [계약 전 검증 리포트]({SITE}/verify/): 12항목 판정(적합·조건부·부적합·미확인)과 근거
- [업종 조건 계산기]({SITE}/tools/calculator/): 필요 전력·층고·하중·차량 추정
- [계약 전 체크리스트]({SITE}/tools/checklist/): 인쇄용 25항목
- [입지 탐색기]({SITE}/explore/): 업종(제조업 분류)별 공장 밀집 시군구 순위와 특화도
- [지역 비교]({SITE}/compare/): 시군구 4곳까지 공장 수·임대 비율·규모 비교
- [상황별 길잡이]({SITE}/start/): 첫 공장·이전·검증·공실 등록 상황별 진행 순서
- [검증 리포트 예시]({SITE}/verify/sample/): 12항목 판정과 근거, 특약 제안 예시(가상 사례)
- [전국 공장 데이터]({SITE}/data/), [지역별]({SITE}/region/), [업종별]({SITE}/industry/), [산업단지]({SITE}/complex/), [지식산업센터]({SITE}/kic/)
- [용어사전]({SITE}/glossary/), [자주 묻는 질문]({SITE}/faq/), [데이터 출처와 기준]({SITE}/data-sources/)
- 외국어: [English]({SITE}/en/), [中文]({SITE}/zh/), [日本語]({SITE}/ja/)

## 지역별 공장
{reg_lines}

## 가이드
{guide_lines}

## 전체 텍스트
- [llms-full.txt]({SITE}/llms-full.txt)
''')
    full = [f'# {BRAND} 가이드 전문\n']
    for g in GUIDES:
        full.append(f'\n## {g["title"]}\nURL: {SITE}/guide/{g["slug"]}/\n\n핵심 답변: {g["answer"]}\n\n{strip(g["body"].replace("{broker}", COMPANY["broker"]))}\n')
        for q, a in g.get('faq', []):
            full.append(f'Q. {q}\nA. {strip(a)}\n')
    full.append('\n## 자주 묻는 질문\n' + '\n'.join(f'Q. {q}\nA. {strip(a)}\n' for q, a in FAQ))
    full.append('\n## 용어사전\n' + '\n'.join(f'- {t}: {d}' for t, d, _ in GLOSSARY))
    write_txt('llms-full.txt', '\n'.join(full))
    items = ''.join(f'<item><title>{esc(g["title"])}</title><link>{SITE}/guide/{g["slug"]}/</link><guid>{SITE}/guide/{g["slug"]}/</guid><pubDate>{time.strftime("%a, %d %b %Y 09:00:00 +0900", time.strptime(g["date"], "%Y-%m-%d"))}</pubDate><description>{esc(g["desc"])}</description></item>' for g in GUIDES)
    write_txt('rss.xml', f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>{BRAND} 공장 가이드</title><link>{SITE}/guide/</link><description>공장 임대·매매·공장등록·산업단지 가이드</description><language>ko</language>{items}</channel></rss>')
    write_txt('manifest.webmanifest', json.dumps({'name': BRAND, 'short_name': BRAND, 'start_url': '/', 'display': 'standalone', 'background_color': '#ffffff', 'theme_color': '#123B6D',
                                                 'icons': [{'src': '/img/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '/img/icon-512.png', 'sizes': '512x512', 'type': 'image/png'}]}, ensure_ascii=False))
    write_txt('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">' + LOGO_SVG.split('aria-hidden="true">')[1])
    write_txt(f'{indexnow_key}.txt', indexnow_key)
    write_txt('_headers', '''/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/assets/*
  Cache-Control: public, max-age=604800
/img/*
  Cache-Control: public, max-age=2592000, immutable
/data/*
  Cache-Control: public, max-age=86400
  Access-Control-Allow-Origin: *
/admin/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
/mypage/*
  X-Robots-Tag: noindex
''')
    write_txt('_routes.json', json.dumps({'version': 1, 'include': ['/api/*', '/factory/*'], 'exclude': []}))

def fn_template(A):
    """Pages Function(공장 상세)이 쓰는 HTML 틀과 메타데이터를 lib/tpl.js 로 만든다."""
    page = fpsite.head('%%TITLE%%', '%%DESC%%', '%%PATH%%', 'ko', [], False, None, None, 'factory', '%%LD%%').replace('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">', '%%ROBOTS%%')
    page += fpsite.header('ko', '/find/') + '<main id="main">%%BODY%%</main>' + fpsite.footer('ko') + '<script src="/assets/explorer.js?v=' + VER + '" defer></script><script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body></html>'
    page = re.sub(r'\n\s*\n', '\n', page)
    sgg = {}
    for s in A['sggs']:
        sgg[f'{s["sido_slug"]}/{s["slug"]}'] = [s['sido'], s['sgg'], s['n']]
    reg = {r['slug']: [r['sido'], r['short']] for r in A['regions']}
    js = ('// 자동 생성 파일 (tools/build.py) — 직접 고치지 마세요\n'
          f'export const PAGE = {json.dumps(page, ensure_ascii=False)};\n'
          f'export const SITE = {json.dumps(SITE)};\n'
          f'export const VER = {json.dumps(VER)};\n'
          f'export const CHUNK = {A["chunk"]};\n'
          f'export const SGG = {json.dumps(sgg, ensure_ascii=False, separators=(",", ":"))};\n'
          f'export const SIDO = {json.dumps(reg, ensure_ascii=False, separators=(",", ":"))};\n'
          f'export const KNAME = {json.dumps(A["kname_all"], ensure_ascii=False, separators=(",", ":"))};\n'
          f'export const KPAGE = {json.dumps(sorted(A["kname"].keys()), separators=(",", ":"))};\n')
    with open(os.path.join(ROOT, 'lib', 'tpl.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    q = '// 자동 생성 (tools/content.py QUIZ)\nexport const QUIZ = ' + json.dumps([{'q': q, 'o': o, 'a': a, 'e': e} for q, o, a, e in QUIZ], ensure_ascii=False) + ';\n'
    with open(os.path.join(ROOT, 'lib', 'quiz.js'), 'w', encoding='utf-8') as f:
        f.write(q)

def page_404():
    body = '<section class="sec"><div class="wrap narrow center"><div style="font-size:56px">🏭</div><h1>페이지를 찾을 수 없습니다</h1><p class="muted">주소가 바뀌었거나 없는 페이지입니다. 검색하거나 아래 메뉴로 이동해 보세요.</p><p><button class="btn btn-p" data-open-search>검색하기</button> <a class="btn btn-l" href="/">홈으로</a> <a class="btn btn-l" href="/data/">공장 데이터</a></p></div></section>'
    write('/404.html', f'페이지를 찾을 수 없습니다 - {BRAND}', '요청한 페이지가 없습니다.', body, noindex=True)

def main():
    t0 = time.time()
    A = json.load(open(os.path.join(ROOT, 'data', 'agg.json')))
    images = json.load(open(os.path.join(ROOT, 'data', 'images.json')))
    factory_urls = json.load(open(os.path.join(ROOT, 'data', 'sitemap_factories.json')))
    clean()
    make_images()
    pages_core.build_core(A, images)
    pages_data.build_data(A, images)
    pages_intl.build_intl(A)
    pages_plus.build_plus(A)
    prep_plus.main()
    page_404()
    key = hashlib.sha1((SITE + 'factorypaper-indexnow').encode()).hexdigest()[:32]
    seo_files(A, key)
    files = sitemaps(factory_urls)
    fn_template(A)
    n_html = sum(1 for p in fpsite.PAGES)
    n_files = sum(len(fs) for _, _, fs in os.walk(PUB))
    print(f'pages {n_html}, sitemap files {len(files)}, factory urls {len(factory_urls)}, total files in public {n_files}, indexnow {key}, {time.time() - t0:.1f}s')
    if n_files > 19500:
        print('WARNING: Cloudflare Pages 파일 수 한도(20,000)에 가깝습니다')

if __name__ == '__main__':
    main()
