// Embed with <steamboat-market></steamboat-market> and load this file once.
if (!customElements.get('steamboat-market')) customElements.define('steamboat-market', class extends HTMLElement {
  connectedCallback() {
    const root=this.shadowRoot || this.attachShadow({mode:'open'});
    root.innerHTML=`
<style>
:host{display:block;container-type:inline-size}
*{box-sizing:border-box}
article{--pine:#064847;--sage:#8fb792;display:grid;grid-template-columns:40% 60%;background:#f4f2d2;color:var(--pine);font:16px/1.45 Arial,sans-serif;text-align:left}
header{position:relative;isolation:isolate;overflow:hidden;background:var(--pine);color:#f4f2d2;padding:5cqw 4cqw 20cqw}
svg.scenery{position:absolute;bottom:0;left:0;width:100%;z-index:-1}
.loc{display:flex;align-items:center;gap:10px;font:bold clamp(10px,1.12cqw,15px)/1.4 Arial;letter-spacing:.16em;text-transform:uppercase}
.loc svg{width:2.7em;color:var(--sage)}
h2,h3,p{margin:0}
h2{font:normal clamp(24px,2.95cqw,56px)/1.09 Georgia,serif;letter-spacing:-.025em;text-wrap:balance}
strong{display:block;font:normal 12cqw/1 'Abril Fatface',Georgia,serif;color:var(--sage);letter-spacing:-.02em;margin:3cqw 0 1cqw}
header p{margin-top:1.7em;font-size:clamp(13px,1.35cqw,22px);color:#8fb792}
main{padding:4.8cqw 5cqw;display:grid;align-content:center;gap:3cqw}
section+section{border-top:1px solid #8fb792;padding-top:3cqw}
h3{font:normal clamp(24px,2.85cqw,52px)/1.12 Georgia,serif;letter-spacing:-.03em}
section p{font-size:clamp(13px,1.3cqw,22px);color:#064847;margin-top:.45em}
.row{margin-top:1.16em;font-size:clamp(14px,1.55cqw,28px)}
b{float:right;font-variant-numeric:tabular-nums}
.track{height:.8em;background:color-mix(in srgb,#8fb792 32%,#f4f2d2);margin-top:.38em}
i{display:block;height:100%;background:#064847;transform-origin:left}
.benchmark i{background:#537258}
.supply i{background:repeating-linear-gradient(120deg,#537258 0 4px,#8fb792 4px 6px)}
@media(prefers-reduced-motion:no-preference){
.wait i{transform:scaleX(0)}
.play i{animation:grow 1.15s cubic-bezier(.22,.8,.24,1) var(--delay) both}
.play strong{animation:rise 1s ease-out both}
.play .sun{animation:rise 1.6s ease-out both}
}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@container(max-width:720px){
article{grid-template-columns:100%}
header{padding:26px 7cqw 37cqw}
strong{font-size:clamp(76px,19cqw,114px);margin:20px 0 6px}
h2{font-size:clamp(24px,6cqw,36px);max-width:16em}
header p{margin-top:14px}
svg.scenery{bottom:-12cqw}
main{padding:30px 7cqw;gap:26px}
section+section{padding-top:26px}
}
</style>
<article aria-label="Steamboat Springs hotel market">
<header>
<div class="loc"><svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 21 14 4l13 17H1ZM19 11l7-9 13 19H27M9 11l5 2 4-3"/></svg>Steamboat Springs, CO</div>
<h2><strong>2.4×</strong>the U.S. rate of hotel demand growth</h2>
<p>12 months ending October 2026</p>
<svg class="scenery" aria-hidden="true" viewBox="0 0 500 240">
<circle class="sun" cx="366" cy="83" r="47" fill="#8fb792"/>
<path fill="#8fb792" d="M0 103 65 78 102 89 194 23 223 51 236 48 292 90 316 78 350 99 433 55 500 87V240H0Z"/>
<path fill="#f4f2d2" d="M102 89 194 23 223 51 236 48 292 90 238 61 246 76 212 56 206 68 194 39 169 81 174 59 146 81 151 68ZM350 99 433 55 479 77 434 65 412 88 416 74Z"/>
<path fill="#537258" d="M0 53 64 92 83 90 166 130 275 86 348 110 500 51V240H0Z"/>
<path fill="#064847" fill-opacity=".45" d="M0 160 104 115 174 128 211 117 326 155 500 108V240H0Z"/>
<g class="forest"></g>
</svg>
</header>
<main>
<section><h3>Hotel demand and supply</h3><p>Year-over-year growth through October 2026</p>
${this.rows([['Steamboat demand',4.6,''],['U.S. demand',1.9,'benchmark'],['Steamboat supply',9.3,'supply']],10,0)}
</section>
<section><h3>Average daily rate (ADR)</h3><p>Cumulative growth in Steamboat Springs</p>
${this.rows([['Since 2001',147,''],['Since 2019',64,'']],150,3)}
</section>
</main>
</article>`;
    const forest=root.querySelector('.forest');
    for(let layer=0;layer<2;layer++){
      let d='M0 240';
      for(let x=0;x<=505;x+=5){
        const y=155+layer*54+28*Math.sin(x/102+layer*3);
        const h=(9+14*Math.sin(x*88)**2)*(1+layer*.5);
        d+=' L'+(x-5)+' '+y+' l5 -'+h+' 5 '+h;
      }
      forest.insertAdjacentHTML('beforeend','<path fill="'+(layer?'#064847':'#537258')+'" d="'+d+' V250H0Z"/>');
    }
    const card=root.querySelector('article');
    if('IntersectionObserver' in window){
      card.className='wait';
      this.observer=new IntersectionObserver(entries=>{
        if(entries.some(e=>e.isIntersecting)){card.className='play';this.observer.disconnect()}
      });
      this.observer.observe(this);
    }
  }
  disconnectedCallback(){this.observer?.disconnect()}
  rows(series,max,offset){
    return series.map(([name,value,type],index)=>`<div class="row ${type}">${name} <b>+${value}%</b><div class="track" aria-hidden="true"><i style="width:${100*value/max}%;--delay:${(index+offset)*140}ms"></i></div></div>`).join('');
  }
});
