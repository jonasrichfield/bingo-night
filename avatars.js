(function(){'use strict';
const groups=[
 ['avatar-01.jpg',['Jonathan','Johnny','John','Jhony','Jhonny','Johnathan','Jonny','Jonathon']],
 ['avatar-02.jpg',['Steph','Stephie','Ste','Stephanie','Stephany','Stefany','Sthefany','Stefanie','Sthephany','Steffany']],
 ['avatar-03.jpg',['Mel','Melissa','Melisa']],
 ['avatar-04.jpg',['Steven Senior','Steven Sr','Dad','Steve','Steve Sr','Steve Senior']],
 ['avatar-05.jpg',['Stevie','Steven jr','dahubby','dababy','stevy','stevey']],
 ['avatar-06.jpg',['Jonas','j rich','j']]
];
const normalize=name=>String(name||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases=new Map(groups.flatMap(([path,names])=>names.map(n=>[normalize(n),path])));
function pathFor(name){return aliases.get(normalize(name))||null}
function render(slot,name){if(!slot)return;slot.replaceChildren();slot.classList.add('avatar');const initial=()=>{slot.replaceChildren();slot.textContent=String(name||'?').trim().charAt(0).toUpperCase()||'?'};
 const path=pathFor(name);if(!path){initial();return}const img=document.createElement('img');img.src=path;img.alt='';img.loading='eager';img.decoding='async';img.addEventListener('error',initial,{once:true});slot.append(img);
}
function identity(name){const wrap=document.createElement('div');wrap.className='guest-identity';const slot=document.createElement('span');slot.setAttribute('aria-hidden','true');render(slot,name);const label=document.createElement('strong');label.textContent=name;wrap.append(slot,label);return wrap}
function preview(){const input=document.getElementById('nickname'),p=document.getElementById('joinAvatarPreview');if(!input||!p)return;const path=pathFor(input.value);p.hidden=!path;if(path)render(document.getElementById('joinAvatar'),input.value)}
document.getElementById('nickname')?.addEventListener('input',preview);
window.BingoAvatar={normalize,pathFor,render,identity,preview};
})();