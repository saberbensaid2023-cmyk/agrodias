const fs=require('fs');
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)].map(match=>match[1]).filter(code=>code.trim());
if(!scripts.length)throw new Error('No inline scripts found');
scripts.forEach((code,index)=>{try{new Function(code)}catch(error){throw new Error('Inline script '+(index+1)+' has invalid JavaScript: '+error.message)}});
console.log(scripts.length+' inline scripts passed JavaScript syntax checks.');
