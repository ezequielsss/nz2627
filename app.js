'use strict';
(() => {
const {days,routes,points,coast}=window.TRIP; const catalogue=window.EXPLORE;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let lang=0;try{lang=localStorage.getItem('nz-family-lang')==='en'?1:0}catch{}
const t=(es,en)=>lang?en:es, locale=()=>t('es-AR','en-NZ');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(date,opts)=>new Intl.DateTimeFormat(locale(),{timeZone:'Pacific/Auckland',...opts}).format(new Date(date+'T12:00:00+13:00'));
function nzToday(){const p=new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(x=>p.find(y=>y.type===x).value).join('-')}
let today=nzToday(), actual=days.findIndex(d=>d.date===today), defaultIndex=today<days[0].date?0:actual<0?days.length-1:actual;
let selected=defaultIndex, tab='today', expanded=-1, mapMode='day', gps=null, mapState=null, swReady=false, gpsLoading=false;
const labels=()=>({base:t('Estadía','Base day'),drive:t('Traslado','Drive'),cross:t('Cruce entre islas','Island crossing'),activity:t('Excursión','Day trip'),flex:t('Día flexible','Flexible day')});
const holiday={'2026-12-25':['Navidad','Christmas Day'],'2026-12-28':['Feriado de Boxing Day','Boxing Day observed'],'2027-01-01':['Año Nuevo','New Year’s Day'],'2027-01-04':['Feriado de Año Nuevo','Day after New Year’s Day observed']};
const iconBed='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6m18 12v-7a3 3 0 0 0-3-3h-7v7M3 15h18M3 11h5a3 3 0 0 1 3 3v1"/></svg>';
const targetFor=q=>points.find(p=>p.name===q)?.target||q;
const mapURL=(q)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(targetFor(q)+', New Zealand');
const dirURL=(dest,origin,via=[])=>'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination='+encodeURIComponent(targetFor(dest)+', New Zealand')+(origin?'&origin='+encodeURIComponent(targetFor(origin)+', New Zealand'):'')+(via.length?'&waypoints='+encodeURIComponent(via.map(x=>x+', New Zealand').join('|')):'');
const external=(url,label,cls='btn')=>'<a class="'+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
const minutes=v=>Math.floor(v/60)+' h'+(v%60?' '+String(v%60).padStart(2,'0')+' min':'');
const num=v=>new Intl.NumberFormat(locale(),{maximumFractionDigits:0}).format(v);
function metrics(d){const roads=d.legs.map(i=>routes[i]).filter(r=>r.mode==='road');if(!roads.length||roads.some(r=>r.km===null||r.minutes===null))return '';const km=roads.reduce((a,r)=>a+(r.km||0),0),m=roads.reduce((a,r)=>a+(r.minutes||0),0);return '<div class="metrics"><div class="metric"><strong>≈ '+num(km)+' km</strong><span>'+t('Por carretera','By road')+'</span></div><div class="metric"><strong>≈ '+minutes(m)+'</strong><span>'+(m>=240?t('Traslado largo · sin paradas','Long drive · excludes stops'):t('Sin paradas ni cruces','Excludes stops and crossings'))+'</span></div></div>'}
function datebar(i){const d=days[i];return '<div class="datebar"><button class="arrow" data-step="-1" aria-label="'+t('Día anterior','Previous day')+'" '+(i===0?'disabled':'')+'>‹</button><div><strong>'+esc(fmt(d.date,{weekday:'long',day:'numeric',month:'long'}))+'</strong><small>'+ (i===actual?t('Hoy','Today'):i<2?t('Antes del road trip','Before the road trip'):t('Día ','Day ')+(i-1)+' / 25')+'</small></div><button class="arrow" data-step="1" aria-label="'+t('Día siguiente','Next day')+'" '+(i===days.length-1?'disabled':'')+'>›</button></div>'}
function note(d){let xs=[];if(holiday[d.date])xs.push(holiday[d.date][lang]+'. '+t('Verificar horarios de comercios y servicios.','Check shop and service opening hours.'));if(d.kind==='cross')xs.push(t('Confirmar por privado horarios y logística del cruce.','Confirm crossing times and logistics privately.'));if(d.date==='2027-01-06')xs.push(t('Confirmar horario del crucero y salir con margen.','Confirm cruise time and allow extra travel time.'));return xs.map(x=>'<div class="notice">'+esc(x)+'</div>').join('')}
function card(d,i,hero=false){return '<article class="card '+(hero?'hero':'')+'"><div class="tag '+d.kind+'">'+labels()[d.kind]+'</div><'+(hero?'h1':'h2')+'>'+esc(d.title[lang])+'</'+(hero?'h1':'h2')+'><div class="route">'+esc(d.route)+'</div><p class="desc">'+esc(d.detail[lang])+'</p>'+metrics(d)+note(d)+'<div class="overnight">'+iconBed+'<div><small>'+t('Zona de referencia','Reference area')+'</small><strong>'+esc(d.base)+'</strong></div></div><div class="actions"><button class="btn primary" data-mapday="'+i+'">'+t('Ver en mapa','View on map')+'</button>'+external(dirURL(d.base),t('Ir a la zona','Directions to area'))+'</div></article>'}
function links(d){let html='<section class="card"><h2>'+t('Tres lugares recomendados','Three recommended places')+'</h2>'+topPlaces(d).map((p,i)=>placeRow(p,i,false)).join('')+'<button class="btn full ghost" data-exploreday="'+days.indexOf(d)+'">'+t('Ver todas las ideas de este día','See all ideas for this day')+'</button></section>';
const road=d.legs.map(i=>routes[i]).filter(r=>r.mode==='road');
if(road.length){html+='<div class="card"><h2>'+t('Tramos previstos','Planned driving legs')+'</h2>'+road.map(r=>'<a class="shortcut" href="'+esc(dirURL(r.end,r.start))+'" target="_blank" rel="noopener noreferrer"><span>'+esc(r.start)+' → '+esc(r.end)+'<small class="daysub">'+(r.km===null||r.minutes===null?t('Ver tiempo en Maps','Check time in Maps'):'≈ '+num(r.km)+' km · '+minutes(r.minutes))+'</small></span><span aria-hidden="true">↗</span></a>').join('')+'</div>'}return html}
let favourites=new Set();try{favourites=new Set(JSON.parse(localStorage.getItem('nz-family-favourites')||'[]').filter(x=>Number.isInteger(x)))}catch{}
let exploreFilter='all', onlyFavourites=false;
const catLabel=v=>({nature:t('Naturaleza','Nature'),city:t('Paseo urbano','Town stroll'),rain:t('Bajo techo','Indoors'),culture:t('Cultura','Culture')})[v]||v;
const costLabel=v=>({free:t('Gratis','Free'),paid:t('Pago','Paid'),check:t('Verificar tarifa','Check fee')})[v]||v;
const whereLabel=(v,d)=>v==='route'?t('Según ruta','Route dependent'):v==='detour'?t('Desvío · calcular en Maps','Detour · check in Maps'):t('En la región','In the region');
const topPlaces=d=>(catalogue.days[d.date]||[]).slice(0,3).map(i=>catalogue.places[i]);
function placeRow(p,index,full){
 const saved=favourites.has(p.id),difficulty=p.effort==='easy'?t('Suave','Easy'):t('Moderada','Moderate');
 return '<article class="place-row"><div class="place-main"><div class="place-name"><h3>'+esc(p.name)+'</h3>'+(full?'<button class="fav" data-fav="'+p.id+'" aria-pressed="'+saved+'" aria-label="'+esc(t('Guardar ','Save ')+p.name)+'">'+(saved?'★':'☆')+'</button>':'')+'</div><p>'+esc(p.text[lang])+'</p><div class="place-meta"><span>'+esc(p.visit)+' min</span><span>'+difficulty+'</span><span>'+costLabel(p.cost)+'</span>'+(full?'<span>'+catLabel(p.category)+'</span><span>'+whereLabel(p.where,days[selected])+'</span>':'')+'</div><div class="place-links">'+external(dirURL(p.target),t('Cómo llegar','Directions'),'place-link')+(full?external(p.source,t('Información / condiciones','Info / conditions'),'place-link'):'')+'</div></div></article>'
}
function renderExplore(){
 const d=days[selected],all=(catalogue.days[d.date]||[]).map(i=>catalogue.places[i]);const shown=onlyFavourites?catalogue.places.filter(p=>favourites.has(p.id)):all.filter(p=>exploreFilter==='all'||(exploreFilter==='easy'?p.effort==='easy':p.category===exploreFilter));
 $('#explore').innerHTML='<div class="headrow"><h1>'+t('Explorar','Explore')+'</h1><button class="btn small" data-favonly aria-pressed="'+onlyFavourites+'">'+(onlyFavourites?t('Todos los días','All days'):t('★ Guardados','★ Saved'))+'</button></div>'+(!onlyFavourites?datebar(selected):'')+'<div class="editorial-intro"><strong>'+esc(onlyFavourites?t('Tus lugares guardados','Your saved places'):d.route)+'</strong><p>'+t('Ideas opcionales, no un programa obligatorio. Duraciones orientativas; confirmar accesos y horarios.','Optional ideas, not a fixed schedule. Visit times are estimates; check access and opening hours.')+'</p></div>'+(!onlyFavourites?'<div class="filter-row">'+[['all',t('Todas','All')],['nature',t('Naturaleza','Nature')],['city',t('Ciudad','Town')],['rain',t('Lluvia','Rain')],['culture',t('Cultura','Culture')],['easy',t('Poco esfuerzo','Easy')]].map(([key,label])=>'<button data-exfilter="'+key+'" aria-pressed="'+(exploreFilter===key)+'">'+label+'</button>').join('')+'</div>':'')+'<div class="results-count">'+shown.length+' '+t('ideas','ideas')+'</div><div class="explore-list">'+(shown.length?shown.map((p,i)=>placeRow(p,i,true)).join(''):'<p class="muted">'+t('No hay lugares con este filtro.','No places match this filter.')+'</p>')+'</div><p class="statusline">'+t('Los desvíos son cualitativos; Google Maps calcula el tiempo real. Guardados solo en este teléfono.','Detour labels are qualitative; Google Maps calculates real driving time. Favourites are stored only on this device.')+'</p>';
}
function printPlan(){
 const root=document.createElement('section');root.id='print-plan';
 root.innerHTML='<h1>'+t('Nueva Zelanda · Itinerario','New Zealand · Itinerary')+'</h1><p>22 Dec 2026 – 17 Jan 2027</p>'+days.map(d=>'<article><h2>'+esc(fmt(d.date,{weekday:'short',day:'numeric',month:'long'}))+' · '+esc(d.route)+'</h2><p>'+esc(d.detail[lang])+'</p><p>'+t('Ideas: ','Ideas: ')+topPlaces(d).map(p=>esc(p.name)).join(' · ')+'</p></article>').join('');
 document.body.append(root);window.print();root.remove();
}
function toolsCard(){return '<div class="card"><details><summary>'+t('Información útil','Useful information')+'</summary><button class="btn full" data-print>'+t('Imprimir itinerario','Print itinerary')+'</button><a class="shortcut" href="https://www.journeys.nzta.govt.nz/" target="_blank" rel="noopener noreferrer">'+t('Estado de carreteras (NZTA)','Road conditions (NZTA)')+' ↗</a><a class="shortcut" href="https://www.metservice.com/" target="_blank" rel="noopener noreferrer">'+t('Pronóstico del tiempo','Weather forecast')+' ↗</a><a class="shortcut" href="https://www.doc.govt.nz/" target="_blank" rel="noopener noreferrer">'+t('Senderos y parques (DOC)','Tracks and parks (DOC)')+' ↗</a><a class="shortcut" href="tel:111">'+t('Emergencias en NZ: 111','NZ emergencies: 111')+'</a><p class="statusline">'+t('Agregá esta página a la pantalla de inicio desde el menú de tu navegador.','Add this page to your Home Screen from your browser menu.')+'</p></details></div>'}
function renderToday(){const d=days[selected];const outside=actual<0&&selected===defaultIndex;$('#today').innerHTML=datebar(selected)+(outside?'<div class="notice">'+(today<days[0].date?t('El itinerario comienza el 22 de diciembre.','The itinerary starts on 22 December.'):t('El road trip terminó el 17 de enero.','The road trip ended on 17 January.'))+'</div>':'')+(selected!==defaultIndex?'<button class="btn ghost full" data-reset>'+t('Volver al día de hoy','Back to today')+'</button>':'')+'<div class="today-grid"><div>'+card(d,selected,true)+'</div><div>'+links(d)+toolsCard()+'</div></div><p class="statusline" id="offline-status"></p>';offlineStatus()}
function offlineStatus(){const e=$('#offline-status');if(e)e.textContent=swReady?t('✓ Itinerario y mapa guardados en este dispositivo.','✓ Itinerary and map saved on this device.'):t('Para usar sin conexión, abrí la web una vez con internet.','For offline use, open the site once while online.')}
function renderCalendar(){let html='<div class="headrow"><h1>'+t('Calendario','Calendar')+'</h1><button class="btn small" data-cal-today>'+t('Ir a hoy','Go to today')+'</button></div><p class="muted">'+t('22 dic – 17 ene · Tocá un día para ver el plan.','22 Dec – 17 Jan · Tap a day to see the plan.')+'</p>';let month='';for(let i=0;i<days.length;i++){const d=days[i];const m=d.date.slice(0,7);if(m!==month){if(month)html+='</div>';month=m;html+='<div class="rowgroup"><div class="month">'+esc(fmt(d.date,{month:'long',year:'numeric'}))+'</div>'}
html+='<button id="cal-'+i+'" class="day '+(i===actual?'today':'')+'" data-expand="'+i+'" aria-expanded="'+(expanded===i)+'"><span class="daydate"><strong>'+Number(d.date.slice(-2))+'</strong><small>'+esc(fmt(d.date,{weekday:'short'}))+'</small></span><span><span class="daytitle">'+esc(d.title[lang])+(i===actual?'<span class="badge">'+t('HOY','TODAY')+'</span>':'')+'</span><span class="daysub">'+esc(d.route)+'</span></span><span class="day-chevron" aria-hidden="true">'+(expanded===i?'−':'›')+'</span></button>';
if(expanded===i)html+='<div class="expanded">'+card(d,i)+links(d)+'</div>'}$('#calendar').innerHTML=html+'</div>'}
function mapDayPoints(d){
 const ns=new Set(d.legs.flatMap(i=>[routes[i].start,routes[i].end])); 
 const extra={'2026-12-24':['Huka Falls'],'2026-12-30':['Fox Glacier','Lake Matheson','Franz Josef'],'2026-12-31':['Fox Glacier','Lake Matheson','Franz Josef'],'2027-01-02':['Cromwell','Queenstown','Arrowtown'],'2027-01-07':['Lake Ōhau']};
 for(const name of extra[d.date]||[])ns.add(name);
 const ps=points.filter(p=>ns.has(p.name)||d.route.includes(p.name)||d.base.includes(p.name));
 return ps.length?ps:points.filter(p=>p.name==='Auckland');
}
const proj=([lon,lat])=>[(lon+180)/360,(1-Math.asinh(Math.tan(Math.max(-85,Math.min(85,lat))*Math.PI/180))/Math.PI)/2];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const TILES='https://tile.openstreetmap.org/', NS='http://www.w3.org/2000/svg';
let onlineMap=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
let tileNodes=new Map(), tileRedraw=0, gpsAccuracy=0, mapPoint=null;
function boundsFor(ps){const xy=ps.map(proj),xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);return {cx:(Math.min(...xs)+Math.max(...xs))/2,cy:(Math.min(...ys)+Math.max(...ys))/2,dx:Math.max(.00060,Math.max(...xs)-Math.min(...xs)),dy:Math.max(.00060,Math.max(...ys)-Math.min(...ys))}}
function allGeo(){return mapMode==='all'?routes.flatMap(r=>r.coords):[...days[selected].legs.flatMap(i=>routes[i].coords),...mapDayPoints(days[selected]).map(p=>p.coords)]}
function fitMap(includeGps=false){const box=$('#map-svg');if(!box)return;const w=box.clientWidth||350,h=box.clientHeight||400,b=boundsFor([...allGeo(),...(includeGps&&gps?[gps]:[])]);mapState={cx:b.cx,cy:b.cy,scale:clamp(Math.min((w-75)/b.dx,(h-90)/b.dy),2048,256*2**14)};drawMap(true)}
function renderMap(){
 const d=days[selected];mapPoint=null;tileNodes=new Map();clearTimeout(tileRedraw);
 const canTiles=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
 $('#map').innerHTML='<div class="mapheading"><h1>'+t('Mapa del viaje','Trip map')+'</h1><div class="mapmode"><button data-mode="day" aria-pressed="'+(mapMode==='day')+'">'+t('Por día','By day')+'</button><button data-mode="all" aria-pressed="'+(mapMode==='all')+'">'+t('Todo el viaje','Full trip')+'</button></div></div>'+
 (mapMode==='day'?datebar(selected):'')+
 '<div class="mapbox"><svg id="map-basemap" aria-hidden="true"><g id="map-land"></g><g id="map-tiles"></g></svg><svg id="map-svg" role="group" aria-label="'+t('Mapa interactivo de Nueva Zelanda','Interactive New Zealand map')+'"></svg><div class="map-controls"><button data-zoom="1.55" aria-label="'+t('Acercar','Zoom in')+'">+</button><button data-zoom="0.645" aria-label="'+t('Alejar','Zoom out')+'">−</button><button data-fit aria-label="'+t('Centrar ruta','Fit route')+'">⌂</button></div><div class="map-chip"><span class="north">↑ N</span><span id="map-scale"></span></div><div class="map-attribution" id="map-credit">'+(onlineMap?'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">'+t('Corregir mapa','Fix map')+'</a>':t('Mapa local · ','Local map · ')+'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">'+t('Corregir mapa','Fix map')+'</a>')+'</div><div id="tile-status" class="tile-status" role="status"></div></div>'+
 '<div class="map-toolbar"><button class="btn primary" data-gps '+(gpsLoading?'disabled':'')+'>'+ (gpsLoading?t('Buscando…','Locating…'):gps?t('Actualizar ubicación','Refresh location'):t('Mi ubicación','My location'))+'</button><button class="btn" data-layer '+(!canTiles?'disabled':'')+'>'+ (onlineMap?t('Usar mapa sin conexión','Use offline map'):t('Ver calles','Show streets'))+'</button></div>'+
 '<div class="mapfoot"><div class="legend"><span><i></i>'+t('Ruta prevista','Planned route')+'</span><span><i class="ferry"></i>Ferry</span><span><i class="flight"></i>'+t('Vuelo','Flight')+'</span>'+(gps?'<span><i class="gps"></i>GPS</span>':'')+'</div><span>'+((mapMode==='all'?routes:days[selected].legs.map(i=>routes[i])).some(r=>r.mode==='road'&&r.source!=='osrm')?t('Trazado orientativo · navegación en Google Maps.','Indicative route · navigate with Google Maps.'):t('Trazado de carreteras OSRM · navegación en Google Maps.','OSRM road geometry · navigate with Google Maps.'))+'</span></div>'+
 '<p id="gps-status" class="statusline" aria-live="polite">'+(gps?t('GPS local. Mapa sin conexión para proteger tu ubicación.','Local GPS. Offline map protects your location.'):onlineMap?t('Mapa de calles: se solicitan imágenes a OpenStreetMap. El GPS está desactivado.','Street map: images requested from OpenStreetMap. GPS is off.'):t('Mapa local sin conexión.','Local offline map.'))+'</p>'+
 (gps?'<button class="btn small" data-clear-gps>'+t('Borrar ubicación','Clear location')+'</button>':'')+
 '<div id="map-selection" aria-live="polite"></div>'+
 (mapMode==='day'?'<div class="map-detail card"><h2>'+esc(d.route)+'</h2>'+metrics(d)+'<div class="actions">'+external(dirURL(d.base),t('Cómo llegar a la zona','Directions to area'),'btn primary')+external(mapURL(d.base),t('Buscar en Google Maps','Open in Google Maps'))+'</div>'+links(d).replaceAll('class="card"','class="map-notes"')+'</div>':'')+
 '<div class="card map-stops"><h2>'+t('Lugares en el mapa','Places on map')+'</h2><div class="stop-grid">'+(mapMode==='day'?mapDayPoints(d):points).map(p=>'<button class="stop-btn" data-point="'+points.indexOf(p)+'">'+esc(p.name)+'</button>').join('')+'</div></div>';
 mapState=null;fitMap(!!gps);setupDrag();
}
function drawTiles(w,h,immediate){
 const group=$('#map-tiles'),status=$('#tile-status');if(!group)return;
 if(!onlineMap||gps||!mapState||navigator.onLine===false){group.replaceChildren();tileNodes.clear();if(status)status.textContent=onlineMap&&navigator.onLine===false?t('Sin internet · mapa local','Offline · local map'):'';return}
 const {cx,cy,scale}=mapState,z=clamp(Math.round(Math.log2(scale/256)),3,14),n=2**z,size=scale/n;
 const x0=Math.max(0,Math.floor((cx-w/2/scale)*n)),x1=Math.min(n-1,Math.floor((cx+w/2/scale)*n));
 const y0=Math.max(0,Math.floor((cy-h/2/scale)*n)),y1=Math.min(n-1,Math.floor((cy+h/2/scale)*n));
 const keep=new Set();let added=0;
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
   const key=z+'/'+x+'/'+y,px=(x/n-cx)*scale+w/2,py=(y/n-cy)*scale+h/2;keep.add(key);
   let node=tileNodes.get(key);
   if(!node&&immediate){
     node=document.createElementNS(NS,'image');node.setAttribute('preserveAspectRatio','none');
     node.addEventListener('load',()=>{if(status&&status.isConnected)status.textContent='';});
     node.addEventListener('error',()=>{if(status&&status.isConnected)status.textContent=t('Mapa de calles no disponible · mapa local','Street map unavailable · local map');});
     node.setAttribute('href',TILES+key+'.png');group.append(node);tileNodes.set(key,node);added++;
   }
   if(node){node.setAttribute('x',String(px));node.setAttribute('y',String(py));node.setAttribute('width',String(size+.4));node.setAttribute('height',String(size+.4))}
 }
 for(const [key,node] of tileNodes)if(!keep.has(key)&&immediate){node.remove();tileNodes.delete(key)}
 // During a gesture, move already loaded tiles rather than sending a request for every pixel.
 if(!immediate){for(const [key,node] of tileNodes){const [oz,x,y]=key.split('/').map(Number),on=2**oz,os=scale/on;node.setAttribute('x',String((x/on-cx)*scale+w/2));node.setAttribute('y',String((y/on-cy)*scale+h/2));node.setAttribute('width',String(os+.4));node.setAttribute('height',String(os+.4))}clearTimeout(tileRedraw);tileRedraw=setTimeout(()=>{if(tab==='map'&&mapState)drawMap(true)},160)}
}
function drawMap(immediate=true){
 const svg=$('#map-svg'),bg=$('#map-basemap');if(!svg||!bg||!mapState)return;
 const w=svg.clientWidth||350,h=svg.clientHeight||400;for(const e of [svg,bg])e.setAttribute('viewBox','0 0 '+w+' '+h);
 const {cx,cy,scale}=mapState;const p=coords=>{const [x,y]=proj(coords);return [(x-cx)*scale+w/2,(y-cy)*scale+h/2]};
 const path=(coords,close=false)=>coords.map((c,i)=>{const [x,y]=p(c);return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}).join(' ')+(close?'Z':'');
 $('#map-land').innerHTML=coast.map(c=>'<path d="'+path(c,true)+'" fill="#e1ebd7" stroke="#92b29b" stroke-width="1.1"/>').join('');
 drawTiles(w,h,immediate);
 let htm='';const ids=mapMode==='all'?routes.map((_,i)=>i):days[selected].legs;
 for(const i of ids){
  const r=routes[i],color=r.mode==='road'?'#155f51':r.mode==='ferry'?'#176acc':'#a05225',dash=r.mode==='ferry'?'stroke-dasharray="9 6"':r.mode==='flight'?'stroke-dasharray="1 8"':r.source!=='osrm'?'stroke-dasharray="6 4"':'';
  const d=path(r.coords);
  htm+='<path d="'+d+'" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="'+(mapMode==='all'?5:7)+'" stroke-linejoin="round" stroke-linecap="round" '+dash+'/>';
  htm+='<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+(mapMode==='all'?2.8:4)+'" stroke-linejoin="round" stroke-linecap="round" '+dash+'/>';
 }
 const ps=mapMode==='all'?points.filter(p=>!['Queenstown','Arrowtown','Lake Matheson','Franz Josef','Huka Falls','Lake Ōhau'].includes(p.name)):mapDayPoints(days[selected]);
 let boxes=[];
 // Keep markers legible; labels are added only when they do not collide.
 for(const a of ps){const [x,y]=p(a.coords);if(x<0||x>w||y<0||y>h)continue;const key=points.indexOf(a),active=mapPoint===key;
 htm+='<g class="map-marker" tabindex="0" role="button" aria-label="'+esc(a.name)+'" data-point="'+key+'"><circle cx="'+x+'" cy="'+y+'" r="17" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="'+(active?9:6)+'" fill="'+(active?'#ca6924':'#145b49')+'" stroke="white" stroke-width="2.5"/></g>';
 const name=a.name.replace(' / Waitohi','').replace(' / Piopiotahi',''),tw=name.length*6.6+8;
 for(const [tx,ty,anchor] of [[x+10,y-9,'start'],[x-10,y-9,'end'],[x+10,y+18,'start'],[x-10,y+18,'end']]){
  let bb=[anchor==='start'?tx:tx-tw,ty-14,anchor==='start'?tx+tw:tx,ty+3];
  if(bb[0]<3||bb[2]>w-3||bb[1]<3||bb[3]>h-3||boxes.some(b=>!(bb[2]<b[0]||bb[0]>b[2]||bb[3]<b[1]||bb[1]>b[3])))continue;
  boxes.push(bb);htm+='<text class="map-label" x="'+tx+'" y="'+ty+'" text-anchor="'+anchor+'">'+esc(name)+'</text>';break;
 }}
 if(gps){const [x,y]=p(gps),mPerPx=40075016*Math.cos(gps[1]*Math.PI/180)/scale,r=clamp(gpsAccuracy/mPerPx,12,250);htm+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#1967d222" stroke="#1967d2" stroke-width="1"/><circle cx="'+x+'" cy="'+y+'" r="8" fill="#1967d2" stroke="white" stroke-width="3"/><text class="map-label" x="'+(x+11)+'" y="'+(y-12)+'">'+t('Mi ubicación','My location')+'</text>'}
 svg.innerHTML=htm;
 const lat=Math.atan(Math.sinh(Math.PI*(1-2*cy))),kmPerPx=40075*Math.cos(lat)/scale,km=kmPerPx*70,base=10**Math.floor(Math.log10(km)),rounded=base*(km/base>=5?5:km/base>=2?2:1);
 $('#map-scale').textContent=rounded>=1?num(rounded)+' km':num(rounded*1000)+' m';
}
function setupDrag(){
 const svg=$('#map-svg');const touches=new Map();let last=null,moved=false;
 const sample=()=>{const a=[...touches.values()];return a.length===1?{x:a[0].x,y:a[0].y,d:0}:a.length>=2?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:null};
 svg.addEventListener('pointerdown',e=>{if(e.target.closest('[data-point]')&&e.pointerType==='mouse')return;if(!touches.size)moved=false;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!e.target.closest('[data-point]'))svg.setPointerCapture(e.pointerId);last=sample()});
 svg.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId)||!mapState)return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});const cur=sample();if(last&&cur){if(Math.abs(cur.x-last.x)+Math.abs(cur.y-last.y)>1||Math.abs(cur.d-last.d)>1)moved=true;mapState.cx=clamp(mapState.cx-(cur.x-last.x)/mapState.scale,0,1);mapState.cy=clamp(mapState.cy-(cur.y-last.y)/mapState.scale,0,1);if(last.d>0&&cur.d>0)mapState.scale=clamp(mapState.scale*cur.d/last.d,2048,256*2**14);last=cur;drawMap(false)}});
 const end=e=>{touches.delete(e.pointerId);last=sample();if(!touches.size&&moved)drawMap(true)};
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
 svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();mapState.scale=clamp(mapState.scale*(e.deltaY<0?1.25:.8),2048,256*2**14);drawMap(false)},{passive:false});
 svg.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-point]')){e.preventDefault();showPoint(+e.target.closest('[data-point]').dataset.point)}});
}
function showPoint(i){const p=points[i];if(!p)return;mapPoint=i;$('#map-selection').innerHTML='<div class="card selected-place"><h2>'+esc(p.name)+'</h2><div class="actions">'+external(mapURL(p.name),t('Ver lugar','View place'))+external(dirURL(p.name),t('Cómo llegar','Directions'),'btn primary')+'</div></div>';drawMap(true)}
function toast(s){const e=$('#toast');e.textContent=s;e.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('visible'),4500)}
function locate(){if(!navigator.geolocation){toast(t('GPS no disponible en este navegador.','GPS unavailable in this browser.'));return}gpsLoading=true;onlineMap=false;if(tab==='map')renderMap();const btn=$('[data-gps]');if(btn){btn.disabled=true;btn.textContent=t('Buscando…','Locating…')}navigator.geolocation.getCurrentPosition(pos=>{gps=[pos.coords.longitude,pos.coords.latitude];gpsAccuracy=pos.coords.accuracy||0;gpsLoading=false;onlineMap=false;if(tab==='map'){renderMap();fitMap(true)}},err=>{gpsLoading=false;if(tab==='map'){renderMap();$('#gps-status').textContent=t('No pudimos obtener tu ubicación. Revisá permisos o intentá de nuevo.','Could not get your location. Check permissions or try again.')}},{enableHighAccuracy:false,timeout:12000,maximumAge:30000})}
function render(){document.documentElement.lang=t('es','en');$('#brand').textContent=t('Nueva Zelanda','New Zealand');$('#es').setAttribute('aria-pressed',String(!lang));$('#en').setAttribute('aria-pressed',String(!!lang));const navlabels=[t('Hoy','Today'),t('Calendario','Calendar'),t('Mapa','Map'),t('Explorar','Explore')];$$('.nav button').forEach((b,i)=>{b.querySelector('span').textContent=navlabels[i];if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$$('.screen').forEach(s=>s.hidden=s.id!==tab);if(tab==='today')renderToday();if(tab==='calendar')renderCalendar();if(tab==='map')renderMap();if(tab==='explore')renderExplore()}
function go(s){tab=s;render();window.scrollTo({top:0,behavior:'instant'})}
document.addEventListener('click',e=>{let b=e.target.closest('button,[data-point]');if(!b)return;if(b.id==='es'||b.id==='en'){lang=b.id==='en'?1:0;try{localStorage.setItem('nz-family-lang',lang?'en':'es')}catch{}render();return}const d=b.dataset;if('print'in d){printPlan()}else if('exploreday'in d){selected=Number(d.exploreday);exploreFilter='all';onlyFavourites=false;go('explore')}else if('fav'in d){const i=Number(d.fav);if(favourites.has(i))favourites.delete(i);else favourites.add(i);try{localStorage.setItem('nz-family-favourites',JSON.stringify([...favourites]))}catch{}renderExplore()}else if('favonly'in d){onlyFavourites=!onlyFavourites;renderExplore()}else if('exfilter'in d){exploreFilter=d.exfilter;renderExplore()}else if(d.tab){if(d.tab==='today')selected=defaultIndex;go(d.tab)}else if(d.step){selected=Math.max(0,Math.min(days.length-1,selected+Number(d.step)));render()}else if('reset'in d){selected=defaultIndex;render()}else if('calToday'in d){expanded=defaultIndex;renderCalendar();$('#cal-'+defaultIndex).scrollIntoView({block:'center'})}else if('expand'in d){let i=Number(d.expand);expanded=expanded===i?-1:i;renderCalendar();$('#cal-'+i).focus({preventScroll:true})}else if('mapday'in d){selected=Number(d.mapday);mapMode='day';go('map')}else if(d.mode){mapMode=d.mode;renderMap()}else if(d.zoom&&mapState){mapState.scale=clamp(mapState.scale*Number(d.zoom),2048,256*2**14);drawMap(true)}else if('fit'in d){fitMap(!!gps)}else if('gps'in d){locate()}else if('clearGps'in d){gps=null;gpsAccuracy=0;renderMap()}else if('layer'in d){if(!onlineMap){gps=null;gpsAccuracy=0}onlineMap=!onlineMap;renderMap()}else if('point'in d){showPoint(Number(d.point))}});
window.addEventListener('resize',()=>{if(tab==='map')fitMap(!!gps)});window.addEventListener('online',()=>{if(tab==='map')drawMap(true)});window.addEventListener('offline',()=>{if(tab==='map')drawMap(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&nzToday()!==today){const wasDefault=selected===defaultIndex;today=nzToday();actual=days.findIndex(d=>d.date===today);defaultIndex=today<days[0].date?0:actual<0?days.length-1:actual;if(wasDefault){selected=defaultIndex;render()}}});
render();
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'))navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{swReady=true;offlineStatus()}).catch(()=>{});
})();
