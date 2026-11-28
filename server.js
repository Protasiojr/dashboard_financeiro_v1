const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 7722);
const ROOT = __dirname;
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
let cached = null;
let cachedAt = 0;

async function getJson(url) {
  const response = await fetch(url, {headers:{'user-agent':'MercadoAgora/1.0'}});
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}
async function yahoo(symbol) {
  const data = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=5m`);
  const result = data.chart?.result?.[0];
  const meta = result?.meta || {};
  const quote = result?.indicators?.quote?.[0];
  const closes = (quote?.close || []).filter(Number.isFinite);
  const value = meta.regularMarketPrice ?? closes.at(-1);
  const previous = meta.chartPreviousClose ?? meta.previousClose ?? closes[0];
  return {value, change: value != null && previous ? ((value - previous) / previous) * 100 : null};
}
async function bcb(code) {
  const data = await getJson(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados/ultimos/1?formato=json`);
  const row = data?.[0];
  return row ? {value:Number(row.valor),date:row.data} : {value:null};
}
async function marketData() {
  if (cached && Date.now() - cachedAt < 45_000) return cached;
  const tasks = [
    ['usdbrl',() => yahoo('BRL=X')],['eurbrl',() => yahoo('EURBRL=X')],['gbpbrl',() => yahoo('GBPBRL=X')],['gold',() => yahoo('GC=F')],['silver',() => yahoo('SI=F')],
    ['sp500',() => yahoo('^GSPC')],['nasdaq',() => yahoo('^IXIC')],['dow',() => yahoo('^DJI')],['ibov',() => yahoo('^BVSP')],['sse',() => yahoo('000001.SS')],['euronext',() => yahoo('^N100')],
    ['btc',() => getJson('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=brl,usd&include_24hr_change=true')],
    ['selic',() => bcb(432)],['cdi',() => bcb(4389)],['ipca',() => bcb(13522)],['inpc',() => bcb(188)],['pib',() => bcb(7326)]
  ];
  const settled = await Promise.allSettled(tasks.map(([,fn]) => fn()));
  const result = Object.fromEntries(tasks.map(([key],i) => [key, settled[i].status === 'fulfilled' ? settled[i].value : null]));
  const crypto = result.btc;
  cached = {
    updatedAt:new Date().toISOString(),
    assets:{
      usdbrl:result.usdbrl,eurbrl:result.eurbrl,gbpbrl:result.gbpbrl,
      btcbrl:crypto?.bitcoin?{value:crypto.bitcoin.brl,change:crypto.bitcoin.brl_24h_change}:null,
      btcusd:crypto?.bitcoin?{value:crypto.bitcoin.usd,change:crypto.bitcoin.usd_24h_change}:null,
      ethbrl:crypto?.ethereum?{value:crypto.ethereum.brl,change:crypto.ethereum.brl_24h_change}:null,
      ethusd:crypto?.ethereum?{value:crypto.ethereum.usd,change:crypto.ethereum.usd_24h_change}:null,
      gold:result.gold?{...result.gold,value:result.gold.value*(result.usdbrl?.value||1)}:null,
      silver:result.silver?{...result.silver,value:result.silver.value*(result.usdbrl?.value||1)}:null,
      sp500:result.sp500,nasdaq:result.nasdaq,dow:result.dow,ibov:result.ibov,sse:result.sse,euronext:result.euronext
    },
    indicators:{selic:result.selic,cdi:result.cdi,ipca:result.ipca,inpc:result.inpc,pib:result.pib}
  };
  cachedAt = Date.now();
  return cached;
}
const server = http.createServer(async (req,res) => {
  const pathname = new URL(req.url,'http://localhost').pathname;
  if (pathname === '/api/market') {
    try { const data = await marketData();res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','access-control-allow-origin':'*'});res.end(JSON.stringify(data)); }
    catch (error) { res.writeHead(502,{'content-type':MIME['.json']});res.end(JSON.stringify({error:'Falha ao consultar provedores de mercado'}));console.error(error); }
    return;
  }
  const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
  const file = path.resolve(ROOT,relative);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT,'index.html')) {res.writeHead(403);res.end('Forbidden');return;}
  fs.readFile(file,(error,content) => {if(error){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream'});res.end(content);});
});
server.listen(PORT,()=>console.log(`Mercado Agora em http://localhost:${PORT}`));
