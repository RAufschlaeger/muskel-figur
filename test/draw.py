# SPDX-FileCopyrightText: 2026 Robert Aufschläger
# SPDX-License-Identifier: MIT
from playwright.sync_api import sync_playwright
import json,sys
exec(open('test/ui.py').read().split('with sync')[0])
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport=dict(width=1800,height=1500)); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.add_init_script(PERSON+MOCK.rpartition('%s')[0]+json.dumps(dict(empty,asked=True))+MOCK.rpartition('%s')[2]); g.goto('file://'+ROOT+'/test/out/index.html')
    ids=g.evaluate('Object.keys(DRAW)'); print(len(ids),g.evaluate('Object.values(catalog()).flat().filter(e=>!DRAW[e.id]||!HOW[e.id]||HOW[e.id].length!==4).map(e=>e.id)'),er)
    for k in range(0,len(ids),10):
        g.evaluate('''ids=>{document.body.style.overflow='visible';document.body.innerHTML='<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px">'+ids.map(i=>[0,.5,1].map(u=>{const x=DRAW[i],n=x.frames.length;const f=x.loop?x.frames[[0,1,3][u*2]]:n>1?mix(x.frames[0],x.frames[1],u):x.frames[0];return `<div class="show"><span class="small">${i} ${u}</span><svg viewBox="${x.zoom||"0 -14 240 192"}">${x.view===topView||x.zoom?"":FLOOR}${x.view(f,x)}</svg></div>`}).join('')).join('')+'</div>'}''',ids[k:k+10]); g.screenshot(path=f'test/out/d{k//10}.png')
