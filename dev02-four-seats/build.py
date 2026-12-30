from __future__ import annotations

import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent
VENDOR = ROOT.parent / 'vendor'
ESBUILD = ROOT.parent / 'node_modules/.bin/esbuild'

import base64, json, re
PH = ROOT.parent / 'assets/polyhaven'
data = {name: 'data:image/jpeg;base64,' + base64.b64encode((PH / file).read_bytes()).decode('ascii') for name, file in {
    'floor_diff_512': 'painted_concrete_02_diff_512.jpg', 'floor_rough_512': 'painted_concrete_02_rough_512.jpg',
    'ground_diff_1k': 'aerial_asphalt_01_diff_1k.jpg',
    'floor_diff_2k': 'hi/floor_diff_2k.jpg', 'floor_rough_2k': 'hi/floor_rough_2k.jpg', 'floor_nor_2k': 'hi/floor_nor_gl_2k.jpg', 'ground_diff_4k': 'hi/ground_diff_4k.jpg'}.items()}
(ROOT / 'surface-data.generated.js').write_text('export default ' + json.dumps(data) + ';\nexport const assetBytes = ' + json.dumps({k: len(base64.b64decode(v.split(',', 1)[1])) for k, v in data.items()}) + ';\n')
VEND = VENDOR
# 背景音樂：music-tracks.mjs 列出的循環曲（來源與處理見 assets/music/README.md），以 base64 內嵌供離線單檔使用
MUSIC = ROOT.parent / 'assets/music'
files = re.findall(r"id: '([^']+)', file: '([^']+)'", (ROOT / 'music-tracks.mjs').read_text())
assert len(files) >= 2, files
(ROOT / 'music-data.generated.js').write_text('export default ' + json.dumps({i: base64.b64encode((MUSIC / f).read_bytes()).decode('ascii') for i, f in files}) + ';\n')
GARDEN = ROOT.parent / 'assets/3dgarden'
b64 = lambda p: base64.b64encode(p.read_bytes()).decode('ascii')
(ROOT / 'prop-data.generated.js').write_text('export default ' + json.dumps({
    'lamp': b64(GARDEN / 'portable-lamp.glb'), 'pipes': b64(GARDEN / 'pipes-on-tower.glb'),
    'wrapper': b64(VEND / 'addons/draco/draco_wasm_wrapper.js'), 'wasm': b64(VEND / 'addons/draco/draco_decoder.wasm')}) + ';\n')
import re
draco = (VEND / 'addons/loaders/DRACOLoader.js').read_text().replace("from '../../three.module.js'", "from 'three'")
draco = re.sub(r"new URL\(\s*'([^']+)'\s*,\s*import\.meta\.url\s*\)\.toString\(\)", lambda m: "'" + pathlib.PurePosixPath(m.group(1)).name + "'", draco)
(ROOT / 'DRACOLoader.local.js').write_text(draco)
bundle = ROOT / 'main.bundle.js'
subprocess.run(
    [str(ESBUILD), str(ROOT / 'main.js'), '--bundle', '--format=iife', '--minify',
     '--legal-comments=inline', f'--alias:three={VENDOR / "three.module.js"}', f'--outfile={bundle}'],
    check=True,
)
inline = bundle.read_text().replace('</script', '<\\/script')
template = (ROOT / 'template.html').read_text()
assert template.count('<script>/* BUNDLE */</script>') == 1
# Pages 載入同一份原始模組；依畫質與音樂階段分批抓圖檔，不改歷史 v5-9 離線檔。
web_imports = {
    'three': '../vendor/three.module.js',
    './surface-data.generated.js': './web-surfaces.mjs',
    './music-data.generated.js': './web-music.mjs',
    './prop-data.generated.js': './web-props.mjs',
    './DRACOLoader.local.js': '../vendor/addons/loaders/DRACOLoader.js',
}
scripts = '<script type="importmap">' + json.dumps({'imports': web_imports}, indent=2) + '</script>\n<script type="module" src="./main.js"></script>'
for version in ('v6-0', 'v6-1'):
    page = template if version == 'v6-0' else template.replace('v6-0', version).replace('data-match="8"', 'data-match="10"')
    for suffix, body in (('', scripts), ('-offline', '<script>' + inline + '</script>')):
        dest = ROOT / f'battle_craft-{version}{suffix}.html'
        dest.write_text(page.replace('<script>/* BUNDLE */</script>', body))
        print(f'{dest} ({dest.stat().st_size:,} bytes)')

# A separate entry point for layout and pricing review; the main v6-1 entry never enables the beacons.
lab = ROOT / 'battle_craft-special-lab.html'
lab.write_text(template.replace('BaattleCraft v6-0', 'BaattleCraft 特殊信標試驗')
               .replace('data-match="8"', 'data-match="10" data-special-lab="true"')
               .replace('<script>/* BUNDLE */</script>', scripts))
print(f'{lab} ({lab.stat().st_size:,} bytes)')

defense = ROOT / 'battle_craft-defense-lab.html'
defense.write_text(template.replace('BaattleCraft v6-0', 'BaattleCraft 守城試驗 8')
                   .replace('data-match="8"', 'data-match="17" data-special-lab="true" data-special-controls="direct"')
                   .replace('<div id="now-playing"', '<button id="tower-buy" hidden></button><div id="now-playing"')
                   .replace('<div id="msg"', '<div id="tower-marker" hidden>砲塔</div><div id="msg"')
                   .replace('</style>', '#tower-marker{position:fixed;z-index:2;pointer-events:none;transform:translate(-50%,-112%);font-size:12px;line-height:1.1;font-weight:750;color:#d9fbff;background:#102931;border:1px solid #92e7ef;border-radius:4px;padding:3px 5px;white-space:nowrap;}#tower-marker:after{content:"";position:absolute;top:100%;left:50%;width:1px;height:5px;background:#92e7ef;}#tower-marker[hidden]{display:none}</style>')
                   .replace('<script>/* BUNDLE */</script>', scripts))
print(f'{defense} ({defense.stat().st_size:,} bytes)')

# The official v6-2 entry uses the vetted direct map beacons. Keep both
# historical versions and the preview entry independently addressable.
release = ROOT / 'battle_craft-v6-2.html'
release.write_text(re.sub(r'BaattleCraft 守城試驗 8', 'BaattleCraft v6-2', defense.read_text()))
print(f'{release} ({release.stat().st_size:,} bytes)')

