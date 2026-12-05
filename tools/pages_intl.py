# -*- coding: utf-8 -*-
from fpsite import *  # noqa

T = {
'en': {
  'hl': 'en-US',
  'home_t': 'Factory Paper | Find and verify factory space in Korea',
  'home_d': 'Looking for a factory, workshop or industrial space in Korea? Factory Paper finds options that match your process and checks 12 points before you sign — zoning, factory registration, power, ceiling height, access and title.',
  'eyebrow': 'Industrial real estate in Korea · {n} registered factories mapped',
  'h1': 'Find the right factory in Korea,<br>and <em>check it before you sign</em>',
  'lead': 'Tell us what you make and where you need to be. We shortlist factory spaces that fit, compare them side by side, and verify zoning, permits, power and access before you commit.',
  'cta1': 'Send an inquiry', 'cta2': 'See how it works',
  'why': 'Why Factory Paper', 'why_h': 'Checking comes before listings',
  'why_items': [('Requirements first', 'We translate your process and equipment list into power (kW), clear height, floor load, truck access and drainage needs.'),
                ('Side-by-side shortlist', 'Two or three candidate spaces compared on the same criteria, including hidden fit-out costs.'),
                ('12-point verification', 'Each item rated Suitable, Conditional, Unsuitable or Unconfirmed, with documents and site measurements.'),
                ('Help in your language', 'We work in English, Chinese and Japanese, and coordinate with licensed Korean brokers and specialists.')],
  'svc_t': 'Services | Factory Paper', 'svc_d': 'Factory search, pre-contract verification, licensed brokerage through partners, and move-in support for companies setting up production in Korea.',
  'svc_h': 'Services', 'svc_lead': 'Use as much or as little as you need.',
  'svcs': [('Factory search', 'Share your requirements; we shortlist spaces for lease or purchase and arrange viewings.'),
           ('Pre-contract verification', 'Document review and on-site checks across 12 points: legal, physical and contractual.'),
           ('Brokerage via partners', 'Contracts are handled by a licensed Korean real estate brokerage (Orbis Real Estate Brokerage Corp.). Brokerage fees for non-residential property are capped at 0.9% and agreed in advance.'),
           ('Move-in support', 'Power upgrades with KEPCO, factory registration, permits and fit-out through our partner network.'),
           ('Market data', 'Region and industry statistics from the national factory registry (221,979 records).')],
  'proc_t': 'How it works | Factory Paper', 'proc_d': 'From your first inquiry to move-in: requirements, shortlist, site visit, verification report, contract and fit-out.',
  'proc_h': 'How it works',
  'steps': [('Inquiry', 'Tell us your industry, products, equipment, preferred regions, size and timeline.'), ('Requirements', 'We turn them into numbers: power, clear height, floor load, truck size, water and drainage.'),
            ('Shortlist', 'Two or three matching spaces compared side by side.'), ('Site visit', 'We can join viewings to measure doors, heights and power on site.'),
            ('Verification', 'A 12-point report with evidence before you sign.'), ('Contract & move-in', 'Licensed broker handles the contract; we help with permits and fit-out.')],
  'reg_t': 'Factories in Korea by region | Factory Paper', 'reg_d': 'Number of registered factories in each Korean province and city, share of industrial-complex sites and leased factories.',
  'reg_h': 'Registered factories by region', 'reg_lead': 'Source: Korea Industrial Complex Corporation (FactoryOn), registry as of 30 June 2026.',
  'cols': ['Region', 'Factories', 'Share', 'In industrial complexes', 'Leased'],
  'guide_t': 'Setting up a factory in Korea: a practical guide | Factory Paper', 'guide_d': 'What foreign companies should check when leasing or buying factory space in Korea: zoning, factory registration, industrial complexes, power, and contracts.',
  'guide_h': 'Setting up a factory in Korea',
  'guide': '''<p>Korea has about 222,000 registered factories. Roughly 39% sit in planned industrial sites such as national and general industrial complexes; the rest are on individual sites in industrial or planned-management zones. Around 37% of factories are leased.</p>
<h2>1. Zoning decides what you can do</h2><p>Every plot has a land-use zone. General and semi-industrial zones allow most factories; planned-management zones allow factories with restrictions on emissions and industry type; green and residential zones are very limited. Check the zone before you discuss price.</p>
<h2>2. Factory registration</h2><p>Factories with a building area of 500 m² or more must be registered under the Industrial Cluster Development and Factory Establishment Act. Smaller sites may register voluntarily, which is often needed for incentives and financing. Registration requires the building's permitted use to match.</p>
<h2>3. Industrial complexes</h2><p>To operate in an industrial complex you need a tenancy (move-in) contract with the complex management authority, and your industry code must be on the permitted list. This applies to tenants as well as buyers.</p>
<h2>4. Foreign investment zones and incentives</h2><p>Foreign-invested companies may qualify for dedicated foreign investment zones, tax incentives and cash grants depending on the industry and investment size. KOTRA's Invest Korea is the official contact point; we can coordinate site options alongside that process.</p>
<h2>5. Power and utilities</h2><p>Confirm contracted power (kW) and whether three-phase supply is available. Upgrades are arranged with KEPCO and can take time; agree in the lease who pays and what happens to the equipment at the end.</p>
<h2>6. Contracts</h2><p>Check the property register for mortgages and seizures, agree restoration obligations with photos at move-in, and add clauses for permits, power and registration cooperation. Brokerage for non-residential property is capped at 0.9% of the transaction value.</p>''',
  'faq_t': 'FAQ | Factory Paper', 'faq_d': 'Questions from foreign companies about finding and leasing factory space in Korea.',
  'faq': [('Can foreign companies lease a factory in Korea?', 'Yes. Foreign companies and their Korean subsidiaries can lease or buy factory space. Some industrial complexes and incentives have additional eligibility rules.'),
          ('Do you charge for the inquiry?', 'No. The inquiry and shortlist are free. Verification reports are priced per scope and quoted before work starts. Brokerage is handled by a licensed partner within the legal cap.'),
          ('How long does it take to find a space?', 'Simple requirements can be shortlisted within one to two weeks. Specialised needs such as high power, cleanrooms or wastewater can take longer.'),
          ('Which languages do you support?', 'English, Chinese and Japanese for inquiries and reports, with Korean documents summarised in your language.'),
          ('Is the factory data free?', 'Yes. Region and industry statistics are open on the Korean site without sign-up.')],
  'ct_t': 'Contact | Factory Paper', 'ct_d': 'Send an inquiry about factory space in Korea. We reply in English.', 'ct_h': 'Send an inquiry', 'ct_lead': 'We usually reply within two business days.',
  'f': {'name': 'Name', 'company': 'Company', 'country': 'Country', 'email': 'Email', 'phone': 'Phone / messenger (WhatsApp, WeChat, LINE)', 'need': 'What do you need?',
        'needs': ['Find a factory to lease', 'Find a factory to buy', 'Verify a space I found', 'Market data', 'Other'], 'region': 'Preferred region in Korea', 'area': 'Size needed (m²)',
        'timeline': 'Timeline', 'tl': ['Within 3 months', '3–6 months', '6–12 months', 'Exploring'], 'memo': 'Tell us about your products and equipment',
        'agree': 'I agree to the collection and use of my information to respond to this inquiry (kept for 3 years).', 'send': 'Send inquiry', 'ok': 'Thank you. Your inquiry has been received. Reference:'},
  'more': 'Learn more', 'data_note': 'Factory data', 'regions_btn': 'Browse regions',
},
'zh': {
  'hl': 'zh-CN',
  'home_t': '工厂白书 | 韩国工厂寻找与签约前核查',
  'home_d': '在韩国寻找工厂、厂房或生产空间？工厂白书根据您的工艺与设备推荐合适的厂房，并在签约前核查用途地域、工厂登记、电力、层高、车辆进出与产权等12项内容。',
  'eyebrow': '韩国工业地产 · 已整理 {n} 家登记工厂数据',
  'h1': '在韩国找到合适的工厂，<br><em>签约前先核查</em>',
  'lead': '告诉我们您生产什么、需要在哪里。我们筛选符合条件的厂房，按同一标准对比，并在签约前核查用途地域、许可、电力与进出条件。',
  'cta1': '在线咨询', 'cta2': '服务流程',
  'why': '为什么选择工厂白书', 'why_h': '先核查，再选房',
  'why_items': [('先明确条件', '把工艺和设备清单换算成电力(kW)、有效层高、楼面荷载、货车进出和排水需求。'),
                ('同一标准对比', '把2〜3个候选厂房放在同一张表里比较，包括容易忽略的改造费用。'),
                ('12项核查', '每项给出"适合 / 有条件 / 不适合 / 未确认"的判断，并附文件与现场实测。'),
                ('多语言服务', '提供中文、英文、日文服务，并与韩国持牌中介和专业人士协作。')],
  'svc_t': '服务 | 工厂白书', 'svc_d': '为在韩国设立生产基地的企业提供工厂寻找、签约前核查、合作中介与入驻支持。',
  'svc_h': '服务内容', 'svc_lead': '按需选择即可。',
  'svcs': [('工厂寻找', '提交需求后，我们筛选可租或可购的厂房并安排看房。'), ('签约前核查', '从法律、物理、合同三方面共12项，进行文件审查与现场检查。'),
           ('合作中介', '合同由韩国持牌房地产中介法人（Orbis不动产中介法人）办理。非住宅中介费上限为交易额的0.9%，事先协商确定。'),
           ('入驻支持', '协助与韩电(KEPCO)协调增容、工厂登记、许可办理与厂房改造。'), ('市场数据', '基于全国工厂登记名册（221,979条）的地区与行业统计。')],
  'proc_t': '服务流程 | 工厂白书', 'proc_d': '从咨询到入驻：需求整理、候选推荐、现场看房、核查报告、签约与入驻。',
  'proc_h': '服务流程',
  'steps': [('咨询', '告诉我们行业、产品、设备、意向地区、面积和时间。'), ('需求量化', '换算为电力、有效层高、楼面荷载、车辆、用水与排水条件。'), ('候选推荐', '推荐2〜3个符合条件的厂房并对比。'),
            ('现场看房', '可陪同看房，现场测量门宽、高度和电力。'), ('核查报告', '签约前提供附证据的12项核查报告。'), ('签约与入驻', '持牌中介办理合同，我们协助许可与改造。')],
  'reg_t': '韩国各地区工厂数据 | 工厂白书', 'reg_d': '韩国各道、市的登记工厂数量、产业园区内工厂比例与租赁比例。',
  'reg_h': '各地区登记工厂', 'reg_lead': '数据来源：韩国产业园区公团 FactoryOn，截至2026年6月30日。',
  'cols': ['地区', '工厂数', '占比', '产业园区内', '租赁'],
  'guide_t': '在韩国设立工厂：实用指南 | 工厂白书', 'guide_d': '外国企业在韩国租赁或购买厂房时需要确认的事项：用途地域、工厂登记、产业园区、电力与合同。',
  'guide_h': '在韩国设立工厂',
  'guide': '''<p>韩国约有22.2万家登记工厂，其中约39%位于国家、一般产业园区等计划选址，其余位于工业地域或计划管理地域的个别选址。约37%的工厂为租赁。</p>
<h2>1. 用途地域决定能做什么</h2><p>每块土地都有用途地域。一般工业地域、准工业地域大多可以设厂；计划管理地域对行业和排放设施有限制；绿地与住宅地域非常有限。谈价格之前先确认地域。</p>
<h2>2. 工厂登记</h2><p>根据《产业集聚活性化及工厂设立法》，工厂建筑面积500㎡以上必须登记，以下可自愿登记。政策资金和优惠常以工厂登记为前提，且建筑物用途必须相符。</p>
<h2>3. 产业园区</h2><p>在产业园区内经营需要与管理机构签订入驻合同，且行业代码须在允许名单内。购买和租赁都适用。</p>
<h2>4. 外商投资区域与优惠</h2><p>外商投资企业可根据行业和投资规模申请外商投资区域、税收优惠和现金补助。官方窗口为KOTRA Invest Korea，我们可配合提供选址方案。</p>
<h2>5. 电力与公用设施</h2><p>确认合同电力(kW)以及是否有三相电。增容需向韩电申请，可能耗时较长；请在租约中约定费用承担与退租时的处理方式。</p>
<h2>6. 合同</h2><p>查看登记簿上的抵押与查封，入驻时拍照约定恢复原状范围，并加入许可、电力与工厂登记配合条款。非住宅中介费上限为交易额的0.9%。</p>''',
  'faq_t': '常见问题 | 工厂白书', 'faq_d': '外国企业关于在韩国寻找和租赁工厂的常见问题。',
  'faq': [('外国企业可以在韩国租工厂吗？', '可以。外国企业及其韩国子公司可以租赁或购买厂房。部分产业园区和优惠政策另有资格要求。'),
          ('咨询收费吗？', '咨询和候选推荐免费。核查报告按范围定价，开工前报价。中介业务由持牌合作方在法定上限内办理。'),
          ('找到厂房需要多久？', '条件简单的情况下1〜2周可提供候选。高电力、洁净室、废水等特殊需求需要更长时间。'),
          ('支持哪些语言？', '中文、英文、日文。韩文文件会为您整理成相应语言的摘要。'),
          ('工厂数据是免费的吗？', '是的，韩文网站上的地区与行业统计无需注册即可查看。')],
  'ct_t': '在线咨询 | 工厂白书', 'ct_d': '关于韩国工厂空间的咨询，我们用中文回复。', 'ct_h': '在线咨询', 'ct_lead': '通常在两个工作日内回复。',
  'f': {'name': '姓名', 'company': '公司', 'country': '国家/地区', 'email': '邮箱', 'phone': '电话 / 微信', 'need': '需求类型',
        'needs': ['租赁工厂', '购买工厂', '核查已看中的厂房', '市场数据', '其他'], 'region': '韩国意向地区', 'area': '所需面积(㎡)',
        'timeline': '时间计划', 'tl': ['3个月内', '3〜6个月', '6〜12个月', '了解阶段'], 'memo': '请介绍产品与设备',
        'agree': '同意为回复本咨询收集和使用个人信息（保存3年）。', 'send': '提交咨询', 'ok': '感谢您的咨询，我们已收到。受理编号：'},
  'more': '了解更多', 'data_note': '工厂数据', 'regions_btn': '查看各地区',
},
'ja': {
  'hl': 'ja-JP',
  'home_t': '工場白書 | 韓国の工場探しと契約前チェック',
  'home_d': '韓国で工場・作業場・生産スペースをお探しですか。工場白書は工程と設備に合う物件を探し、契約前に用途地域・工場登録・電力・天井高・車両進入・権利関係など12項目を確認します。',
  'eyebrow': '韓国の産業用不動産 · 登録工場 {n} 件のデータを整理',
  'h1': '韓国で合う工場を見つけ、<br><em>契約前にしっかり確認</em>',
  'lead': '何を作り、どこで必要かを教えてください。条件に合う工場を絞り込み、同じ基準で比較し、契約前に用途地域・許認可・電力・進入条件を確認します。',
  'cta1': 'お問い合わせ', 'cta2': 'ご利用の流れ',
  'why': '工場白書が選ばれる理由', 'why_h': '物件リストより先に、確認を',
  'why_items': [('条件を数値に', '工程と設備リストから、必要な電力(kW)・有効天井高・床荷重・トラック進入・排水条件を整理します。'),
                ('同じ基準で比較', '候補2〜3件を同じ表で比較し、見えにくい改修費用も含めて検討します。'),
                ('12項目チェック', '各項目を「適合・条件付き・不適合・未確認」で判定し、書類と現地実測を添付します。'),
                ('日本語でサポート', '日本語・英語・中国語で対応し、韓国の宅建業者や専門家と連携します。')],
  'svc_t': 'サービス | 工場白書', 'svc_d': '韓国に生産拠点を設ける企業向けに、工場探し、契約前チェック、提携仲介、入居支援を提供します。',
  'svc_h': 'サービス', 'svc_lead': '必要なものだけお選びください。',
  'svcs': [('工場探し', 'ご要望をもとに賃貸・購入物件を絞り込み、内見を手配します。'), ('契約前チェック', '法的・物理的・契約面の12項目を書類と現地で確認します。'),
           ('提携仲介', '契約は韓国の公認仲介法人（オルビス不動産仲介法人）が担当します。住宅以外の仲介報酬は取引額の0.9%が上限で、事前に合意します。'),
           ('入居サポート', '韓国電力(KEPCO)との増設調整、工場登録、許認可、内装工事を提携先と進めます。'), ('市場データ', '全国登録工場名簿（221,979件）に基づく地域・業種別の統計。')],
  'proc_t': 'ご利用の流れ | 工場白書', 'proc_d': 'お問い合わせから入居まで：条件整理、候補提案、内見、チェックレポート、契約と入居。',
  'proc_h': 'ご利用の流れ',
  'steps': [('お問い合わせ', '業種、製品、設備、希望地域、面積、時期を教えてください。'), ('条件整理', '電力、有効天井高、床荷重、車両、給排水を数値にします。'), ('候補提案', '条件に合う2〜3件を比較表でご提案します。'),
            ('内見', '同行し、開口部の幅や高さ、電力を現地で測ります。'), ('チェックレポート', '契約前に根拠付きの12項目レポートをお渡しします。'), ('契約・入居', '公認仲介業者が契約を進め、許認可と内装をサポートします。')],
  'reg_t': '韓国の地域別工場データ | 工場白書', 'reg_d': '韓国の道・市ごとの登録工場数、産業団地立地の割合、賃貸工場の割合。',
  'reg_h': '地域別の登録工場', 'reg_lead': '出典：韓国産業団地公団 FactoryOn（2026年6月30日時点）。',
  'cols': ['地域', '工場数', '構成比', '産業団地内', '賃貸'],
  'guide_t': '韓国で工場を構えるための実務ガイド | 工場白書', 'guide_d': '外国企業が韓国で工場を賃借・購入する際に確認すべきこと：用途地域、工場登録、産業団地、電力、契約。',
  'guide_h': '韓国で工場を構える',
  'guide': '''<p>韓国には約22万2千の登録工場があります。約39%は国家・一般産業団地などの計画立地、残りは工業地域や計画管理地域の個別立地です。約37%の工場が賃貸です。</p>
<h2>1. 用途地域で決まること</h2><p>土地ごとに用途地域が定められています。一般工業地域・準工業地域はほとんどの工場が可能、計画管理地域は業種と排出施設に制限、緑地・住居地域はごく限られます。価格の話の前に地域を確認しましょう。</p>
<h2>2. 工場登録</h2><p>産業集積法により、工場建築面積500㎡以上は登録が必要で、未満でも任意で登録できます。政策資金や優遇措置は登録が前提になることが多く、建物の用途が合っている必要があります。</p>
<h2>3. 産業団地</h2><p>産業団地で操業するには管理機関との入居契約が必要で、業種コードが許可リストにあることが条件です。購入でも賃借でも同じです。</p>
<h2>4. 外国人投資地域と優遇</h2><p>外国人投資企業は業種と投資規模に応じて外国人投資地域、税制優遇、現金支援の対象になる場合があります。公式窓口はKOTRAのInvest Koreaで、当社は候補地の提案で連携できます。</p>
<h2>5. 電力とユーティリティ</h2><p>契約電力(kW)と三相電源の有無を確認します。増設は韓国電力への申請が必要で時間がかかることも。費用負担と退去時の扱いを契約で決めておきましょう。</p>
<h2>6. 契約</h2><p>登記簿で抵当権や差押えを確認し、入居時の写真で原状回復の範囲を合意し、許認可・電力・工場登録への協力条項を入れます。住宅以外の仲介報酬は取引額の0.9%が上限です。</p>''',
  'faq_t': 'よくある質問 | 工場白書', 'faq_d': '外国企業から寄せられる、韓国での工場探しと賃貸に関する質問。',
  'faq': [('外国企業でも韓国で工場を借りられますか？', 'はい。外国企業や韓国法人は工場を賃借・購入できます。一部の産業団地や優遇制度には別途要件があります。'),
          ('問い合わせは有料ですか？', 'お問い合わせと候補提案は無料です。チェックレポートは範囲ごとの定額で、着手前にお見積りします。仲介は提携先が法定上限内で行います。'),
          ('物件が見つかるまでどのくらいですか？', '条件がシンプルなら1〜2週間で候補をご提案できます。大電力、クリーンルーム、排水など特殊な条件は時間がかかります。'),
          ('対応言語は？', '日本語・英語・中国語です。韓国語の書類は要点を各言語でまとめます。'),
          ('工場データは無料ですか？', 'はい。韓国語サイトの地域・業種統計は登録なしでご覧いただけます。')],
  'ct_t': 'お問い合わせ | 工場白書', 'ct_d': '韓国の工場スペースに関するお問い合わせ。日本語で返信します。', 'ct_h': 'お問い合わせ', 'ct_lead': '通常2営業日以内にご返信します。',
  'f': {'name': 'お名前', 'company': '会社名', 'country': '国・地域', 'email': 'メールアドレス', 'phone': '電話 / LINE', 'need': 'ご用件',
        'needs': ['賃貸工場を探したい', '購入する工場を探したい', '見つけた物件をチェックしたい', '市場データ', 'その他'], 'region': '希望地域（韓国）', 'area': '必要面積(㎡)',
        'timeline': '時期', 'tl': ['3か月以内', '3〜6か月', '6〜12か月', '情報収集中'], 'memo': '製品と設備について教えてください',
        'agree': 'お問い合わせ対応のための個人情報の収集・利用に同意します（3年間保管）。', 'send': '送信する', 'ok': 'お問い合わせを受け付けました。受付番号：'},
  'more': '詳しく見る', 'data_note': '工場データ', 'regions_btn': '地域データを見る',
},
}

