"""Uji pencarian langsung di Atlas, terpisah dari tombol Diagnosa dan Pustaka."""
import json
import os
from pathlib import Path
from test_jb420_browser import WEB, preview, image_width, diagnose

SEARCH = "#jb420-atlas-search"
PICKER = "#jb420-module-select"
PHOTO = "#jb420-oem-photo-img"
HD = "#fs-jb420-photo-img"
PANEL = "#jb420-stage-host"
PILLS = "#jb420-module-pills"


def photo(p, item, selector=PHOTO):
    return image_width(p, selector, Path(item["oem_wiring_image"]).name)


def empty(p):
    assert p.is_disabled(PICKER) and p.input_value(PICKER) == ""
    assert p.locator(PANEL + " > *").count() == 0
    assert p.is_hidden("#modal-jb420-photo-fullscreen") and p.get_attribute(HD, "src") is None
    assert p.inner_text(PILLS).strip()


def search_all(p, active):
    results = []
    for item in active.values():
        code = item["code"]
        p.fill(SEARCH, code)
        assert p.input_value(PICKER) == item["atlas_module_id"], code
        assert code in p.inner_text(PICKER), code
        assert item["section_code"] in p.inner_text(PANEL), code
        assert item["wiring_cross_ref_note"] in p.inner_text("#jb420-dtc-reference"), code
        width = photo(p, item)
        buttons = p.locator(".jb420-pages button")
        if buttons.count():
            assert buttons.nth(item["atlas_photo_index"]).get_attribute("aria-pressed") == "true", code
        p.locator(PHOTO).evaluate("img => img.click()")
        assert photo(p, item, HD) == width
        assert code in p.inner_text("#fs-jb420-photo-title")
        p.locator(".jb420-close").evaluate("b=>b.click()")
        results.append(dict(kode=code, bab=item["section_code"], modul=p.input_value(PICKER),
                            indeks_foto=item["atlas_photo_index"], foto=p.get_attribute(PHOTO, "src"),
                            lebar_px=width, layar_penuh_cocok=True))
        if len(results) % 20 == 0:
            print("Pencarian Atlas", len(results), flush=True)
    assert len(results) == 94
    print("LULUS · 94/94 pencarian langsung dan foto layar penuh sesuai katalog")
    return results


def browse_atlas(p, scope, active):
    # Jelajahi setiap halaman, juga foto tambahan tanpa DTC spesifik.
    p.click('[data-cat="all"]')
    assert p.input_value(SEARCH) == ""
    modules = p.evaluate("""() => JB420_WIRING_ATLAS.filter(AgosScope.isAtlasModuleActive)
        .map(m=>({id:m.id, codes:m.dtcs, photos:m.photos.map(ph=>ph.img)}))""")
    assert len(modules) == p.locator(PICKER + " option").count() == 26
    assert sorted(m["id"] for m in modules) == sorted(scope["active_atlas_modules"])
    assert sorted(c for m in modules for c in m["codes"]) == sorted(active)
    unique, total = set(), 0
    for mod in modules:
        p.select_option(PICKER, mod["id"])
        assert p.input_value(PICKER) == mod["id"]
        for i, path in enumerate(mod["photos"]):
            if i:
                p.locator(".jb420-pages button").nth(i).evaluate("b=>b.click()")
            assert image_width(p, PHOTO, Path(path).name) > 0
            unique.add(path)
            total += 1
    assert len(unique) == 50
    cached = p.evaluate("""async () => {
        const cache=await caches.open('agos-pwa-v'+AgosUpdater.version);
        return (await cache.keys()).map(r=>new URL(r.url).pathname.slice(1)).filter(s=>s.endsWith('.webp'));
    }""")
    assert unique == set(cached)
    print(f"LULUS · 26 modul, {total} halaman, 50 berkas WebP unik terbuka luring")
    for q, module in [("koil","gv_ign_coil"), ("sekring","gv_base_fuse"), ("A-5","gv_ecm_full_a5")]:
        p.fill(SEARCH, q)
        assert p.input_value(PICKER) == module, (q, p.input_value(PICKER))
    p.click('[data-cat="modules"]')
    assert p.input_value(PICKER) == "gv_mod_icm"
    p.click('[data-cat="base"]')
    assert p.locator(PICKER + " option").count() == 4
    print("LULUS · kata kunci komponen dan perubahan kategori")


def transitions(p, active, archived):
    p.fill(SEARCH, "P0302")
    photo(p,active["P0302"])
    p.fill(SEARCH, "C1021")
    empty(p)
    assert "di luar cakupan" in p.inner_text(PILLS)
    p.fill(SEARCH, "P0302")
    p.click("#btn-jb420-mode-flow")
    assert p.is_visible("#jb420-unified-svg-wrap svg")
    p.fill(SEARCH, "C1021")
    empty(p)
    for code in archived + ["B1561","P9999","P0336","P0341","P1639","tidak-ada-modul-xyz","P030"]:
        p.fill(SEARCH, code)
        empty(p)
    print(f"LULUS · P0302 → C1021 di kedua mode, {len(archived)} arsip, kode asing dan hasil kosong")
    p.fill(SEARCH, "  p1623 ")
    photo(p,active["P1623"])
    p.fill(SEARCH, "P0030, P0037 C1021")
    empty(p)
    assert p.locator("[data-atlas-code]").count() == 2 and "C1021" in p.inner_text(PILLS)
    p.click('[data-atlas-code="P0037"]')
    photo(p,active["P0037"])
    p.click(".jb420-pages button:first-child")
    photo(p,active["P0030"])
    p.click("#jb420-other-page button")
    photo(p,active["P0037"])
    p.click("#btn-jb420-mode-flow")
    p.click("#btn-jb420-mode-photo")
    photo(p,active["P0037"])
    p.select_option(PICKER, "gv_af_ho2s")
    photo(p,active["P0037"])
    # Sengaja rusakkan indeks dalam profil pengujian. Foto pertama dilarang jadi cadangan.
    original = p.evaluate("""() => {
        const d=JB420Ref.entry('P0137'), old=d.atlas_photo_index;
        d.atlas_photo_index=0;
        return old;
    }""")
    try:
        p.fill(SEARCH,"P0137")
        empty(p)
        assert "tidak konsisten" in p.inner_text(PILLS)
    finally:
        p.evaluate("(v)=>{JB420Ref.entry('P0137').atlas_photo_index=v}",original)
    p.fill(SEARCH, "P1603")
    ref = p.inner_text("#jb420-dtc-reference")
    assert "1A-157" in ref and "1A-159" in ref
    print("LULUS · multi-DTC, pilihan halaman, indeks sengaja salah, P1603 dan P1623")