# Keep the tested sim-18 preview and the official link independently addressable.
field = ROOT / 'battle_craft-v6-3-lab.html'
field.write_text(release.read_text()
                 .replace('BaattleCraft v6-2', 'BaattleCraft v6-3 戰地試玩')
                 .replace('data-match="17" data-special-lab="true" data-special-controls="direct"',
                          'data-match="18" data-special-lab="true" data-special-controls="dock"'))
print(f'{field} ({field.stat().st_size:,} bytes)')

field_release = ROOT / 'battle_craft-v6-3.html'
field_release.write_text(field.read_text().replace('BaattleCraft v6-3 戰地試玩', 'BaattleCraft v6-3'))
print(f'{field_release} ({field_release.stat().st_size:,} bytes)')

# Keep v6-4 preview and official entries independently addressable.
expansion = ROOT / 'battle_craft-v6-4-lab.html'
expansion.write_text(field.read_text().replace('BaattleCraft v6-3 戰地試玩','BaattleCraft v6-4 新兵種試玩')
                     .replace('data-match="18"','data-match="20"')
                     .replace('四席 2v2 · 九兵種','四席 2v2 · 十二兵種')
                     .replace('</style>','@media(orientation:landscape){#v18-field-dock > #shop{grid-template-columns:repeat(6,minmax(0,1fr))}} #v18-field-dock > #shop button{touch-action:manipulation}</style>')
                     .replace('</nav>','<button data-profile="guardian">守護者</button><button data-profile="valkyrie">女武神</button><button data-profile="warbringer">掠奪者</button></nav>',1))
print(f'{expansion} ({expansion.stat().st_size:,} bytes)')

expansion_release = ROOT / 'battle_craft-v6-4.html'
expansion_release.write_text(expansion.read_text().replace('BaattleCraft v6-4 新兵種試玩','BaattleCraft v6-4'))
print(f'{expansion_release} ({expansion_release.stat().st_size:,} bytes)')

# v6-5 price/quantity update; existing URLs retain their match version.
speed_release = ROOT / 'battle_craft-v6-5.html'
speed_release.write_text(expansion_release.read_text()
                         .replace('BaattleCraft v6-4','BaattleCraft v6-5')
                         .replace('data-match="20"','data-match="22"'))
print(f'{speed_release} ({speed_release.stat().st_size:,} bytes)')

# v6-6 only changes the economy clock. Keep sim 22 at the v6-5 URL.
income_release = ROOT / 'battle_craft-v6-6.html'
income_release.write_text(speed_release.read_text()
                          .replace('BaattleCraft v6-5','BaattleCraft v6-6')
                          .replace('data-match="22"','data-match="23"'))
print(f'{income_release} ({income_release.stat().st_size:,} bytes)')

# v6-7 improves NPC tactics without changing the v6-6 replay simulation.
tactics_release = ROOT / 'battle_craft-v6-7.html'
tactics_release.write_text(income_release.read_text()
                           .replace('BaattleCraft v6-6','BaattleCraft v6-7')
                           .replace('data-match="23"','data-match="24"'))
print(f'{tactics_release} ({tactics_release.stat().st_size:,} bytes)')

# v6-8 adds the separate +75 clock; older entries are untouched.
bonus_release = ROOT / 'battle_craft-v6-8.html'
bonus_release.write_text(tactics_release.read_text()
                         .replace('BaattleCraft v6-7','BaattleCraft v6-8')
                         .replace('data-match="24"','data-match="25"'))
print(f'{bonus_release} ({bonus_release.stat().st_size:,} bytes)')

# v6-9 adopts the road ratio for movement, not the experimental weapon table.
occupancy_release = ROOT / 'battle_craft-v6-9.html'
occupancy_release.write_text(bonus_release.read_text()
                             .replace('BaattleCraft v6-8','BaattleCraft v6-9')
                             .replace('data-match="25"','data-match="28"'))
print(f'{occupancy_release} ({occupancy_release.stat().st_size:,} bytes)')

weapon_release = ROOT / 'battle_craft-v6-10.html'
weapon_release.write_text(occupancy_release.read_text()
                          .replace('BaattleCraft v6-9','BaattleCraft v6-10')
                          .replace('data-match="28"','data-match="29"'))
print(f'{weapon_release} ({weapon_release.stat().st_size:,} bytes)')

pylon_release = ROOT / 'battle_craft-v6-11.html'
pylon_release.write_text(weapon_release.read_text()
                         .replace('BaattleCraft v6-10','BaattleCraft v6-11')
                         .replace('data-match="29"','data-match="30"')
                         .replace('</style>', '.core.pylon-hud .hp{height:13px;display:grid;gap:1px;padding:1px}.core.pylon-hud .hp i{height:4px}.core.pylon-hud .hp .shield{background:#72e9ff}.core.pylon-hud small{display:block;color:#72e9ff;font-size:10px;line-height:1.15}</style>',1))
print(f'{pylon_release} ({pylon_release.stat().st_size:,} bytes)')

global_powers_release = ROOT / 'battle_craft-v6-12.html'
global_powers_release.write_text(pylon_release.read_text()
                                 .replace('BaattleCraft v6-11','BaattleCraft v6-12')
                                 .replace('data-match="30"','data-match="31"')
                                 .replace('戰鬥巡洋艦','末日巨獸戰巡艦')
                                 .replace('守護者','守護者飛螳')
                                 .replace('女武神','女武神飛彈艇'))
print(f'{global_powers_release} ({global_powers_release.stat().st_size:,} bytes)')

speed_stats_lab = ROOT / 'battle_craft-v6-13-lab.html'
speed_stats_lab.write_text(global_powers_release.read_text()
                          .replace('BaattleCraft v6-12','BaattleCraft v6-13 原圖數值試玩')
                          .replace('data-match="31"','data-match="32"'))
print(f'{speed_stats_lab} ({speed_stats_lab.stat().st_size:,} bytes)')

# v6-14 keeps the tested v33 preview independently addressable.
opening_defense_lab = ROOT / 'battle_craft-v6-14-lab.html'
opening_defense_lab.write_text(speed_stats_lab.read_text()
                               .replace('BaattleCraft v6-13 原圖數值試玩', 'BattleCraft v6-14 守城與補彈試玩')
                               .replace('data-match="32"', 'data-match="33"'))
opening_defense_release = ROOT / 'battle_craft-v6-14.html'
opening_defense_release.write_text(opening_defense_lab.read_text()
                                   .replace('BattleCraft v6-14 守城與補彈試玩', 'BattleCraft v6-14'))
print(f'{opening_defense_release} ({opening_defense_release.stat().st_size:,} bytes)')

