/* Original synthetic storyboard illustrations; no remote or private media. */
window.sceneArt=(()=>{
  const cache=new Map();
  const palettes=[
    ['#7daaa9','#fce8ba','#faac76','#b5c3b0','#61959a','#355e66','#123941','#8bbebe'],
    ['#59898b','#f5ebba','#fff2af','#c8cfae','#809f8c','#245858','#183933','#6aad9b'],
    ['#e98960','#ffda92','#fff2b0','#e79069','#ab6858','#75494a','#382d39','#dc845c'],
    ['#316782','#f4d59a','#fff0ab','#97aaa6','#527d87','#30485a','#152b3d','#538b9a'],
    ['#5c6394','#ffbd80','#ffe7ae','#c47c77','#735975','#484168','#201f37','#756283'],
    ['#363e62','#f3a88b','#ffe4a9','#b57170','#705270','#33405c','#171d2b','#545474']
  ];
  function render(n) {
    const [top,sky,sun,haze,far,mid,ink,lake]=palettes[n];
    let seed=1357+n*577;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    const round=x=>Math.round(x*10)/10;
    const sx=[506,232,540,257,412,175][n],sy=[105,92,101,86,123,97][n];
    const rect=(x,y,w,h,c,o=1)=>'<rect x="'+round(x)+'" y="'+round(y)+'" width="'+round(w)+'" height="'+round(h)+'" fill="'+c+'" opacity="'+o+'"/>';
    const path=(d,c,o=1)=>'<path d="'+d+'" fill="'+c+'" opacity="'+o+'"/>';
    const gradient=(k,c,d)=>'<linearGradient id="'+k+'" x2="0" y2="1"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient>';
    let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340"><defs>'+
      gradient('air',top,sky)+gradient('lake',sky,lake)+
      '<radialGradient id="halo"><stop stop-color="'+sun+'" stop-opacity=".8"/><stop offset="1" stop-color="'+sky+'" stop-opacity="0"/></radialGradient></defs>';
    out+=rect(0,0,800,218,'url(#air)')+rect(0,215,800,130,'url(#lake)')+
      '<circle cx="'+sx+'" cy="'+sy+'" r="177" fill="url(#halo)"/><circle cx="'+sx+'" cy="'+sy+'" r="32" fill="'+sun+'"/>';
    for(let i=0;i<32;i++){
      const x=rnd()*850-120,y=30+rnd()*118;
      out+=path('M'+round(x)+' '+round(y)+'q55 -5 96 -2l60 2z',sky,.25);
    }
    const ridges=[haze,far,mid,ink];
    for(let i=0;i<4;i++){
      let points=[],noise=0;
      for(let x=-10;x<=812;x+=4){
        noise=noise*.79+(rnd()-.5)*12;
        const z=Math.abs(x-(n%2?325:480))/500;
        const y=133+30*i-(z*(65+i*25))+Math.sin(x*.018+2*i+n)*22+Math.sin(x*.052-i)*7+noise;
        points.push(round(x)+' '+round(Math.min(216,y)));
      }
      out+=path('M-10 217L'+points.join(' ')+'L812 217Z',ridges[i],i===3?.8:.7);
    }
    // Coves and reflected hills
    out+=path('M0 182Q104 178 201 205T341 215L30 232L118 237L0 262Z',ink,.86)+
      path('M800 154Q742 203 586 217L760 228L702 234L800 258Z',ink,.9);
    for(let i=0;i<106;i++){
      const y=217+rnd()*123,x=rnd()*820-20;
      out+=rect(x,y,rnd()*60+4,1+rnd()*1.5,i%3?mid:sky,.28);
      out+=rect(sx+(rnd()-.5)*(y-137)-12,y,rnd()*34,1+rnd(),sun,.55);
    }
    if(n===2) {
      for(let i=0;i<7;i++){
        const x=i*120-20;
        out+=path('M'+x+' 224v-62h122v62h-10v-6a51 43 0 0 0-102 0v6Z',ink);
        out+=rect(x,224,15,12,mid,.5);
      }
      for(let x=0;x<800;x+=15)out+=rect(x,151,3,13,ink);
      out+=rect(0,153,800,2,ink)+rect(0,161,800,4,ink);
    }
    if(n===3) {
      for(const x of [134,576]){
        out+=rect(x-4,63,10,156,ink)+rect(x-12,213,26,7,ink)+rect(x-4,63,4,102,sky,.52);
        for(let i=-11;i<=11;i++)out+=('<path d="M'+x+' 69 L'+(x+i*19)+' 172" stroke="'+ink+'" stroke-width="1.7" opacity=".9"/>');
      }
      out+=rect(0,169,800,7,ink)+rect(0,167,800,1,ink);
      for(let x=6;x<800;x+=22)out+=rect(x,167,4,2,sun);
    }
    if(n>3) {
      for(let x=0;x<284;x+=36){
        const y=155+Math.round(rnd()*50);
        out+=rect(x,y,44,65,ink)+path('M'+(x-9)+' '+y+'q19 -5 32 -20q14 13 33 20Z',ink);
        for(let a=5;a<38;a+=9)out+=rect(x+a,y+6,4,9,sun,.88);
      }
      out+=path('M0 243L260 219L385 234L0 305Z',ink);
      for(let i=0;i<6;i++)out+=rect(35+i*57,250-i*4,7,42,ink);
    }
    // Fishing boat, cabin and pennant
    const bx=[412,280,387,425,416,355][n],by=n>=4?275:257;
    out+='<g transform="translate('+bx+' '+by+') scale('+(n===1?.58:n>=4?1.14:.85)+')">'+
      path('M0 0Q78 9 152 -4L137 11H19Z',ink)+path('M37 2L45 -17H103L116 2Z',ink)+
      rect(52,-13,19,10,sky)+rect(75,-13,22,10,sun)+rect(88,-56,2,40,ink)+
      path('M90 -55l28 8-28 2Z','#d96740')+path('M13 16l128 -1-16 5H30Z',mid,.48)+'</g>';
    for(let i=0;i<6;i++){
      const x=(n%2?520:245)+rnd()*118,y=44+rnd()*49;
      out+='<path d="M'+round(x)+' '+round(y)+'q6 -2 10 4q4 -7 13 -7" stroke="'+ink+'" stroke-width="2" fill="none"/>';
    }
    for(let i=0;i<2;i++)out+=path(i?'M800 294L648 321L584 340H800Z':'M0 275L147 318L313 340H0Z',ink,.9);
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(out+'</svg>');
  }
  return function(n){if(!cache.has(n))cache.set(n,render(n));return cache.get(n)};
})();
