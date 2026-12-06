# -*- coding: utf-8 -*-
"""고도화 페이지: 상황별 길잡이, 입지 탐색기, 지역 비교, 관심 목록, 검증 리포트 예시"""
import json
from fpsite import *  # noqa
from prep import DIV

def S(name):
    return f'<script src="/assets/{name}.js?v={VER}" defer></script>'

def build_plus(A):
    total = A['total']
    divs_json = '<script type="application/json" id="ex-divs">' + json.dumps(DIV, ensure_ascii=False) + '</script>'
    regions = A['regions']

    # ------------------------------------------------------------------ /start/
    feats = [
        ('🧭', '입지 탐색기', '업종을 고르면 그 업종 공장이 많이 모인 시군구를 순위로 보여 줍니다.', '/explore/'),
        ('⚖️', '지역 비교', '후보 지역을 4곳까지 담아 공장 수, 임대 비율, 평균 규모를 나란히 봅니다.', '/compare/'),
        ('🧮', '업종 조건 계산기', '설비 목록으로 필요한 전력, 층고, 하중, 진입 차량을 가늠합니다.', '/tools/calculator/'),
        ('📋', '계약 전 체크리스트', '답사 때 인쇄해서 쓰는 25개 점검 항목입니다.', '/tools/checklist/'),
        ('🔎', '통합 검색', '지역, 업종, 산업단지, 지식산업센터, 회사 이름을 한 번에 찾습니다. 키보드 / 키로 열립니다.', '/search/'),
        ('☆', '관심 목록', '눈여겨본 지역과 공장을 담아 두고 다음에 이어서 봅니다.', '/saved/'),
        ('📝', '공장 찾기 의뢰', '조건을 남기면 담당자가 맞는 후보를 찾아 비교표로 드립니다. 무료입니다.', '/find/'),
        ('✅', '계약 전 검증', '봐 둔 공장의 12가지를 서류와 현장에서 확인해 판정합니다.', '/verify/'),
    ]
    cards = ''.join(f'<a class="tool" href="{h}"><span class="ic">{e}</span><div><h3>{esc(t)}</h3><p>{esc(d)}</p></div></a>' for e, t, d, h in feats)
    order = [('무엇을 만드는지 정리', '업종 코드, 주요 설비, 출고 차량, 물 사용, 소음·냄새를 한 장에 적습니다.'),
             ('지역을 2~3곳으로', '거래처와 출퇴근, 같은 업종이 모인 곳을 기준으로 좁힙니다.'),
             ('공간 유형 고르기', '소형 단독 공장, 제조업소, 지식산업센터 중 설비와 예산에 맞는 형태를 정합니다.'),
             ('후보를 같은 기준으로 비교', '임대료만이 아니라 전력 증설, 배수 공사, 화물 접근까지 한 표에 놓습니다.'),
             ('계약 전 12가지 확인', '용도지역, 공장등록, 전력, 층고, 권리관계를 확인하고 특약으로 정리합니다.')]
    steps = ''.join(f'<div class="step"><h3>{esc(t)}</h3><p>{esc(d)}</p></div>' for t, d in order)
    qas = [('공장백서는 어디서부터 보면 되나요?', '위의 30초 진단에서 상황을 고르면 할 일 순서와 필요한 도구, 읽을 글을 안내해 드립니다. 급하시면 간편 상담 요청으로 이름과 연락처만 남기셔도 됩니다.'),
           ('회원가입을 해야 쓸 수 있나요?', '공장 데이터, 검색, 입지 탐색기, 지역 비교, 계산기, 체크리스트, 의뢰는 모두 가입 없이 쓸 수 있습니다. 커뮤니티 글쓰기와 포인트·등급은 가입 후 이용합니다.'),
           ('관심 목록은 어디에 저장되나요?', '지금 쓰는 기기의 브라우저에 저장됩니다. 다른 기기와는 공유되지 않습니다.')]
    body = page_head('처음 오셨나요? 상황별 길잡이', '질문 세 개에 답하면 지금 상황에 맞는 순서와 도구를 안내해 드립니다. 30초면 됩니다.', [('홈', '/'), ('상황별 길잡이', None)]) + f'''
<section class="sec" style="padding-top:32px"><div class="wrap">
<div class="layout"><div><div class="box" id="diag" style="padding:26px" aria-live="polite"><p class="muted">불러오는 중…</p></div></div>
<aside class="aside"><div class="box">{img('i05-s', '조건을 정리하는 일러스트', sizes='320px')}<h3 class="mt2">전화가 더 편하신가요?</h3><p class="small muted">이름과 연락처만 남기면 담당자가 전화로 조건을 함께 정리합니다.</p><button type="button" class="btn btn-o btn-block" data-quick>간편 상담 요청</button></div></aside></div>
<h2 class="mt4">공장백서로 할 수 있는 일</h2><div class="tools" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">{cards}</div>
<h2 class="mt4">공장을 구하는 다섯 단계</h2><div class="steps" style="grid-template-columns:repeat(5,1fr)">{steps}</div>
<p class="small mt2"><a class="link" href="/guide/first-factory-guide/">첫 공장을 구하는 순서 자세히 읽기 →</a></p>
<div class="narrow mt4" style="margin-left:0"><h2>자주 묻는 질문</h2>{faq_html(qas)}</div>
</div></section>
<style>@media(max-width:900px){{.steps[style]{{grid-template-columns:1fr 1fr!important}}}}@media(max-width:600px){{.steps[style]{{grid-template-columns:1fr!important}}}}</style>'''
    write('/start/', f'처음 오셨나요? 공장 구하기 상황별 길잡이 - {BRAND}', '첫 공장 마련, 이전·확장, 봐 둔 공장 확인, 공장 임대 놓기까지. 질문 세 개로 지금 상황에 맞는 순서와 도구, 읽을 글을 안내합니다.',
          body, crumbs=[('홈', '/'), ('상황별 길잡이', None)], jsonld=[faq_ld(qas), {'@context': 'https://schema.org', '@type': 'HowTo', 'name': '공장을 구하는 다섯 단계', 'step': [{'@type': 'HowToStep', 'name': t, 'text': d} for t, d in order]}],
          kind='start', active='/guide/', priority=0.8, scripts=S('tools'))

    # ------------------------------------------------------------------ /explore/
    dopt = ''.join(f'<option value="{k}">{k} {esc(v)}</option>' for k, v in DIV.items())
    sopt = ''.join(f'<option value="{esc(r["short"])}">{esc(r["sido"])}</option>' for r in regions)
    qas = [('입지 탐색기는 무엇을 보여 주나요?', f'전국 등록공장 명부 {total:,}건을 시군구와 제조업 분류로 나눠, 고른 업종의 공장이 많은 지역과 전국 평균보다 몰려 있는 지역(특화도)을 순위로 보여 줍니다.'),
           ('특화도가 높은 지역이 왜 좋은가요?', '같은 업종이 모인 곳은 협력업체, 숙련 인력, 원자재 공급처를 구하기 쉽고, 그 업종에 맞게 지어진 공장 매물도 많은 편입니다. 다만 임대료와 경쟁도 함께 살펴야 합니다.'),
           ('임대 매물이 있는지도 알 수 있나요?', '실제 매물 여부는 알 수 없습니다. 임대 비율이 높은 지역은 임대 공장이 많다는 뜻이라 매물을 찾기 쉬운 편이며, 정확한 후보는 공장 찾기 의뢰로 받아 보실 수 있습니다.')]
    body = page_head('입지 탐색기', '업종과 지역을 고르면 그 업종 공장이 많이 모인 시군구를 순위로 보여 줍니다. 어디서부터 찾아야 할지 모를 때 써 보세요.', [('홈', '/'), ('공장 데이터', '/data/'), ('입지 탐색기', None)]) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap">