# v6-15 official: battlefield HUD and overflow, retains the twelve-unit roster.
field_hud_release = ROOT / 'battle_craft-v6-15.html'
field_hud_release.write_text(opening_defense_release.read_text()
                            .replace('data-match="33"', 'data-match="36"')
                            .replace('v6-14', 'v6-15')
                            .replace('aria-pressed="true">血條</button>', 'aria-pressed="true">部隊血條</button>', 1))
print(f'{field_hud_release} ({field_hud_release.stat().st_size:,} bytes)')

# v6-16 enables the fifteen-unit roster and R12 art without altering older entries.
art_release = ROOT / 'battle_craft-v6-16.html'
art_release.write_text(field_hud_release.read_text()
                       .replace('v6-15', 'v6-16')
                       .replace('data-match="36"', 'data-match="37" data-art615="true" data-field-size="true"')
                       .replace('四席 2v2 · 十二兵種', '四席 2v2 · 十五兵種')
                       .replace('</style>', '@media(orientation:landscape){:root[data-match="37"] #v18-field-dock > #shop{grid-template-columns:repeat(5,minmax(0,1fr))}}\n</style>')
                       .replace('</nav>', '<button data-profile="zealot">狂戰士</button><button data-profile="firebat">火蝙蝠</button><button data-profile="ultralisk">雷獸</button></nav>', 1))
print(f'{art_release} ({art_release.stat().st_size:,} bytes)')

# v6-17 promotes the R18 presentation pass; simulation stays at v37.
art_polish_release = ROOT / 'battle_craft-v6-17.html'
art_polish_release.write_text(art_release.read_text()
                              .replace('v6-16', 'v6-17')
                              .replace('data-field-size="true"', 'data-field-size="true" data-visual-polish="r13"')
                              .replace('</style>', '/* Faction accents identify the button, never the combat seat; no row/column geometry changes. */\n#shop button[data-faction="terran"]{--faction-edge:#91b8d3}\n#shop button[data-faction="protoss"]{--faction-edge:#e0c088}\n#shop button[data-faction="zerg"]{--faction-edge:#d5a080}\n#shop button[data-faction]{border-inline-start:3px solid var(--faction-edge)}\n#shop button[data-faction] small i{color:#c5d1d7}\n' + '</style>', 1))
print(f'{art_polish_release} ({art_polish_release.stat().st_size:,} bytes)')

# Presentation-only: same v37 simulation, opt in only on this entry.
blender_release = ROOT / 'battle_craft-v6-19.html'
blender_release.write_text(art_polish_release.read_text()
                          .replace('v6-17', 'v6-19')
                          .replace('data-visual-polish="r13"', 'data-visual-polish="r13" data-pylon-art="true"'))
print(f'{blender_release} ({blender_release.stat().st_size:,} bytes)')

# v6-20 keeps sim 37 and adds a high-only portrait using the battlefield renderer.
dossier_release = ROOT / 'battle_craft-v6-20.html'
dossier_release.write_text(blender_release.read_text()
                          .replace('v6-19', 'v6-20')
                          .replace('data-pylon-art="true"', 'data-pylon-art="true" data-shared-dossier="true"')
                          .replace('</head>', '<link rel="stylesheet" href="./dossier-shared.css">\n</head>'))
print(f'{dossier_release} ({dossier_release.stat().st_size:,} bytes)')

# v6-21 opts into the R4 near-view art without changing the world models or sim 37.
finish_release = ROOT / 'battle_craft-v6-21.html'
finish_release.write_text(dossier_release.read_text()
                          .replace('v6-20', 'v6-21')
                          .replace('data-shared-dossier="true"', 'data-shared-dossier="true" data-dossier-finish="r4"'))
print(f'{finish_release} ({finish_release.stat().st_size:,} bytes)')

# v6-22 aligns locomotion only; earlier pages and replays keep their rate.
motion_release = ROOT / 'battle_craft-v6-22.html'
motion_release.write_text(finish_release.read_text()
                         .replace('v6-21', 'v6-22')
                         .replace('data-match="37"', 'data-match="44"')
                         .replace('BattleCraft v6-22｜四席 2v2', 'BattleCraft v6-22｜十字對衝')
                         .replace('四席 2v2 · 十五兵種', '十五兵種'))
print(f'{motion_release} ({motion_release.stat().st_size:,} bytes)')

# v6-25 opts into the v46 foreground clock and presentation settings only.
clock_release = ROOT / 'battle_craft-v6-25.html'
clock_release.write_text((ROOT / 'battle_craft-v6-24.html').read_text()
                         .replace('v6-24', 'v6-25')
                         .replace('data-absolute-speed="true"',
                                  'data-absolute-speed="true" data-clock-recovery="true" data-half-speed="true" data-shop-static="true"'))
print(f'{clock_release} ({clock_release.stat().st_size:,} bytes)')


# A pause-input candidate only; no change to the v6-25 entry or sim 46.
pause_lab = ROOT / 'battle_craft-v6-26-pause-lab.html'
pause_lab.write_text(clock_release.read_text()
                     .replace('v6-25', 'v6-26 暫停試玩')
                     .replace('data-clock-recovery="true"', 'data-clock-recovery="true" data-stable-pause="true"')
                     .replace('<button id="pause">', '<button id="pause" type="button" aria-keyshortcuts="Escape Space" title="暫停或繼續（Esc；戰場上也可用空白鍵）">'))
print(f'{pause_lab} ({pause_lab.stat().st_size:,} bytes)')


# v6-26 promotes the tested pause controls; simulation remains v46.
pause_release = ROOT / 'battle_craft-v6-26.html'
pause_release.write_text(pause_lab.read_text().replace('v6-26 暫停試玩','v6-26'))
print(f'{pause_release} ({pause_release.stat().st_size:,} bytes)')


# v6-27 adds a third income source only for economy/replay v48.
probe_release = ROOT / 'battle_craft-v6-27.html'
probe_release.write_text(pause_release.read_text().replace('v6-26','v6-27').replace('data-match="46"','data-match="48"'))
print(f'{probe_release} ({probe_release.stat().st_size:,} bytes)')


# v6-28 adds original SPEED's purchased building repair (sim/replay 49).
repair_release = ROOT / 'battle_craft-v6-28.html'
repair_release.write_text(probe_release.read_text().replace('v6-27','v6-28').replace('data-match="48"','data-match="49"'))
print(f'{repair_release} ({repair_release.stat().st_size:,} bytes)')


