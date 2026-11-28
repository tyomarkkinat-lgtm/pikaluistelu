import random, math, sys
random.seed(7)
W,H,HZ=1200,1800,1000
o=[]
a=o.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">')
a('''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#010409"/><stop offset=".7" stop-color="#071624"/><stop offset="1" stop-color="#10283a"/></linearGradient>
<linearGradient id="ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a3446"/><stop offset=".4" stop-color="#0f2232"/><stop offset="1" stop-color="#07131d"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fffbea" stop-opacity=".7"/><stop offset=".1" stop-color="#ffeed0" stop-opacity=".16"/><stop offset="1" stop-color="#ffe8c0" stop-opacity="0"/></radialGradient>
<radialGradient id="haze" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9cc8ff" stop-opacity=".14"/><stop offset="1" stop-color="#9cc8ff" stop-opacity="0"/></radialGradient>
<linearGradient id="refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".32"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>
<radialGradient id="city" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="#ff9a55" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a55" stop-opacity="0"/></radialGradient>
</defs>''')
a(f'<rect width="{W}" height="{HZ}" fill="url(#sky)"/>')
for _ in range(90):
    a(f'<circle cx="{random.uniform(0,W):.0f}" cy="{random.uniform(0,HZ*.55):.0f}" r="{random.uniform(.6,1.6):.1f}" fill="#dfe9ff" opacity="{random.uniform(.15,.6):.2f}"/>')
a(f'<ellipse cx="900" cy="{HZ}" rx="520" ry="220" fill="url(#city)"/>')
a(f'<ellipse cx="600" cy="{HZ-140}" rx="900" ry="420" fill="url(#haze)"/>')
# kerrostalot ja torni
for bx,bw,bh in [(820,90,90),(925,60,70),(1060,110,80)]:
    a(f'<rect x="{bx}" y="{HZ-bh-10}" width="{bw}" height="{bh}" fill="#08111a"/>')
    for r in range(5):
        for c in range(5):
            if random.random()<.5: a(f'<rect x="{bx+8+c*(bw-16)/5:.0f}" y="{HZ-bh+r*(bh-20)/5:.0f}" width="6" height="6" fill="#ffd696" opacity=".7"/>')
a(f'<rect x="745" y="{HZ-150}" width="8" height="140" fill="#08111a"/><rect x="735" y="{HZ-162}" width="28" height="14" fill="#08111a"/><circle cx="749" cy="{HZ-168}" r="3" fill="#ff3b2f"/>')
# puuraja
pts=[f'0,{HZ}']
x=-10
while x<W+20:
    h=random.uniform(30,95); w=random.uniform(9,17)
    pts+= [f'{x-w:.0f},{HZ-8}',f'{x:.0f},{HZ-8-h:.0f}',f'{x+w:.0f},{HZ-8}']
    x+=random.uniform(10,20)
pts.append(f'{W},{HZ}')
a(f'<polygon points="{" ".join(pts)}" fill="#040b0a"/>')
# lumivalli
a(f'<rect y="{HZ-10}" width="{W}" height="12" fill="#9fb4c3" opacity=".55"/>')
# jää
a(f'<rect y="{HZ}" width="{W}" height="{H-HZ}" fill="url(#ice)"/>')
# rataviivat perspektiivissä
vx,vy=600,HZ-60
for bx,col,op in [(-700,'#2d55b8',.55),(150,'#2d55b8',.7),(470,'#d8461f',.5),(500,'#2d55b8',.55),(1300,'#2d55b8',.45),(2100,'#2d55b8',.35)]:
    a(f'<path d="M{vx},{vy} L{bx},{H}" stroke="{col}" stroke-width="4" opacity="{op}" fill="none" clip-path="inset(0)"/>')
a(f'<rect y="{HZ-60}" width="{W}" height="60" fill="url(#sky)" opacity="0"/>')
# valaisinvaijerit: rivejä syvyyssuunnassa
rows=[]
for i in range(7):
    t=i/6
    y=HZ-110- (1-t)**1.6*820      # lähimmät ylhäällä
    sag=60*(1-t)+8
    span=W*(1.9-1.2*t)
    x0=W/2-span/2; x1=W/2+span/2
    rows.append((y,sag,x0,x1,1-t))
for y,sag,x0,x1,s in reversed(rows):
    cx=(x0+x1)/2
    a(f'<path d="M{x0:.0f},{y-sag*.4:.0f} Q{cx:.0f},{y+sag:.0f} {x1:.0f},{y-sag*.4:.0f}" stroke="#1a222b" stroke-width="{1+2*s:.1f}" fill="none"/>')
    n=10
    for k in range(1,n):
        u=k/n; lx=x0+(x1-x0)*u
        ly=(1-u)**2*(y-sag*.4)+2*u*(1-u)*(y+sag)+u*u*(y-sag*.4)+6+16*s
        g=18+70*s
        if -g<lx<W+g:
            a(f'<circle cx="{lx:.0f}" cy="{ly:.0f}" r="{g:.0f}" fill="url(#glow)"/>')
            a(f'<ellipse cx="{lx:.0f}" cy="{ly:.0f}" rx="{2+7*s:.1f}" ry="{1+2.5*s:.1f}" fill="#fffef6"/>')
            if s<.75:
                ry=HZ+ (HZ-ly)*0.55
                a(f'<rect x="{lx-(3+14*s):.0f}" y="{HZ+4}" width="{4+14*s:.0f}" height="{(HZ-ly)*.9:.0f}" fill="url(#refl)" opacity=".35" rx="8"/>')
a('</svg>')
open(sys.argv[1],'w').write('\n'.join(o))