<div class="box"><div class="row3" style="grid-template-columns:2fr 1.2fr 1.2fr 1fr">
<div class="field"><label for="ex-d">업종 (제조업 분류)</label><select class="sel" id="ex-d"><option value="">전체 업종</option>{dopt}</select></div>
<div class="field"><label for="ex-s">지역</label><select class="sel" id="ex-s"><option value="">전국</option>{sopt}</select></div>
<div class="field"><label for="ex-o">정렬</label><select class="sel" id="ex-o"><option value="n">공장 수 많은 순</option><option value="lq">특화도 높은 순</option><option value="rent">임대 비율 높은 순</option><option value="small">면적 작은 순(소형 위주)</option><option value="nw">최근 신규 등록 많은 순</option></select></div>
<div class="field"><label for="ex-m">최소 공장 수</label><select class="sel" id="ex-m"><option value="1">제한 없음</option><option value="10" selected>10곳 이상</option><option value="30">30곳 이상</option><option value="100">100곳 이상</option></select></div>
</div></div>
<div id="ex-out" class="mt3" aria-live="polite"><p class="muted">불러오는 중…</p></div>
<div class="grid g2 mt4"><div><h2>자주 묻는 질문</h2>{faq_html(qas)}</div><div class="box"><h3>세부 업종까지 보려면</h3><p class="small muted">탐색기는 24개 제조업 분류 기준입니다. 금형, 배전반처럼 더 자세한 업종은 업종별 페이지에서 지역 분포를 볼 수 있습니다.</p><a class="btn btn-l btn-sm" href="/industry/">세부 업종 484개 보기</a> <a class="btn btn-l btn-sm" href="/compare/">지역 비교</a></div></div>
</div></section>{divs_json}
<style>@media(max-width:900px){{.row3[style]{{grid-template-columns:1fr 1fr!important}}}}</style>'''
    write('/explore/', f'입지 탐색기 | 업종별 공장 밀집 지역 순위·특화도 - {BRAND}', '식료품, 금속가공, 플라스틱, 전자부품 등 업종을 고르면 그 업종 공장이 많은 시군구 순위와 특화도, 임대 비율, 제조시설 면적을 보여 주는 공장 입지 탐색 도구.',
          body, crumbs=[('홈', '/'), ('공장 데이터', '/data/'), ('입지 탐색기', None)], jsonld=[faq_ld(qas), {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': '공장 입지 탐색기', 'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web', 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW'}, 'provider': {'@id': SITE + '/#org'}}],
          kind='explore', active='/find/', priority=0.8, scripts=S('tools'))

    # ------------------------------------------------------------------ /compare/
    body = page_head('지역 비교', '후보 지역을 4곳까지 담아 공장 수, 임대 비율, 평균 규모, 많은 업종을 나란히 비교합니다.', [('홈', '/'), ('공장 데이터', '/data/'), ('지역 비교', None)]) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap">
<div class="box"><div class="field"><label for="cmp-add">비교할 시군구 추가</label><input class="in" id="cmp-add" list="cmp-dl" placeholder="예) 경기 김포시, 인천 남동구 — 입력하면 목록이 나옵니다" autocomplete="off"><datalist id="cmp-dl"></datalist><div class="hint">258개 시군구 중에서 고를 수 있습니다. 비교 결과는 주소로 공유할 수 있습니다.</div></div></div>
<div id="cmp-out" class="mt3" aria-live="polite"><p class="muted">불러오는 중…</p></div>
<div class="note mt3">비교 항목은 한국산업단지공단 팩토리온 등록공장 현황을 정리한 통계입니다. 임대료 시세나 실제 매물 수는 포함하지 않습니다. 후보 지역이 정해지면 <a class="link" href="/find/">공장 찾기 의뢰</a>로 실제 후보를 받아 보세요.</div>
</div></section>{divs_json}'''
    write('/compare/', f'지역 비교 | 시군구별 공장 수·임대 비율·규모 비교 - {BRAND}', '공장 후보 지역을 4곳까지 골라 등록공장 수, 임대 비율, 계획입지 비율, 제조시설 면적, 소형 공장 비중, 많은 업종을 나란히 비교합니다.',
          body, crumbs=[('홈', '/'), ('공장 데이터', '/data/'), ('지역 비교', None)], kind='compare', active='/find/', priority=0.6, scripts=S('tools'))

    # ------------------------------------------------------------------ /saved/
    body = page_head('관심 목록·최근 본 페이지', '눈여겨본 지역과 공장을 담아 두고 이어서 보세요.', [('홈', '/'), ('관심 목록', None)]) + '<section class="sec" style="padding-top:28px"><div class="wrap" id="saved"><p class="muted">불러오는 중…</p></div></section>'
    write('/saved/', f'관심 목록 - {BRAND}', '관심 등록한 지역·업종·산업단지·공장과 최근 본 페이지', body, kind='saved', noindex=True, scripts=S('tools'))

    # ------------------------------------------------------------------ /verify/sample/
    V = {'ok': ('적합', 'ok'), 'cond': ('조건부', 'warn'), 'bad': ('부적합', 'bad'), 'na': ('미확인', '')}
    items = [
        ('법적 조건', [
            ('용도지역·지구', 'ok', '일반공업지역. 토지이용계획확인서상 추가 지구·구역 제한 없음.', '토지이용계획확인서'),
            ('건축물 용도', 'ok', '건축물대장 주용도 공장(제조시설 396㎡, 사무실 66㎡). 위반건축물 표시 없음.', '건축물대장'),
            ('공장등록 가능성', 'cond', '전 임차인의 공장등록이 남아 있음. 말소 후 신규 등록 가능하다는 관할 구청 답변(유선). 말소 협조를 특약에 넣을 것.', '공장등록 현황, 관할 구청 문의 기록'),
            ('산업단지 요건', 'ok', '산업단지 밖 개별입지로 입주계약 대상 아님.', '토지이용계획확인서'),
            ('환경 인허가', 'cond', '집진기 규모에 따라 대기배출시설 신고 대상이 될 수 있음. 설비 사양 확정 후 구청 환경과 확인 필요.', '설비 사양서(의뢰인 제공)'),
        ]),
        ('물리적 조건', [
            ('전력 용량과 증설', 'cond', '계약전력 75kW, 삼상. 필요 전력 약 110kW로 증설 필요. 한전 상담 결과 공급 가능, 공사 기간과 비용은 접수 후 확정.', '전기요금 고지서, 수전설비 사진, 한전 상담 기록'),
            ('층고·바닥하중', 'ok', '보 아래 유효 높이 6.4m 실측. 바닥 균열 없음. 하중은 도면 미확보로 설비 자리만 육안 확인.', '레이저 실측 사진 4장'),
            ('진입로·하역', 'ok', '전면 도로 8m, 5톤 차량 회차 가능. 셔터 개구부 폭 4.1m × 높이 4.3m 실측.', '실측 사진 3장'),
            ('용수·배수·가스', 'na', '바닥 배수로 없음. 물 사용 공정이 없다는 의뢰인 설명에 따라 추가 조사하지 않음. 도시가스 미인입.', '현장 사진'),
        ]),
        ('계약 조건', [
            ('권리관계', 'cond', '근저당 1건(채권최고액은 리포트 본문 기재). 보증금 규모 대비 위험은 낮으나 잔금일 등기 재확인 필요.', '등기사항증명서'),
            ('임대차 조건·특약', 'cond', '원상복구 범위가 계약서 초안에 없음. 전력 증설 비용 부담 주체 미정. 특약 문구 3건 제안.', '계약서 초안'),
            ('운영 위험', 'ok', '반경 100m 안 주택 없음. 침수 흔적 없음. 야간 작업 제한 없음(임대인 확인).', '주변 사진, 임대인 확인'),
        ]),
    ]
    n = 0
    blocks = ''
    cnt = {'ok': 0, 'cond': 0, 'bad': 0, 'na': 0}
    for g, rows in items:
        blocks += f'<h3 class="mt3">{esc(g)}</h3>'
        for name, v, memo, ev in rows:
            n += 1
            cnt[v] += 1
            lb, cls = V[v]
            blocks += f'<div class="verdict"><span class="n">{n}</span><div><h4>{esc(name)}</h4><p>{esc(memo)}</p><p class="xs" style="margin-top:4px">근거: {esc(ev)}</p></div><span class="badge {cls}">{lb}</span></div>'
    qas = [('리포트는 어떤 형태로 받나요?', 'PDF 문서로 드립니다. 항목별 판정과 근거 자료(서류 사본, 실측 사진), 계약 전에 할 일과 특약 문구 제안이 들어갑니다.'),
           ('미확인으로 나온 항목은 어떻게 하나요?', '확인하지 못한 이유와 확인 방법을 함께 적어 드립니다. 추가 확인이 필요하면 범위를 넓혀 진행할 수 있습니다.'),
           ('조건부가 많으면 계약하면 안 되나요?', '조건부는 계약 전에 정리하면 되는 항목입니다. 무엇을 누구에게 확인하고 어떤 특약을 넣을지 리포트에 순서대로 적어 드립니다.')]
    body = page_head('검증 리포트 예시', '계약 전 검증을 맡기면 이런 결과물을 받습니다. 아래는 이해를 돕기 위해 만든 가상의 사례입니다.', [('홈', '/'), ('계약 전 검증', '/verify/'), ('리포트 예시', None)]) + f'''
<section class="sec" style="padding-top:28px"><div class="wrap layout"><div>
<div class="sample-mark">예시입니다. 실제 공장이나 의뢰가 아니며, 주소·수치·판정은 모두 꾸며 낸 내용입니다.</div>
<div class="box mt2"><div class="dl-head"><div><span class="badge navy">V-02 현장 검증</span><h2 style="margin:8px 0 2px;font-size:24px">경기도 ○○시 소형 공장 임대 (예시)</h2><p class="small muted mb0">업종: 금속 가공 · 전용 약 140평 · 단층 · 임대차 계약 전</p></div></div>
<div class="stats mt2"><div class="stat"><b style="color:var(--ok)">{cnt["ok"]}</b><span>적합</span></div><div class="stat"><b style="color:var(--warn)">{cnt["cond"]}</b><span>조건부</span></div><div class="stat"><b style="color:var(--bad)">{cnt["bad"]}</b><span>부적합</span></div><div class="stat"><b style="color:var(--ink-3)">{cnt["na"]}</b><span>미확인</span></div></div>
<div class="answer mt3"><b>종합 의견</b><p>법적으로 들어갈 수 있는 자리이고 설비 반입에도 문제가 없습니다. 다만 전력 증설, 기존 공장등록 말소, 원상복구 범위 세 가지를 계약 전에 특약으로 정리해야 합니다. 세 가지가 정리되면 계약을 진행해도 좋다는 의견입니다.</p></div>
{blocks}
<h3 class="mt4">계약 전에 할 일</h3><ol class="prose" style="font-size:15.5px"><li>임대인에게 기존 공장등록 말소 협조를 요청하고 특약에 적는다.</li><li>한전에 증설을 접수해 비용과 기간을 확정하고, 비용 부담 주체와 퇴거 시 설비 처리를 특약에 적는다.</li><li>집진기 사양을 정해 구청 환경과에 신고 대상 여부를 서면으로 확인한다.</li><li>입주 전 상태를 사진으로 남기고 원상복구 범위를 특약에 적는다.</li><li>잔금일에 등기사항증명서를 다시 발급해 변동이 없는지 본다.</li></ol>
<h3>특약 문구 제안 (일부)</h3><ul class="prose" style="font-size:15.5px"><li>임대인은 임차인의 공장등록에 필요한 서류 제공과 기존 등록 말소에 협조한다.</li><li>전력 증설 공사비는 ○○이 부담하며, 계약 종료 시 증설 설비는 ○○한다.</li><li>관할 기관의 인허가가 임차인의 귀책 없이 불가능한 경우 임차인은 계약을 해제할 수 있고 임대인은 받은 돈을 돌려준다.</li></ul>
</div>
<h2 class="mt4">자주 묻는 질문</h2>{faq_html(qas)}
</div><aside class="aside"><div class="box cta-box"><h3>내 공장도 이렇게 확인받기</h3><p>주소와 업종만 알려 주시면 범위와 일정, 금액을 먼저 안내해 드립니다.</p><a class="btn btn-o btn-block" href="/verify/" data-ev="sample_verify">계약 전 검증 신청</a></div>
<div class="box"><h3>판정 기준</h3><p class="small"><span class="badge ok">적합</span> 확인한 범위에서 문제 없음</p><p class="small"><span class="badge warn">조건부</span> 계약 전 조치나 특약이 필요</p><p class="small"><span class="badge bad">부적합</span> 해당 업종·설비로는 사용 곤란</p><p class="small mb0"><span class="badge">미확인</span> 자료나 접근이 없어 확인 못 함</p></div>
<div class="box">{img('p21-s', '전력 설비와 서류를 대조하는 장면 (AI 연출)', sizes='320px')}<p class="small muted mt2 mb0">판정마다 서류와 실측 사진을 근거로 붙입니다.</p></div>
<div class="box"><a class="link" href="/tools/checklist/">직접 확인하고 싶다면: 계약 전 체크리스트 →</a></div></aside></div></section>'''
    write('/verify/sample/', f'공장 계약 전 검증 리포트 예시 | 12항목 판정과 근거 - {BRAND}', '공장 임대·매매 계약 전 검증 리포트가 어떤 모습인지 예시로 확인하세요. 용도지역, 공장등록, 전력, 층고, 권리관계 등 12항목 판정과 근거, 계약 전 할 일, 특약 문구 제안.',
          body, crumbs=[('홈', '/'), ('계약 전 검증', '/verify/'), ('리포트 예시', None)], jsonld=[faq_ld(qas)], kind='sample', active='/verify/', priority=0.7)