# v6-29 promotes the measured Probe curve; previous replays keep fixed +23.
probe_curve_release = ROOT / 'battle_craft-v6-29.html'
probe_curve_release.write_text(repair_release.read_text().replace('v6-28','v6-29').replace('data-match="49"','data-match="51"'))
print(f'{probe_curve_release} ({probe_curve_release.stat().st_size:,} bytes)')


# v6-30 adds corrected general attack timing; sim 51 remains on the v6-29 page.
attack_timing_release = ROOT / 'battle_craft-v6-30.html'
attack_timing_release.write_text(probe_curve_release.read_text().replace('v6-29','v6-30').replace('data-match="51"','data-match="52"'))
print(f'{attack_timing_release} ({attack_timing_release.stat().st_size:,} bytes)')


# v6-31 switches only the verified residual scale paths; v6-30 stays sim 52.
coherent_release = ROOT / 'battle_craft-v6-31.html'
coherent_release.write_text(attack_timing_release.read_text().replace('v6-30','v6-31').replace('data-match="52"','data-match="53"'))
print(f'{coherent_release} ({coherent_release.stat().st_size:,} bytes)')

# v6-32 keeps old battles on their original simulator and gives Scarabs ground routing.
scarab_release = ROOT / 'battle_craft-v6-32.html'
scarab_release.write_text(coherent_release.read_text().replace('v6-31','v6-32').replace('data-match="53"','data-match="54"'))
print(f'{scarab_release} ({scarab_release.stat().st_size:,} bytes)')

# v6-33 applies source-like Scarab intercepts to new matches (sim55).
scarab_prediction_release = ROOT / 'battle_craft-v6-33.html'
scarab_prediction_release.write_text(scarab_release.read_text().replace('v6-32','v6-33').replace('data-match="54"','data-match="55"'))
print(f'{scarab_prediction_release} ({scarab_prediction_release.stat().st_size:,} bytes)')

# v6-34 applies existing Scarab splash bands to live buildings (sim56).
scarab_building_release = ROOT / 'battle_craft-v6-34.html'
scarab_building_release.write_text(scarab_prediction_release.read_text().replace('v6-33','v6-34').replace('data-match="55"','data-match="56"'))
print(f'{scarab_building_release} ({scarab_building_release.stat().st_size:,} bytes)')


# v6-35 changes the mixer only, keeping simulation/replay format 56.
combat_audio_release = ROOT / 'battle_craft-v6-35.html'
combat_audio_release.write_text(scarab_building_release.read_text().replace('v6-34','v6-35').replace('data-match="56"','data-match="56" data-combat-audio="grouped"'))
print(f'{combat_audio_release} ({combat_audio_release.stat().st_size:,} bytes)')


# v6-36 prioritizes the active camera without inspecting HUD layers (sim56).
focus_audio_release = ROOT / 'battle_craft-v6-36.html'
focus_audio_release.write_text(combat_audio_release.read_text().replace('v6-35','v6-36').replace('data-combat-audio="grouped"','data-combat-audio="focus"'))
print(f'{focus_audio_release} ({focus_audio_release.stat().st_size:,} bytes)')


# v6-37: orbital backgrounds and floating presentation only; sim remains 56.
orbital_release = ROOT / 'battle_craft-v6-37.html'
orbital_release.write_text(focus_audio_release.read_text().replace('v6-36','v6-37').replace('data-match="56"','data-match="56" data-orbit-backdrop="true"'))
print(f'{orbital_release} ({orbital_release.stat().st_size:,} bytes)')


# v6-38 changes only airborne arrival placement; older replays retain their shapes.
air_arrival_release = ROOT / 'battle_craft-v6-38.html'
air_arrival_release.write_text(orbital_release.read_text().replace('v6-37','v6-38').replace('data-match="56"','data-match="58"'))
print(f'{air_arrival_release} ({air_arrival_release.stat().st_size:,} bytes)')

# v6-39 only changes rendering; keep v6-38 simulation and replay format.
compact_orbital_release = ROOT / 'battle_craft-v6-39.html'
compact_orbital_release.write_text(air_arrival_release.read_text().replace('v6-38','v6-39').replace('data-shop-static="true"', 'data-orbit-annex="compact"'))
print(f'{compact_orbital_release} ({compact_orbital_release.stat().st_size:,} bytes)')


# v6-40 adds Scourge-only pursuit; old URLs keep their original simulation.
scourge_pursuit_release = ROOT / 'battle_craft-v6-40.html'
scourge_pursuit_release.write_text(compact_orbital_release.read_text().replace('v6-39','v6-40').replace('data-match="58"','data-match="59"'))


# v6-41 links only the background and view UI to the camera; simulation remains 59.
camera_view_release = ROOT / 'battle_craft-v6-41.html'
camera_view_release.write_text(scourge_pursuit_release.read_text().replace('v6-40','v6-41').replace('data-orbit-backdrop="true"', 'data-orbit-backdrop="true" data-orbit-camera="true"').replace('id="view">隊伍視角', 'id="view" disabled>預備視角'))
print(f'{camera_view_release} ({camera_view_release.stat().st_size:,} bytes)')


# v6-42 opts into paired +35 payouts. Old games remain on their original sim.
paired_income_release = ROOT / 'battle_craft-v6-42.html'
paired_income_release.write_text(camera_view_release.read_text().replace('v6-41','v6-42').replace('data-match="59"','data-match="60"'))
print(f'{paired_income_release} ({paired_income_release.stat().st_size:,} bytes)')


# v6-43: 18 units with a 5-by-4 shop; keep the v6-42 page untouched.
expanded_shop_release = ROOT / 'battle_craft-v6-43.html'
expanded_shop_release.write_text(paired_income_release.read_text().replace('v6-42','v6-43').replace('data-match="60"','data-match="61"').replace(' data-orbit-annex="compact"','').replace('十五兵種','十八兵種').replace('</nav>','<button data-profile="corsair">海盜攻擊機</button><button data-profile="goliath">巨人</button><button data-profile="zergling">異形蟲</button></nav>',1))
print(f'{expanded_shop_release} ({expanded_shop_release.stat().st_size:,} bytes)')

# v6-44 opts into the measured SPEED center and target priorities.
speed_center_release = ROOT / 'battle_craft-v6-44.html'
speed_center_release.write_text(expanded_shop_release.read_text().replace('v6-43','v6-44').replace('data-match="61"','data-match="62"').replace('十八兵種','中央地形與選敵'))
print(f'{speed_center_release} ({speed_center_release.stat().st_size:,} bytes)')