def build_intl(A):
    total = A['total']
    regions = sorted(A['regions'], key=lambda r: -r['agg']['n'])
    for lg, L in T.items():
        base = f'/{lg}/'
        def alt(p):
            d = {'en': f'/en/{p}', 'zh': f'/zh/{p}', 'ja': f'/ja/{p}'}
            if not p:
                d['ko'] = '/'
            return d
        org = org_ld()
        why = ''.join(f'<div class="card"><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in L['why_items'])
        steps = ''.join(f'<div class="step"><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in L['steps'][:4])
        rows = ''.join(f'<tr><td>{esc(r[lg])}</td><td class="r">{fmt(r["agg"]["n"])}</td><td class="r">{pct(r["agg"]["n"], total)}</td><td class="r">{pct(r["agg"]["plan"], r["agg"]["n"])}</td><td class="r">{pct(r["agg"]["rent"], r["agg"]["n"])}</td></tr>' for r in regions)
        table = f'<div class="tbl-wrap"><table class="tbl"><thead><tr>{"".join(f"<th>{esc(c)}</th>" for c in L["cols"])}</tr></thead><tbody>{rows}</tbody></table></div>'
        body = f'''<section class="hero"><div class="wrap hero-grid"><div><span class="eyebrow"><i></i>{esc(L["eyebrow"].format(n=f"{total:,}"))}</span><h1>{L["h1"]}</h1><p class="lead">{esc(L["lead"])}</p>
<div class="mt3" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-o btn-lg" href="{base}contact/" data-ev="intl_cta_{lg}">{esc(L["cta1"])}</a><a class="btn btn-l btn-lg" href="{base}process/">{esc(L["cta2"])}</a></div></div>
<div>{img('p05', 'Industrial complex road in Korea (AI illustration)', eager=True)}</div></div></section>
<section class="sec"><div class="wrap"><span class="kicker">{esc(L["why"])}</span><h2>{esc(L["why_h"])}</h2><div class="grid g4 mt3">{why}</div></div></section>
<section class="sec sec-alt"><div class="wrap"><h2>{esc(L["proc_h"])}</h2><div class="steps mt3">{steps}</div><p class="mt3"><a class="link" href="{base}process/">{esc(L["more"])} →</a></p></div></section>
<section class="sec"><div class="wrap"><h2>{esc(L["reg_h"])}</h2><p class="muted small">{esc(L["reg_lead"])}</p>{table}</div></section>
<section class="sec sec-alt"><div class="wrap narrow"><h2>FAQ</h2>{faq_html(L["faq"][:3])}</div></section>
<section class="sec"><div class="wrap"><div class="box cta-box" style="padding:32px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center"><h2 style="color:#fff;margin:0">{esc(L["ct_h"])}</h2><a class="btn btn-o btn-lg" href="{base}contact/">{esc(L["cta1"])}</a></div></div></section>'''
        site_ld = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': f'{BRAND_EN} ({BRAND})', 'url': SITE + base, 'inLanguage': L['hl'], 'publisher': {'@id': SITE + '/#org'}}
        write(base, L['home_t'], L['home_d'], body, lang=lg, jsonld=[org, site_ld, faq_ld(L['faq'][:3])], alt=alt(''), kind='intl-home', active=base, priority=0.8, freq='weekly')

        svcs = ''.join(f'<div class="card"><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in L['svcs'])
        body = f'<section class="ph"><div class="wrap"><h1>{esc(L["svc_h"])}</h1><p class="lead">{esc(L["svc_lead"])}</p></div></section><section class="sec" style="padding-top:28px"><div class="wrap"><div class="grid g3">{svcs}</div><div class="grid g6 mt4">' + ''.join(img(i + '-s', 'illustration', sizes='16vw') for i in ['i05', 'i06', 'i07', 'i08', 'p21', 'p19']) + f'</div><p class="mt4"><a class="btn btn-o" href="{base}contact/">{esc(L["cta1"])}</a></p></div></section>'
        write(f'{base}services/', L['svc_t'], L['svc_d'], body, lang=lg, alt=alt('services/'), active=f'{base}services/', kind='intl', priority=0.6,
              jsonld=[{'@context': 'https://schema.org', '@type': 'Service', 'name': L['svc_h'], 'provider': {'@id': SITE + '/#org'}, 'areaServed': 'KR', 'availableLanguage': ['en', 'zh', 'ja', 'ko']}])

        allsteps = ''.join(f'<div class="step"><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in L['steps'])
        body = f'<section class="ph"><div class="wrap"><h1>{esc(L["proc_h"])}</h1></div></section><section class="sec" style="padding-top:28px"><div class="wrap"><div class="steps" style="grid-template-columns:repeat(3,1fr)">{allsteps}</div><p class="mt4"><a class="btn btn-o" href="{base}contact/">{esc(L["cta1"])}</a></p></div></section>'
        write(f'{base}process/', L['proc_t'], L['proc_d'], body, lang=lg, alt=alt('process/'), active=f'{base}process/', kind='intl', priority=0.5,
              jsonld=[{'@context': 'https://schema.org', '@type': 'HowTo', 'name': L['proc_h'], 'step': [{'@type': 'HowToStep', 'name': a, 'text': b} for a, b in L['steps']]}])

        body = f'<section class="ph"><div class="wrap"><h1>{esc(L["reg_h"])}</h1><p class="lead">{esc(L["reg_lead"])}</p></div></section><section class="sec" style="padding-top:28px"><div class="wrap">{table}<p class="small muted mt2">Korean pages with city-level and industry data: <a class="link" href="/region/">/region/</a> · <a class="link" href="/industry/">/industry/</a> · <a class="link" href="/complex/">/complex/</a></p></div></section>'
        write(f'{base}regions/', L['reg_t'], L['reg_d'], body, lang=lg, alt=alt('regions/'), active=f'{base}regions/', kind='intl', priority=0.6,
              jsonld=[{'@context': 'https://schema.org', '@type': 'Dataset', 'name': L['reg_h'], 'url': SITE + f'{base}regions/', 'creator': {'@id': SITE + '/#org'}, 'temporalCoverage': '2026-06-30', 'spatialCoverage': 'South Korea', 'isBasedOn': 'https://www.femis.go.kr'}])

        body = f'<section class="ph"><div class="wrap narrow"><h1>{esc(L["guide_h"])}</h1><p class="lead">{esc(L["guide_d"])}</p></div></section><section class="sec" style="padding-top:28px"><div class="wrap narrow"><div class="prose">{L["guide"]}</div><div class="box cta-box mt3"><h3>{esc(L["ct_h"])}</h3><a class="btn btn-o" href="{base}contact/">{esc(L["cta1"])}</a></div></div></section>'
        write(f'{base}guide/', L['guide_t'], L['guide_d'], body, lang=lg, alt=alt('guide/'), active=f'{base}guide/', kind='intl', priority=0.7,
              jsonld=[{'@context': 'https://schema.org', '@type': 'Article', 'headline': L['guide_h'], 'description': L['guide_d'], 'inLanguage': L['hl'], 'datePublished': '2026-12-05', 'dateModified': TODAY, 'publisher': {'@id': SITE + '/#org'}, 'author': {'@type': 'Organization', 'name': BRAND_EN}}])

        body = f'<section class="ph"><div class="wrap narrow"><h1>FAQ</h1></div></section><section class="sec" style="padding-top:28px"><div class="wrap narrow">{faq_html(L["faq"])}</div></section>'
        write(f'{base}faq/', L['faq_t'], L['faq_d'], body, lang=lg, alt=alt('faq/'), active=f'{base}faq/', kind='intl', priority=0.5, jsonld=[faq_ld(L['faq'])])

        F = L['f']
        needs = ''.join(f'<label class="opt"><input type="checkbox" name="needs" value="{esc(n)}"><span>{esc(n)}</span></label>' for n in F['needs'])
        tl = ''.join(f'<option>{esc(t)}</option>' for t in F['tl'])
        regopt = ''.join(f'<option value="{esc(r["sido"])}">{esc(r[lg])}</option>' for r in regions)
        body = f'''<section class="ph"><div class="wrap"><h1>{esc(L["ct_h"])}</h1><p class="lead">{esc(L["ct_lead"])}</p></div></section>
<section class="sec" style="padding-top:28px"><div class="wrap narrow"><form class="box form" id="intl-form" data-api="/api/requests" data-kind="foreign" data-ok="{esc(F["ok"])}">
<input type="hidden" name="lang" value="{lg}">
<div class="row2"><div class="field"><label>{esc(F["name"])}<span class="req">*</span></label><input class="in" name="name" required maxlength="60"></div><div class="field"><label>{esc(F["company"])}</label><input class="in" name="company" maxlength="80"></div></div>
<div class="row2"><div class="field"><label>{esc(F["email"])}<span class="req">*</span></label><input class="in" type="email" name="email" required maxlength="80"></div><div class="field"><label>{esc(F["country"])}</label><input class="in" name="country" maxlength="40"></div></div>
<div class="field"><label>{esc(F["phone"])}</label><input class="in" name="phone" maxlength="40"></div>
<div class="field"><span class="lb">{esc(F["need"])}</span><div class="opts">{needs}</div></div>
<div class="row3"><div class="field"><label>{esc(F["region"])}</label><select class="sel" name="regions"><option value="">-</option>{regopt}</select></div><div class="field"><label>{esc(F["area"])}</label><input class="in" name="area_min" maxlength="10" inputmode="numeric"></div><div class="field"><label>{esc(F["timeline"])}</label><select class="sel" name="move_in">{tl}</select></div></div>
<div class="field"><label>{esc(F["memo"])}</label><textarea class="ta" name="memo" maxlength="3000"></textarea></div>
<label class="agree"><input type="checkbox" name="agree" value="1" required><span>{esc(F["agree"])}</span></label>
<button class="btn btn-o" type="submit">{esc(F["send"])}</button><div class="msg hide" data-msg></div></form>
<p class="small muted mt2">✉ <a class="link" href="mailto:{COMPANY["email"]}">{COMPANY["email"]}</a></p></div></section>'''
        write(f'{base}contact/', L['ct_t'], L['ct_d'], body, lang=lg, alt=alt('contact/'), active=f'{base}contact/', kind='intl-contact', priority=0.6,
              scripts=f'<script src="/assets/forms.js?v={VER}" defer></script>')
