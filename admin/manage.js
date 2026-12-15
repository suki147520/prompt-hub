'use strict'
;(()=>{
const $=s=>document.querySelector(s),fields=['#category','#title','#body','#question'].map($),msg=$('#msg')
let names=[],rows=[],rev,id,dirty=false
function render(){
 const list=$('#list');list.replaceChildren()
 $('#count').textContent=rows.length+' 組提示詞'
 $('#cats').replaceChildren(...Array.from(names,x=>new Option(x,x)))
 for(const r of rows.filter(r=>r.slice(1).join(' ').toLowerCase().includes($('#search').value.trim().toLowerCase()))){
 const b=document.createElement('button'),s=document.createElement('small')
 b.textContent=r[2];s.textContent=r[1];b.append(s);b.className=id===r[0]?'on':'';b.onclick=()=>select(r);list.append(b)}
 if(!list.children.length)list.textContent='沒有符合的提示詞'
}
function select(r){
 $('#deleteStatus').textContent=''
 if(dirty&&!confirm('放棄尚未儲存的修改？'))return
 dirty=false;id=r?.[0];fields.forEach((x,i)=>x.value=r?.[i+1]||'')
 $('main h2').textContent=id?'編輯提示詞':'新增提示詞';$('#remove').hidden=!id;render()
}
const repo='/repos/suki147520/prompt-hub',path=repo+'/contents/prompts.js'
let auth=''
async function api(route,body){
 const res=await fetch('https://api.github.com'+route,{
  method:body?'PUT':'GET',redirect:'error',cache:'no-store',credentials:'omit',
  headers:{Authorization:'Bearer '+auth,Accept:'application/vnd.github+json','Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined
 })
 if(!res.ok)throw Error(({401:'權杖無效或已過期。',403:'請確認權杖的 Contents 讀寫權限及 API 使用額度。',404:'請確認已授權 prompt-hub。',409:'資料已被更新，請先複製未存文字，再重整登入。',422:'版本或資料錯誤，請備份未存內容後重整。'})[res.status]||'GitHub 回應錯誤 '+res.status)
 return res.json()
}
function valid(data){
 const ids=new Set()
 return Array.isArray(data)&&data.every(r=>Array.isArray(r)&&(r.length===4||(r.length===5&&typeof r[4]==='string'))&&Number.isSafeInteger(r[0])&&r[0]>0&&!ids.has(r[0])&&ids.add(r[0])&&r.slice(1,4).every(x=>typeof x==='string'&&x.trim())&&!['全部','★ 我的收藏'].includes(r[1].trim()))
}
$('#login').onsubmit=async e=>{
 e.preventDefault()
 const form=$('#login')
 form.inert=true
 $('#error').textContent='正在驗證 GitHub 身分…'
 auth=$('#token').value.trim()
 $('#token').value=''
 try{
  if(window.top!==window.self||!auth.startsWith('github_pat_'))throw Error('請在獨立分頁使用 GitHub 細粒度權杖。')
  const user=await api('/user')
  if(user.login!=='suki147520'||user.id!==30338471)throw Error('僅限 suki147520 登入。')
  const file=await api(path+'?ref=main')
  const raw=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)))
  const {rows:data,categories}=CategoryStore.parse(raw)
  if(!valid(data)||!file.sha)throw Error('提示詞檔案格式錯誤，已停止載入。')
  rows=data;names=categories;rev=file.sha;select(rows[0])
  form.hidden=true;$('#logout').hidden=false;$('main').hidden=false
  msg.textContent='已登入 @suki147520 · 儲存或刪除會直接更新公開儲存庫。'
 }catch(err){auth='';$('#error').textContent=err.message}
 finally{form.inert=false}
}
async function save(data,next,categories=names){
 if(!valid(data)){msg.textContent='請填妥所有欄位，分類不得使用「全部」或「★ 我的收藏」。';return}
 const content=new TextEncoder().encode(CategoryStore.encode(data,categories))
 if(content.length>950000){msg.textContent='資料過大，請縮短文字。';return}
 $('main').inert=true;$('#logout').disabled=true;msg.textContent='正在更新 GitHub…'
 try{
  const result=await api(path,{message:'線上管理後台更新提示詞',branch:'main',sha:rev,content:btoa(Array.from(content,x=>String.fromCharCode(x)).join(''))})
  rev=result.content.sha;rows=data;names=CategoryStore.names(data,categories);dirty=false;$('#search').value=''
  select(rows.find(r=>r[0]===next)||rows[0])
  msg.textContent='已儲存至 GitHub，公開網站將在部署完成後更新。'
 }catch(err){msg.textContent='未確認發布成功。'+err.message}
 finally{$('main').inert=false;$('#logout').disabled=false}
}
CategoryStore.mount(()=>({rows,names,dirty,online:true}),(data,groups)=>save(data,id,groups))
$('#search').oninput=render
$('#add').onclick=()=>select()
$('#editor').oninput=()=>dirty=true
$('#editor').onsubmit=e=>{
 e.preventDefault()
 const r=[id||Date.now(),...fields.map(x=>x.value.trim())]
 if(confirm('確認公開發布「'+r[2]+'」？'))save(id?rows.map(x=>x[0]===id?r:x):[r,...rows],r[0])
}
const deletion=$('#deletePrompt'),statusBox=$('#deleteStatus')
$('#remove').onclick=()=>{
 const row=rows.find(r=>r[0]===id)
 if(!row)return
 statusBox.textContent=''
 $('#deleteName').textContent=row[2]
 deletion.showModal()
}
$('#cancelDelete').onclick=()=>deletion.close()
$('#confirmDelete').onclick=async()=>{
 if(!deletion.open)return
 const key=id,title=$('#deleteName').textContent
 deletion.close()
 statusBox.textContent='正在刪除「'+title+'」…'
 try{
  const data=rows.filter(r=>r[0]!==key)
  await save(data)
  statusBox.textContent=rows.some(r=>r[0]===key)?msg.textContent:'已刪除「'+title+'」。'+msg.textContent
 }catch(e){statusBox.textContent='無法確認刪除結果。'+e.message}
 statusBox.scrollIntoView({block:'nearest'})
}
$('#logout').onclick=()=>{
 if(dirty&&!confirm('放棄未儲存的內容並登出？'))return
 dirty=false;auth='';location.reload()
}
window.addEventListener('pagehide',()=>{auth='';$('#token').value=''})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
})()