# v6-45 isolates ground movement collision response in simulation 63.
local_collision_release = ROOT / 'battle_craft-v6-45.html'
local_collision_release.write_text(speed_center_release.read_text().replace('v6-44','v6-45').replace('data-match="62"','data-match="63"').replace('中央地形與選敵','地面部隊避讓'))
print(f'{local_collision_release} ({local_collision_release.stat().st_size:,} bytes)')

# v6-46 candidate: measured 2009 SPEED deployment and tower landmarks.
base_layout_trial = ROOT / 'battle_craft-v6-46.html'
base_layout_trial.write_text(local_collision_release.read_text().replace('v6-45','v6-46').replace('data-match="63"','data-match="64"').replace('地面部隊避讓','四席生兵區與塔位校準'))

# v6-47 publishes the approved base layout together with trio corrections.
trio_calibration_release = ROOT / 'battle_craft-v6-47.html'
trio_calibration_release.write_text(local_collision_release.read_text().replace('v6-45','v6-47').replace('data-match="63"','data-match="65"').replace('地面部隊避讓','三種兵比例校正'))
print(f'{trio_calibration_release} ({trio_calibration_release.stat().st_size:,} bytes)')

# v6-48 promotes both validated trials, pinning older pages to their own rules and art.
regeneration_release = ROOT / 'battle_craft-v6-48.html'
regeneration_release.write_text(trio_calibration_release.read_text().replace('v6-47','v6-48').replace('data-match="65"','data-match="66" data-goliath-art="classic"').replace('三種兵比例校正','巨人外觀與自然回血'))
print(f'{regeneration_release} ({regeneration_release.stat().st_size:,} bytes)')

# v6-50 keeps the v6-49 UI, scene and assets; only new matches use sim 67.
no_local_wait_release = ROOT / 'battle_craft-v6-50.html'
no_local_wait_release.write_text((ROOT / 'battle_craft-v6-49.html').read_text()
    .replace('v6-49','v6-50').replace('data-match="66"','data-match="67"')
    .replace('出兵區視線與紀錄下載','取消單兵等待'))
print(f'{no_local_wait_release} ({no_local_wait_release.stat().st_size:,} bytes)')

# v6-51 drifts the panoramic backgrounds, preserving sim 67.
orbital_drift_release = ROOT / 'battle_craft-v6-51.html'
orbital_drift_release.write_text(no_local_wait_release.read_text().replace('v6-50','v6-51')
    .replace('data-orbit-camera="true"', 'data-orbit-camera="true" data-orbit-drift="true"')
    .replace('取消單兵等待','軌道環景與慢速循環'))
print(f'{orbital_drift_release} ({orbital_drift_release.stat().st_size:,} bytes)')

# v6-52 slows only the three surface-facing panoramas; v6-51 remains available for comparison.
slow_orbit_release = ROOT / 'battle_craft-v6-52.html'
slow_orbit_release.write_text(orbital_drift_release.read_text().replace('v6-51','v6-52')
    .replace('data-orbit-drift="true"', 'data-orbit-drift="true" data-orbit-pace="slow-ground"')
    .replace('軌道環景與慢速循環','地表環景八分鐘一圈'))
print(f'{slow_orbit_release} ({slow_orbit_release.stat().st_size:,} bytes)')

# v6-53: HUD-only shop affordability, leaving older pages and sim 67 unchanged.
shop_affordance_release = ROOT / 'battle_craft-v6-53.html'
shop_affordance_release.write_text(slow_orbit_release.read_text().replace('v6-52','v6-53')
    .replace('data-orbit-pace="slow-ground"', 'data-orbit-pace="slow-ground" data-shop-affordance="true"')
    .replace('地表環景八分鐘一圈','透明購兵介面'))
print(f'{shop_affordance_release} ({shop_affordance_release.stat().st_size:,} bytes)')

# v6-54: compact spending buttons with a shared affordability palette.
compact_spending_release = ROOT / 'battle_craft-v6-54.html'
compact_spending_release.write_text(shop_affordance_release.read_text().replace('v6-53','v6-54')
    .replace('data-shop-affordance="true"', 'data-shop-affordance="true" data-compact-spending="true"')
    .replace('透明購兵介面','精簡消費按鈕'))
print(f'{compact_spending_release} ({compact_spending_release.stat().st_size:,} bytes)')

# v6-55: a new module URL so mobile browsers do not keep the v6-53 HUD.
fresh_spending_release = ROOT / 'battle_craft-v6-55.html'
fresh_spending_release.write_text(compact_spending_release.read_text().replace('v6-54','v6-55')
    .replace('src="./main.js"', 'src="./main.js?v=655"'))
print(f'{fresh_spending_release} ({fresh_spending_release.stat().st_size:,} bytes)')

# v6-56: 32 px spending buttons and centered three-column upper rows.
centered_spending_release = ROOT / 'battle_craft-v6-56.html'
centered_spending_release.write_text(fresh_spending_release.read_text().replace('v6-55','v6-56')
    .replace('data-compact-spending="true"', 'data-compact-spending="true" data-centered-spending="true"')
    .replace('src="./main.js?v=655"', 'src="./main.js?v=656"')
    .replace('精簡消費按鈕','32 像素消費按鈕'))
print(f'{centered_spending_release} ({centered_spending_release.stat().st_size:,} bytes)')

# v6-57: preparation screen and actual deployment feedback; sim 67 unchanged.
reinforcement_release = ROOT / 'battle_craft-v6-57.html'
reinforcement_release.write_text(centered_spending_release.read_text().replace('v6-56','v6-57')
    .replace('data-centered-spending="true"', 'data-centered-spending="true" data-tight-spending="true" data-prep-cleanup="true" data-reinforcement-fx="true"')
    .replace('src="./main.js?v=656"', 'src="./main.js?v=657"')
    .replace('32 像素消費按鈕','預備畫面與援軍提示')
    .replace('<div class="box"><div class="row"><div><small>時間', '<div class="box" id="match-readout" hidden><div class="row"><div><small>時間')
    .replace('<span id="gold">48</span>', '<span id="gold">—</span>')
    .replace('<button id="pause" ', '<button id="pause" disabled ')
    .replace('<button id="speed" ', '<button id="speed" disabled '))
print(f'{reinforcement_release} ({reinforcement_release.stat().st_size:,} bytes)')


