// /factory/{시도}/{시군구}/{번호}/ — 공장 상세 페이지 (public/data/f 조각을 읽어 서버에서 그린다)
import { PAGE, SITE, VER, CHUNK, SGG, SIDO, KNAME, KPAGE } from '../../lib/tpl.js';

const KSET = new Set(KPAGE);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (n == null || n === '' ? '-' : Math.round(Number(n)).toLocaleString('ko-KR'));
const py = (m) => (m ? Math.round(m / 3.3058).toLocaleString('ko-KR') : '-');
const PERSON = /^[가-힣]{2,4}$/;

function render(meta) {
  let h = PAGE;
  for (const [k, v] of Object.entries(meta)) h = h.split(`%%${k}%%`).join(v);
  return h;
}

function notFound(path) {
  const body = `<section class="sec"><div class="wrap narrow center"><div style="font-size:52px">🏭</div><h1>공장 정보를 찾을 수 없습니다</h1><p class="muted">주소가 바뀌었거나 노출이 중단된 공장입니다.</p><p><a class="btn btn-p" href="/data/">공장 데이터</a> <a class="btn btn-l" href="/find/">공장 찾기 의뢰</a></p></div></section>`;
  return new Response(render({ TITLE: '공장 정보를 찾을 수 없습니다 - 공장백서', DESC: '요청한 공장 정보가 없습니다.', PATH: path, LD: '', ROBOTS: '<meta name="robots" content="noindex">', BODY: body }), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export async function onRequestGet(ctx) {
  const { request, env, params } = ctx;
  const p = params.path || [];
  const url = new URL(request.url);
  if (p.length < 3 || !/^[a-z0-9-]+$/.test(p[0]) || !/^[a-z0-9-]+$/.test(p[1]) || !/^\d{1,6}$/.test(p[2])) return notFound(url.pathname);
  if (!url.pathname.endsWith('/')) return Response.redirect(`${url.origin}${url.pathname}/`, 301);
  const cache = caches.default;
  const cacheKey = new Request(`${url.origin}${url.pathname}?v=${VER}`, { method: 'GET' }); // 빌드가 바뀌면 캐시도 새로
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const [sd, sg, idxS] = p;
  const meta = SGG[`${sd}/${sg}`];
  if (!meta) return notFound(url.pathname);
  const idx = Number(idxS);
  if (idx >= meta[2]) return notFound(url.pathname);
  const k = Math.floor(idx / CHUNK);
  const res = await env.ASSETS.fetch(new Request(`${url.origin}/data/f/${sd}/${sg}/${k}.json`));
  if (!res.ok) return notFound(url.pathname);
  const rows = await res.json();
  const r = rows[idx % CHUNK];
  if (!r) return notFound(url.pathname);
  const [name, indName, product, road, jibun, site, cx, own, mfg, land, bld, aux, code, codes, agency, est, occ, first, regType, regDay, emp, raw, size, zone, jimok, kic, parcels] = r;
  const [sido, sgg] = meta;
  const short = (SIDO[sd] || [sido, sido])[1];
  const person = PERSON.test(name);
  const indLabel = KNAME[code] || indName || '';
  const path = url.pathname;
  const codeLinks = (codes || '').split(/,\s*/).filter(Boolean).map((c) => (KSET.has(c) ? `<a class="link" href="/industry/${c}/">${esc(KNAME[c] || c)} (${c})</a>` : `${esc(KNAME[c] || '')} (${esc(c)})`)).join(', ');
  const rowsKV = [
    ['회사명', esc(name)], ['대표 업종', code ? (KSET.has(code) ? `<a class="link" href="/industry/${code}/">${esc(indLabel)}</a>` : esc(indLabel)) + ` <span class="muted small">KSIC ${esc(code)}</span>` : esc(indName)],
    ['등록 업종', codeLinks || esc(indName)], ['생산품', esc(product) || '-'], ['원자재', esc(raw) || '-'],
    ['공장 주소', esc(road || jibun)], ['지번 주소', esc(jibun) || '-'],
    ['입지', `${esc(site)}${cx ? ` · ${esc(cx)}` : ''}${kic ? ` · 지식산업센터 ${esc(kic)}` : ''}`], ['설립 구분', esc(est) || '-'], ['보유 형태', esc(own) || '-'], ['입주 형태', esc(occ) || '-'],
    ['제조시설 면적', mfg ? `${fmt(mfg)}㎡ (약 ${py(mfg)}평)` : '-'], ['부대시설 면적', aux ? `${fmt(aux)}㎡ (약 ${py(aux)}평)` : '-'], ['건축 면적', bld ? `${fmt(bld)}㎡ (약 ${py(bld)}평)` : '-'], ['용지 면적', land ? `${fmt(land)}㎡ (약 ${py(land)}평)` : '-'],
    ['용도지역', esc(zone) || '-'], ['지목', esc(jimok) || '-'], ['필지 수', parcels ? `${parcels}필지` : '-'],
    ['공장 규모', esc(size) || '-'], ['종업원 수(합계)', emp ? `${fmt(emp)}명` : '-'],
    ['최초 등록일', esc(first) || '-'], ['최근 등록 구분', `${esc(regType) || '-'}${regDay ? ` (${esc(regDay)})` : ''}`], ['관리 기관', esc(agency) || '-'],
  ];
  const kv = '<dl class="kv">' + rowsKV.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') + '</dl>';
  // 같은 조각 안에서 같은 업종 공장
  const sims = [];
  rows.forEach((x, i) => { if (sims.length < 8 && x !== r && x[12] && x[12] === code && !PERSON.test(x[0])) sims.push([k * CHUNK + i, x]); });
  const simH = sims.length ? `<h2 class="mt4">${esc(sgg)}의 같은 업종 공장</h2><div class="tiles">${sims.map(([i, x]) => `<a class="tile" href="/factory/${sd}/${sg}/${i}/"><b style="font-weight:600;font-size:14px">${esc(x[0])}</b><span>${x[8] ? fmt(x[8]) + '㎡' : ''}</span></a>`).join('')}</div>` : '';
  const sggUrl = `/region/${sd}/${sg}/`;
  const desc = `${sido} ${sgg} ${name} 공장 정보: ${indLabel ? indLabel + ', ' : ''}${product ? '생산품 ' + product.slice(0, 40) + ', ' : ''}제조시설 ${mfg ? fmt(mfg) + '㎡' : '-'}, ${site}${cx ? ' ' + cx : ''}. 한국산업단지공단 등록공장 현황(2026.6.30) 기준.`;
  const crumbs = [['홈', '/'], ['지역별', '/region/'], [sido, `/region/${sd}/`], [sgg, sggUrl], [name, null]];
  const crumbH = '<ol class="crumb">' + crumbs.map(([n, hh]) => (hh ? `<li><a href="${hh}">${esc(n)}</a></li>` : `<li aria-current="page">${esc(n)}</li>`)).join('') + '</ol>';
  const ld = [
    { '@context': 'https://schema.org', '@type': 'LocalBusiness', name, description: `${indLabel} 공장`, address: { '@type': 'PostalAddress', streetAddress: road || jibun, addressRegion: sido, addressLocality: sgg, addressCountry: 'KR' }, url: SITE + path },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, hh], i) => ({ '@type': 'ListItem', position: i + 1, name: n, ...(hh ? { item: SITE + hh } : {}) })) },
  ];
  const body = `<section class="ph"><div class="wrap">${crumbH}<span class="badge navy">${esc(site || '공장')}</span>${own ? ` <span class="badge">${esc(own)}</span>` : ''}${size ? ` <span class="badge">${esc(size)}</span>` : ''}<h1 class="mt1">${esc(name)}</h1><p class="lead">${esc(sido)} ${esc(sgg)} · ${esc(indLabel || indName)}${product ? ' · ' + esc(product.slice(0, 60)) : ''}</p></div></section>
<section class="sec" style="padding-top:28px"><div class="wrap layout"><div>
<div class="answer"><b>요약</b><p>${esc(sido)} ${esc(sgg)}에 등록된 ${esc(indLabel || indName)} 공장입니다. ${mfg ? `제조시설 면적은 ${fmt(mfg)}㎡(약 ${py(mfg)}평)이고` : '제조시설 면적은 기재돼 있지 않고'}, 입지는 ${esc(site)}${cx ? `(${esc(cx)})` : ''}, 보유 형태는 ${esc(own || '미기재')}입니다.</p></div>
${kv}
<p class="small muted mt2">출처: 한국산업단지공단 팩토리온 전국 등록공장 현황(기준일 2026-06-30). 전화번호 등 연락처는 싣지 않습니다. 현재 운영 여부와 다를 수 있습니다.</p>
${simH}
<div class="mt3"><a class="btn btn-l btn-sm" href="${sggUrl}">${esc(short)} ${esc(sgg)} 공장 현황 보기</a> <a class="btn btn-l btn-sm" href="/correction/?f=${encodeURIComponent(path)}">정보 정정·삭제 요청</a></div>
</div><aside class="aside">
<div class="box cta-box"><h3>이 근처에서 공장을 찾으세요?</h3><p>${esc(sgg)}와 가까운 지역에서 조건에 맞는 공장을 찾아 드립니다.</p><a class="btn btn-o btn-block" href="/find/" data-ev="factory_find">공장 찾기 의뢰</a></div>
<div class="box"><h3>이 공장을 계약하려고 하나요?</h3><p class="small muted">용도지역, 공장등록, 전력, 층고, 권리관계까지 12가지를 계약 전에 확인해 드립니다.</p><a class="btn btn-p btn-block" href="/verify/" data-ev="factory_verify">계약 전 검증 신청</a></div>
<div class="box"><h3>함께 보기</h3><ul class="small" style="padding-left:18px;margin:0">${code && KSET.has(code) ? `<li><a class="link" href="/industry/${code}/">${esc(indLabel)} 공장 현황</a></li>` : ''}<li><a class="link" href="${sggUrl}">${esc(sgg)} 공장 목록</a></li><li><a class="link" href="/guide/factory-lease-checklist/">공장 임대 계약 전 12가지</a></li></ul></div>
</aside></div></section>`;
  const html = render({
    TITLE: esc(`${name} | ${short} ${sgg} ${indLabel || '공장'} - 공장백서`), DESC: esc(desc), PATH: path,
    LD: ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join(''),
    ROBOTS: person ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">', BODY: body,
  });
  const out = new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400', ...(person ? { 'x-robots-tag': 'noindex' } : {}) } });
  ctx.waitUntil(cache.put(cacheKey, out.clone()));
  return out;
}
