const CategoryStore=require('./admin/categories.js')
const fs=require('node:fs'),http=require('node:http'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto')
process.chdir(__dirname)
const url='http://127.0.0.1:48731',file='prompts.js',key=crypto.randomUUID()
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true,timeout:60000}).trim()
const read=()=>fs.readFileSync(file,'utf8')
const version=()=>crypto.createHash('sha256').update(read()).digest('hex')
function state(){
 return {...CategoryStore.parse(read()),rev:version(),pending:!!git('status','--porcelain','--',file)||git('rev-parse','HEAD')!==git('rev-parse','origin/main')}
}
function publish(){
 if(git('branch','--show-current')!=='main'||git('remote','get-url','--push','origin')!=='https://github.com/suki147520/prompt-hub.git')throw Error('請先檢查 Git 分支與遠端位置')
 git('fetch','origin','main')
 if(git('rev-list','--count','HEAD..origin/main')!=='0'||git('diff','--name-only','origin/main..HEAD').split('\n').some(x=>x&&x!==file))throw Error('版本不同，請先檢查並同步 Git，未強制覆寫。')
 if(git('status','--porcelain','--',file))git('-c','user.name=suki147520','-c','user.email=30338471+suki147520@users.noreply.github.com','commit','--only','-m','更新提示詞庫','--',file)
 git('push','origin','main')
}
const app=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Content-Type','text/plain; charset=utf-8')
 try{
 if(req.headers.host!=='127.0.0.1:48731')throw Error('無效主機')
 if(req.method==='GET'&&['/','/index.html','/prompts.js','/admin/categories.js'].includes(req.url)){
 res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8')
 return res.end(req.url==='/'?fs.readFileSync('admin.html','utf8').replace('__KEY__',key):fs.readFileSync(req.url.slice(1)))}
 if(req.method!=='POST'||req.headers.origin!==url||req.headers['x-key']!==key)throw Error('請重新開啟後台')
 let raw=''
 req.setEncoding('utf8')
 for await(const part of req){raw+=part;if(raw.length>5000000)throw Error('資料太大')}
 const {rows,rev,categories}=JSON.parse(raw)
 if(req.url!=='/load'&&rev!==version())throw Error('資料已變更，請備份編輯內容再重整')
 if(req.url==='/save'){
 const ids=new Set()
 if(!Array.isArray(rows)||!rows.every(r=>Array.isArray(r)&&(r.length===4||(r.length===5&&typeof r[4]==='string'))&&Number.isSafeInteger(r[0])&&r[0]>0&&!ids.has(r[0])&&ids.add(r[0])&&r.slice(1,4).every(v=>typeof v==='string'&&v.trim())&&!['全部','★ 我的收藏'].includes(r[1].trim())))throw Error('請檢查欄位及分類名稱')
 fs.writeFileSync(file+'.tmp',CategoryStore.encode(rows,categories||state().categories))
 fs.renameSync(file+'.tmp',file)
 }else if(req.url==='/publish')publish()
 res.end(JSON.stringify(state()))
 }catch(e){res.statusCode=400;res.end(e.status!=null?'Git 操作失敗，請檢查連線與登入，並查看後台視窗。':e.message)}
})
app.listen(48731,'127.0.0.1',()=>{
 console.log(url)
 if(process.argv.includes('--open'))require('node:child_process').execFile('explorer.exe',[url])
})