# v6-58 carries over only the approved responsive heights, not preview assets or typography.
responsive_spending_release = ROOT / 'battle_craft-v6-58.html'
spending_height_css = '''/* v6-53 responsive minimum heights × 0.8; all v6-57 typography remains in place. */
:root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock > #shop button,
:root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock #v18-field-actions button {
 height:auto;max-height:none;
}
:root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock > #shop button {
 min-height:calc(33.6px * var(--field-ui));
}
:root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock #v18-field-actions button {
 min-height:calc(31.2px * var(--field-ui));
}
@media (orientation:portrait) and (max-height:680px) {
 :root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock #v18-field-actions button {min-height:calc(27.2px * var(--field-ui));}
}
@media (orientation:landscape) and (max-height:560px) {
 :root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock #v18-field-actions button {min-height:28px;}
}
@media (orientation:landscape) and (max-height:470px) {
 :root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock > #shop button {min-height:24px;}
}
@media (orientation:landscape) and (max-height:350px) {
 :root[data-spending-height="80"][data-tight-spending=true] #v18-field-dock #v18-field-actions button {min-height:24.8px;}
}
'''
responsive_spending_release.write_text(reinforcement_release.read_text().replace('v6-57', 'v6-58')
    .replace('data-tight-spending="true"', 'data-tight-spending="true" data-spending-height="80"')
    .replace('預備畫面與援軍提示', '響應式購兵按鈕')
    .replace('</style>', spending_height_css + '</style>', 1))
print(f'{responsive_spending_release} ({responsive_spending_release.stat().st_size:,} bytes)')


# v6-59: preserve the v6-58 box sizes and scale only the purchase text.
scaled_spending_release = ROOT / 'battle_craft-v6-59.html'
spending_text_css = '''/* Use the same compressed-portrait scale as the boxes. At scale 1 these are the v6-58 text metrics. */
:root[data-spending-text="scaled"][data-centered-spending=true] #v18-field-dock > #shop button,
:root[data-spending-text="scaled"][data-centered-spending=true] #v18-field-dock #v18-field-actions button {
 /* Fit the seven-character name without squeezing the price line or growing the box. */
 font-size:max(11px, min(calc(11px * var(--field-ui)), calc((min(540px * var(--field-ui), 100vw - 20px * var(--field-ui)) / 5 - 10px) / 7)));
 line-height:calc(17px * var(--field-ui) - 7px);
}
:root[data-spending-text="scaled"][data-centered-spending=true] #v18-field-dock > #shop small,
:root[data-spending-text="scaled"][data-centered-spending=true] #v18-field-dock #v18-field-actions button small {
 font-size:calc(9px * var(--field-ui));
 line-height:calc(17px * var(--field-ui) - 7px);
}
@media(max-width:360px),(orientation:landscape) and (max-width:560px) {
 :root[data-spending-text="scaled"][data-centered-spending=true] #v18-field-dock > #shop small {
  font-size:calc(8px * var(--field-ui));
 }
}
/* Keep a short portrait's top controls from consuming the 55° play area. */
@media(orientation:portrait) and (max-width:700px) and (max-height:680px) {
 :root[data-personal-near-active] #bar[data-compact-special] > #match-readout + .box {
  grid-column:1/-1;
  grid-template-columns:repeat(3,minmax(0,1fr));
 }
 :root[data-personal-near-active] #bar[data-compact-special] > #match-readout + .box > .row:not([hidden]) {
  display:contents;
 }
}
'''
scaled_spending_release.write_text(responsive_spending_release.read_text().replace('v6-58', 'v6-59')
    .replace('data-spending-height="80"', 'data-spending-height="80" data-spending-text="scaled" data-personal-near-pitch="55"', 1)
    .replace('src="./main.js?v=657"', 'src="./main.js?v=659"')
    .replace('響應式購兵按鈕', '個人視角與購兵文字')
    .replace('</style>', spending_text_css + '</style>', 1))
print(f'{scaled_spending_release} ({scaled_spending_release.stat().st_size:,} bytes)')

# v6-60: only the personal near view tracks the suborbital horizon framing.
orbital_pitch_release = ROOT / 'battle_craft-v6-60.html'
# Keep the importer outside #card, which is replaced at menu and match end.
record_panel = """<div class="card"><div id="card" style="display:contents"></div>
<section id="record-panel" aria-label="重播驗證" style="border-top:1px solid var(--line);padding-top:12px">
  <input id="record-file" type="file" accept=".json,application/json" hidden>
  <button id="record-import" type="button">匯入紀錄並驗證</button>
  <small>僅在本機重算，不會上傳或取代對局。</small>
  <output id="record-result" aria-live="polite" style="display:block;white-space:pre-line;font-size:13px"></output>
</section></div>"""
orbital_pitch_release.write_text(scaled_spending_release.read_text().replace('v6-59', 'v6-60')
    .replace('data-orbit-pace="slow-ground"', 'data-orbit-pace="slow-ground" data-orbit-pitch-framing="true"', 1)
    .replace('<div class="card" id="card"></div>', record_panel)
    .replace('</body>', '<script type="module" src="./record-ui.mjs"></script>\n</body>')
    .replace('src="./main.js?v=659"', 'src="./main.js?v=660"')
    .replace('個人視角與購兵文字', '個人近景背景取景'))
print(f'{orbital_pitch_release} ({orbital_pitch_release.stat().st_size:,} bytes)')

# v6-61: maintenance entry for the existing v67 engine and local record verifier.
maintenance_release = ROOT / 'battle_craft-v6-61.html'
maintenance_release.write_text(orbital_pitch_release.read_text()
    .replace('v6-60', 'v6-61')
    .replace('個人近景背景取景', '對局紀錄與維護版')
    .replace('src="./main.js?v=660"', 'src="./main.js?v=661"'))
print(f'{maintenance_release} ({maintenance_release.stat().st_size:,} bytes)')

# v6-62: combat indexing optimization, without changing match format 67.
combat_index_release = ROOT / 'battle_craft-v6-62.html'
combat_index_release.write_text(maintenance_release.read_text()
    .replace('v6-61', 'v6-62')
    .replace('對局紀錄與維護版', '戰鬥索引效能')
    .replace('src="./main.js?v=661"', 'src="./main.js?v=662"'))
print(f'{combat_index_release} ({combat_index_release.stat().st_size:,} bytes)')

# v6-63: numeric occupancy keys, without changing match format 67.
cell_key_release = ROOT / 'battle_craft-v6-63.html'
cell_key_release.write_text(combat_index_release.read_text()
    .replace('v6-62', 'v6-63')
    .replace('戰鬥索引效能', '空間索引效能')
    .replace('src="./main.js?v=662"', 'src="./main.js?v=663"'))