def shortcuts(p, active):
    p.fill(SEARCH,"P0302")
    p.fill("#bk-q","P0118")
    p.wait_for_selector("#bk-wiring")
    p.fill("#input-express-search","P0137")
    p.locator("#express-search-results [data-atlas-query]").click()
    photo(p,active["P0137"])
    assert p.input_value("#bk-q") == ""
    p.fill("#input-express-search","P0137 P2122")
    p.locator('#express-search-results button[onclick*="P2122"]').first.click()
    photo(p,active["P2122"])
    p.click("#tab-btn-diagnostic")
    diagnose(p, "P0302 P0131")
    p.click("[data-multidtc=P0131]")
    p.locator("#sim-btn-oem-photo").evaluate("b=>b.click()")
    photo(p,active["P0131"])
    p.fill(SEARCH,"P0302")
    p.click("#tab-btn-diagnostic")
    p.locator("#diag-oem-wiring-img-wrap").evaluate("b=>b.click()")
    p.click('#modal-jb420-photo-fullscreen button:has-text("Blueprint")')
    p.click('button[aria-label="Perbesar foto wiring"]')
    p.evaluate("setJb420FullscreenZoomAbs(1.6)")
    photo(p,active["P0131"], HD)
    assert p.inner_text("#fs-jb420-zoom-label") == "160%"
    p.click(".jb420-close")
    p.click("#tab-btn-manuals")
    photo(p,active["P0302"])
    print("LULUS · pencarian global, pintasan multi-DTC, pergantian tab, tema dan zoom")


def mobile(p, active):
    for width, light in ((360,False),(390,True),(360,True),(1024,False),(1366,False)):
        p.set_viewport_size(dict(width=width,height=800))
        p.evaluate("""light=>{for (const cls of ['agos-light','agos-senior-text'])
          document.documentElement.classList.toggle(cls,light)}""",light)
        p.fill(SEARCH,"P0037" if width!=390 else "P0137")
        code = p.input_value(SEARCH)
        photo(p, active[code])
        p.locator(PHOTO).evaluate("img=>img.click()")
        photo(p,active[code],HD)
        assert p.evaluate("""() => {
            const modal = document.getElementById('modal-jb420-photo-fullscreen');
            return document.documentElement.scrollWidth<=innerWidth &&
              [...modal.querySelectorAll('button')].every(btn=>{
                const r=btn.getBoundingClientRect();
                return r.left>=-1 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<innerHeight
                  && btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
              });
        }"""), (width,light)
        p.click(".jb420-close")
        assert not p.is_visible("#modal-jb420-photo-fullscreen")
    print("LULUS · kontrol foto dan Tutup terlihat utuh pada 360, 390, 1024 dan 1366 px")


def preset(p):
    p.click("#tab-btn-diagnostic")
    p.locator("#tab-content-diagnostic > details > summary").first.click()
    btn=p.locator('button[onclick*="GV04"]')
    btn.click()
    p.wait_for_function("!document.querySelector('#btn-search').disabled")
    for text in [btn.inner_text(),p.input_value('#input-symptom')]:
        assert all(s in text for s in ("C36","8 posisi","2×4","6 jalur")),text
        assert "4-pin" not in text.lower()
    assert p.input_value("#input-dtc") == "P0030"
    assert p.locator("#sim-connector-svg g[data-pin-index]").count()==8
    assert p.locator("#sim-connector-svg [data-unmapped]").count()==2
    assert p.locator("#table-wiring-pinouts tr").count()==6
    print("LULUS · preset P0030, gejala, SVG 8 posisi dan tabel 6 jalur")


def main():
    if not __debug__:
        raise RuntimeError("Jalankan tanpa opsi -O")
    scope=json.loads((WEB/"data/scope.json").read_text(encoding="utf-8"))
    entries=json.loads((WEB/"data/jb420_catalog.json").read_text(encoding="utf-8"))["dtc_catalog"]
    active={e["code"]:e for e in entries if e["section_code"].split("-")[0] in scope["active_chapters"]}
    archived=[e["code"] for e in entries if e["code"] not in active]
    assert (len(active),len(archived))==(94,113)
    with preview() as p:
        p.click("#tab-btn-manuals")
        results=search_all(p,active)
        browse_atlas(p,scope,active)
        transitions(p,active,archived)
        shortcuts(p,active)
        mobile(p,active)
        preset(p)
    if os.getenv("AGOS_ATLAS_JSON"):
        Path(os.environ["AGOS_ATLAS_JSON"]).write_text(
            json.dumps(results,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("LULUS · regresi Atlas JB420 luring")


if __name__=="__main__":
    main()
