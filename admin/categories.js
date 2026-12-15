'use strict'
const CategoryStore={
 names(rows,names=[]){return [...new Set([...names,...rows.map(r=>r[1])])]},
 parse(text){
  const [data,names]=text.trim().replace(/^const prompts=/,'').replace(/;$/,'').split(/;\r?\nconst promptCategories=/)
  const rows=JSON.parse(data)
  return {rows,categories:this.names(rows,names===undefined?[]:JSON.parse(names))}
 },
 encode(rows,names){
  const categories=this.names(rows,names)
  if(categories.some(x=>typeof x!=='string'||!x.trim()||['全部','★ 我的收藏'].includes(x.trim())))throw Error('分類名稱無效')
  return 'const prompts='+JSON.stringify(rows,null,2)+';\nconst promptCategories='+JSON.stringify(categories)+';\n'
 },
 mount(get,commit){
  const $=s=>document.querySelector(s),panel=$('#groups'),list=$('#groupList'),name=$('#groupName'),target=$('#moveTo')
  let current=null
  function edit(c=null){
   current=c
   const {rows,names}=get(),count=rows.filter(r=>r[1]===c).length
   name.value=c||''
   $('#groupAction').textContent=c?'儲存改名':'新增分類'
   $('#deleteGroup').hidden=!c
   $('#transfer').hidden=!count
   target.replaceChildren(new Option('請選擇移入分類',''),...names.filter(n=>n!==c).map(n=>new Option(n,n)))
   $('#groupInfo').textContent=c?'「'+c+'」有 '+count+' 組提示詞。改名會同步更新所有相關提示詞。':'新增後即可在提示詞編輯器選用。'
   list.replaceChildren()
   for(const n of names){
    const b=document.createElement('button')
    b.textContent=n+' · '+rows.filter(r=>r[1]===n).length
    b.setAttribute('aria-pressed',n===c)
    b.onclick=()=>{edit(n);name.focus()}
    list.append(b)
   }
  }
  $('#openGroups').onclick=()=>{
   if(get().dirty)return alert('請先儲存提示詞，或重新選取提示詞以放棄修改。')
   edit();panel.showModal()
  }
  $('#newGroup').onclick=()=>{edit();name.focus()}
  $('#closeGroups').onclick=()=>panel.close()
  function apply(remove){
   const {rows,names,online}=get(),next=remove?target.value:name.value.trim()
   if(!remove&&(!next||names.includes(next)||['全部','★ 我的收藏'].includes(next)))return alert('請填寫新的分類名稱，不可重複或使用保留名稱。')
   const used=rows.some(r=>r[1]===current)
   if(remove&&used&&!next)return alert('請先選擇其他分類承接提示詞。若沒有其他分類，請先新增。')
   const action=remove?'刪除「'+current+'」'+(used?'並將提示詞移至「'+next+'」':''):current?'將「'+current+'」改名為「'+next+'」':'新增「'+next+'」'
   if(!confirm(action+(online?'並公開發布？':'並儲存到本機？')))return
   const updated=remove?names.filter(n=>n!==current):current?names.map(n=>n===current?next:n):[...names,next]
   const data=rows.map(r=>r[1]===current?[r[0],next,...r.slice(2)]:r)
   panel.close();commit(data,updated)
  }
  $('#groupAction').onclick=()=>apply(false)
  $('#deleteGroup').onclick=()=>apply(true)
 }
}
if(typeof module!=='undefined')module.exports=CategoryStore