print(f'{cell_key_release} ({cell_key_release.stat().st_size:,} bytes)')

# v6-64: exact acquisition range early rejection, without changing format 67.
acquisition_release = ROOT / 'battle_craft-v6-64.html'
acquisition_release.write_text(cell_key_release.read_text()
    .replace('v6-63', 'v6-64')
    .replace('空間索引效能', '索敵距離初篩')
    .replace('src="./main.js?v=663"', 'src="./main.js?v=664"'))
print(f'{acquisition_release} ({acquisition_release.stat().st_size:,} bytes)')

# v6-65 is the separate parallel-target lab; v6-66 is the next official game.
warbringer_release = ROOT / 'battle_craft-v6-66.html'
warbringer_release.write_text(acquisition_release.read_text()
    .replace('v6-64', 'v6-66')
    .replace('索敵距離初篩', '掠奪者聖甲蟲')
    .replace('data-match="67"', 'data-match="68"', 1)
    .replace('"./web-props.mjs",','"./web-props.mjs",\n    "./sim.mjs": "./sim.mjs?v=666",\n    "./combat.mjs": "./combat.mjs?v=666",', 1)
    .replace('src="./main.js?v=664"', 'src="./main.js?v=666"'))
print(f'{warbringer_release} ({warbringer_release.stat().st_size:,} bytes)')

# v6-67: new source-frame contact timing; keep the format 68 entry intact.
contact_release = ROOT / 'battle_craft-v6-67.html'
contact_release.write_text(warbringer_release.read_text()
    .replace('v6-66', 'v6-67')
    .replace('掠奪者聖甲蟲', '聖甲蟲近身接觸')
    .replace('data-match="68"', 'data-match="69"', 1)
    .replace('?v=666', '?v=667')
    .replace('"./combat.mjs": "./combat.mjs?v=667",',
             '"./combat.mjs": "./combat.mjs?v=667",\n    "./scarab-contact.mjs": "./scarab-contact.mjs?v=667",', 1))
print(f'{contact_release} ({contact_release.stat().st_size:,} bytes)')

# v6-68: opt in to distance-driven Warbringer art; game rules and replay stay 69.
crawler_release = ROOT / 'battle_craft-v6-68.html'
crawler_release.write_text(contact_release.read_text()
    .replace('v6-67', 'v6-68')
    .replace('聖甲蟲近身接觸', '掠奪者行軍姿態')
    .replace('data-art615="true"', 'data-art615="true" data-warbringer-gait="true"', 1)
    .replace('src="./main.js?v=667"', 'src="./main.js?v=668"')
    .replace('"./scarab-contact.mjs": "./scarab-contact.mjs?v=667",',
             '"./scarab-contact.mjs": "./scarab-contact.mjs?v=667",\n    "./ground-motion-art.js": "./ground-motion-art.js?v=668",', 1))
print(f'{crawler_release} ({crawler_release.stat().st_size:,} bytes)')


# v6-69: pin every local module URL for this entry; import maps do not affect
# Workers. Bundle the verification dependency graph into a separately named
# file so a browser with cached v6-68 modules never mixes rules for format 70.
# Historical entry HTML and their replay formats stay intact.
worker_release=ROOT / 'verify-record-v669.worker.mjs'
# Preserve the existing published format 70 verifier artifact in later builds.
if not worker_release.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                    '--format=esm','--minify',f'--outfile={worker_release}'],check=True)
page=crawler_release.read_text().replace('v6-68','v6-69').replace('掠奪者行軍姿態','失守席殘兵')
page=page.replace('data-match="69"', 'data-match="70" data-record-worker="./verify-record-v669.worker.mjs"',1)
page=page.replace('src="./main.js?v=668"','src="./main.js?v=669"')
page=page.replace('src="./record-ui.mjs"','src="./record-ui.mjs?v=669"')
# Existing import aliases resolve assets / vendor modules. Keep them; version
# only project-local sources. Discover transitively rather than hard-code a
# partial list that silently ages as imports change. Query-bearing imports
# resolve to the same fresh URL as their query-free equivalents.
import os
prefix=r'<script type="importmap">\s*(\{.*?\})\s*</script>'
m=re.search(prefix,page,re.S)
imports=json.loads(m.group(1))['imports']
todo=[ROOT/'main.js',ROOT/'record-ui.mjs']
seen=set()
def project_key(path):
    relative=os.path.relpath(path,ROOT).replace(os.sep,'/')
    return relative if relative.startswith('../') else './'+relative
while todo:
    path=todo.pop().resolve()
    if path in seen:continue
    seen.add(path)
    k=project_key(path)
    if k in web_imports or not path.is_file():continue
    if path.suffix not in ('.js','.mjs') or not path.is_relative_to(ROOT.parent):continue
    if path.is_relative_to(VENDOR):continue
    imports[k]=k+'?v=669'
    for literal in re.findall(r"""(?:from\s*|import\s*\(?\s*)['"](\.{1,2}/[^'"\s]+)['"]""",path.read_text()):
        spec=literal.split('?',1)
        target=(path.parent/spec[0]).resolve()
        tk=project_key(target)
        if tk in web_imports:
            # Also load the web adapter itself with a fresh URL if it is a local module.
            value=web_imports[tk]
            if value.startswith('./'):
                imports[tk]=value+'?v=669';todo.append(ROOT/value)
            continue
        if not target.is_file() or target.suffix not in ('.js','.mjs') or target.is_relative_to(VENDOR):continue
        if len(spec)>1:imports[tk+'?'+spec[1]]=tk+'?v=669'
        todo.append(target)
imports.pop('./halo-cap.mjs',None) # introduced in F73; old import-map bytes stay pinned
imports.pop('./halo-air-finder.mjs',None) # introduced in F76; insert only in its entry
page=page[:m.start(1)]+json.dumps({'imports':imports},indent=2)+page[m.end(1):]
residual_release=ROOT/'battle_craft-v6-69.html'
residual_release.write_text(page)
print(f'{residual_release} ({residual_release.stat().st_size:,} bytes; {len(imports)} import mappings)')

