const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync('dist/index.html','utf8'),data=JSON.parse(html.match(/<script id="vocabulary" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const script=html.split('<script>').at(-1).split('</script>')[0],prefix=script.split("\n$$('[data-view]').forEach")[0];
const ctx={document:{getElementById:()=>({textContent:JSON.stringify(data)})},localStorage:{getItem:()=>null},console,setTimeout,clearTimeout};vm.createContext(ctx);vm.runInContext(prefix,ctx);
const run=s=>vm.runInContext(s,ctx);let count=0;const check=(s,e)=>{assert.equal(run(s),e,s);count++};
check("normalize('ｶｲｼｬ')",'かいしゃ');check("normalize(' あ イ て ')",'あいて');
check("isCorrect('相手',BASE_WORDS[0])",true);check("isCorrect('あいて',BASE_WORDS[0])",true);check("isCorrect('アイテ',BASE_WORDS[0])",true);check("isCorrect('あいてする',BASE_WORDS[0])",false);check("isCorrect('客户',BASE_WORDS[0])",false);check("isCorrect('',BASE_WORDS[0])",false);check("isCorrect('あいで',BASE_WORDS[0])",false);
run('state.settings.allowKana=false');check("isCorrect('あいて',BASE_WORDS[0])",false);check("isCorrect('相手',BASE_WORDS[0])",true);run('state.settings.allowKana=true');
check("isCorrect('委託する',BASE_WORDS.find(w=>w.word==='委託'))",true);
ctx.testWord=data.find(w=>w.aliases?.length);check('isCorrect(testWord.aliases[0],testWord)',true);
ctx.backup={format:'kotoba-bjt-backup',version:1,data:{favorites:[data[0].id],notes:{[data[0].id]:'test'},edits:{},history:{}}};check('validateBackup(backup).favorites.length',1);
for(const expr of ['validateBackup({format:"wrong"})','validateBackup({...backup,data:{...backup.data,favorites:["missing"]}})','validateBackup({...backup,data:{...backup.data,session:{queue:["missing"],index:0,results:[]}}})']){assert.throws(()=>run(expr));count++}
assert.equal(data.length,1500);assert.equal(new Set(data.map(w=>w.id)).size,1500);assert.equal(new Set(data.map(w=>w.page)).size,27);for(const w of data)for(const k of ['word','kana','meaning'])assert(w[k].trim());
console.log(`${count} behavior checks passed; all 1500 records and 27 source pages validated.`);
