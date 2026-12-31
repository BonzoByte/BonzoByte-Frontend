import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {searchPages,searchEntry,archiveEntries,archiveEntry} from '../server/public-search-pages.mjs';
import {verificationTag} from '../server/tennis-home.mjs';

const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function androidNotice(){
    const {privacy:c}=JSON.parse(readFileSync(new URL('../src/assets/i18n/en.json',import.meta.url),'utf8'));
    return '<section><h2>'+escape(c.mobileTitle)+'</h2><p>'+escape(c.mobileAccess)+'</p><p>'+escape(c.mobileStorage)+'</p><p>'+escape(c.mobileContact)+' <a href="mailto:info@bonzobyte.com">info@bonzobyte.com</a>.</p></section>';
}
function replaceOne(html,re,withText){
    assert.equal((html.match(re)??[]).length,1,'Expected a unique app-shell marker: '+re);
    return html.replace(re,()=>withText);
}
export function publicShell(shell,p){
    const [title,description]=searchPages.get(p) ?? archiveEntries.get(p);
    const canonical=searchPages.has(p)?'<link rel="canonical" href="https://bonzobyte.com'+p+'">':'';
    let html=replaceOne(shell,/<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/gi,canonical);
    if(p==='/matches') html=replaceOne(html,/<\/head>/gi,verificationTag+'\n</head>');
    html=replaceOne(html,/<title>[^<]*<\/title>/gi,'<title>'+escape(title)+' | BonzoByte</title>');
    html=replaceOne(html,/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/gi,'<meta name="description" content="'+escape(description)+'">');
    return replaceOne(html,/<app-root><\/app-root>/gi,'<app-root><h1>'+escape(title)+'</h1><p>'+escape(description)+'</p>'+(p==='/privacy-policy'?androidNotice():'')+'<p><a href="/tennis-today">Today’s tennis</a> · <a href="/?lang=en">BonzoByte</a></p></app-root>');
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
    const dist=new URL('../dist/frontend/browser/',import.meta.url),shell=await readFile(new URL('index.html',dist),'utf8');
    assert.match(shell,/<meta name="bonzobyte-release"/);
    await mkdir(new URL('search-entries/',dist),{recursive:true});
    for(const p of searchPages.keys())await writeFile(new URL(searchEntry(p).slice(1),dist),publicShell(shell,p));
    for(const kind of archiveEntries.keys())await writeFile(new URL(archiveEntry(kind).slice(1),dist),publicShell(shell,kind));
    console.log('Built '+searchPages.size+' canonical public pages and '+archiveEntries.size+' archive entries; private app shell unchanged.');
}