# v6-70: separately gated source calibrations. Keep original match formats,
# complete purchase transactions and the prior versioned verifier artifact.
placement_worker_release=ROOT/'verify-record-v670.worker.mjs'
# Already-published F71 verifier is immutable on subsequent builds.
if not placement_worker_release.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                    '--format=esm','--minify',f'--outfile={placement_worker_release}'],check=True)
placement_release=ROOT/'battle_craft-v6-70.html'
placement_release.write_text(residual_release.read_text()
    .replace('v6-69','v6-70')
    .replace('失守席殘兵','原圖判定校準')
    .replace('data-match="70"','data-match="71"',1)
    .replace('verify-record-v669.worker.mjs','verify-record-v670.worker.mjs')
    .replace('?v=669','?v=670'))
print(f'{placement_release} ({placement_release.stat().st_size:,} bytes)')

# F72 changes one game's shockwave semantics. Previous two workers are pinned.
archon_worker=ROOT/'verify-record-v671.worker.mjs'
if not archon_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                    '--format=esm','--minify',f'--outfile={archon_worker}'],check=True)
archon_release=ROOT/'battle_craft-v6-71.html'
archon_release.write_text(placement_release.read_text()
    .replace('v6-70','v6-71')
    .replace('原圖判定校準','破壞能震波與建築')
    .replace('data-match="71"','data-match="72"',1)
    .replace('verify-record-v670.worker.mjs','verify-record-v671.worker.mjs')
    .replace('?v=670','?v=671'))
print(f'{archon_release} ({archon_release.stat().st_size:,} bytes)')

# F73: Halo-only allocation gate. Keep F72 verifier and historical entries.
halo_worker=ROOT/'verify-record-v672.worker.mjs'
if not halo_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                '--format=esm','--minify',f'--outfile={halo_worker}'],check=True)
halo_release=ROOT/'battle_craft-v6-72.html'
halo_release.write_text(archon_release.read_text()
    .replace('v6-71','v6-72')
    .replace('破壞能震波與建築','女武神彈體門檻')
    .replace('data-match="72"','data-match="73"',1)
    .replace('verify-record-v671.worker.mjs','verify-record-v672.worker.mjs')
    .replace('?v=671','?v=672')
    .replace('    "./air-reroute.mjs":','    "./halo-cap.mjs": "./halo-cap.mjs?v=672",\n    "./air-reroute.mjs":',1))
print(f'{halo_release} ({halo_release.stat().st_size:,} bytes)')

# F74: the original non-preserved purchased-tower triggers. Older verifiers stay pinned.
tower_once_worker=ROOT/'verify-record-v673.worker.mjs'
if not tower_once_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                    '--format=esm','--minify',f'--outfile={tower_once_worker}'],check=True)
tower_once_release=ROOT/'battle_craft-v6-73.html'
tower_once_release.write_text(halo_release.read_text()
    .replace('v6-72','v6-73')
    .replace('女武神彈體門檻','三種砲塔各限購一次')
    .replace('data-match="73"','data-match="74"',1)
    .replace('verify-record-v672.worker.mjs','verify-record-v673.worker.mjs')
    .replace('?v=672','?v=673'))
print(f'{tower_once_release} ({tower_once_release.stat().st_size:,} bytes)')

# F75: paid units cannot be lost to deployment congestion. Preserve F74 worker and pages.
lossless_worker=ROOT/'verify-record-v674.worker.mjs'
if not lossless_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                    '--format=esm','--minify',f'--outfile={lossless_worker}'],check=True)
lossless_release=ROOT/'battle_craft-v6-74.html'
lossless_release.write_text(tower_once_release.read_text()
    .replace('v6-73','v6-74')
    .replace('三種砲塔各限購一次','已付款部隊保留待發')
    .replace('data-match="74"','data-match="75"',1)
    .replace('verify-record-v673.worker.mjs','verify-record-v674.worker.mjs')
    .replace('?v=673','?v=674'))
print(f'{lossless_release} ({lossless_release.stat().st_size:,} bytes)')

# F76: source-supported Halo pending/area and Corsair rare-point fixes.
# Keep F75 and all historical workers byte-identical when already present.
air_followup_worker=ROOT/'verify-record-v675.worker.mjs'
if not air_followup_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                '--format=esm','--minify',f'--outfile={air_followup_worker}'],check=True)
air_followup_release=ROOT/'battle_craft-v6-75.html'
air_followup_release.write_text(lossless_release.read_text()
    .replace('v6-74','v6-75')
    .replace('已付款部隊保留待發','女武神與海盜攻擊機校準')
    .replace('data-match="75"','data-match="76"',1)
    .replace('verify-record-v674.worker.mjs','verify-record-v675.worker.mjs')
    .replace('?v=674','?v=675')
    .replace('    "./halo-cap.mjs":','    "./halo-air-finder.mjs": "./halo-air-finder.mjs?v=675",\n    "./halo-cap.mjs":',1))
print(f'{air_followup_release} ({air_followup_release.stat().st_size:,} bytes)')

# F77: source Scarab live target contact and splash finder, only in new games.
# The historical F76 page and verifier remain independent.
scarab_fidelity_worker=ROOT/'verify-record-v676.worker.mjs'
if not scarab_fidelity_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                '--format=esm','--minify',f'--outfile={scarab_fidelity_worker}'],check=True)
scarab_fidelity_release=ROOT/'battle_craft-v6-76.html'
scarab_fidelity_release.write_text(air_followup_release.read_text()
    .replace('v6-75','v6-76')
    .replace('女武神與海盜攻擊機校準','聖甲蟲接觸、濺射與沉沒殖體落點')
    .replace('data-match="76"','data-match="77"',1)
    .replace('verify-record-v675.worker.mjs','verify-record-v676.worker.mjs')
    .replace('?v=675','?v=676'))
print(f'{scarab_fidelity_release} ({scarab_fidelity_release.stat().st_size:,} bytes)')

# F78: ground units can walk out from under a paid tower.
tower_escape_worker=ROOT/'verify-record-v677.worker.mjs'
if not tower_escape_worker.exists():
    subprocess.run([str(ESBUILD),str(ROOT/'verify-record-worker.mjs'),'--bundle',
                '--format=esm','--minify',f'--outfile={tower_escape_worker}'],check=True)
tower_escape_release=ROOT/'battle_craft-v6-77.html'
tower_escape_release.write_text(scarab_fidelity_release.read_text()
    .replace('v6-76','v6-77')
    .replace('聖甲蟲接觸、濺射與沉沒殖體落點','加購砲塔下的部隊脫困')
    .replace('data-match="77"','data-match="78"',1)
    .replace('verify-record-v676.worker.mjs','verify-record-v677.worker.mjs')
    .replace('?v=676','?v=677'))
print(f'{tower_escape_release} ({tower_escape_release.stat().st_size:,} bytes)')
