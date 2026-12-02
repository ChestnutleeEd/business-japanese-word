const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('node:path');
const html=fs.readFileSync('index.html','utf8'),data=JSON.parse(html.match(/<script id="vocabulary" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const script=html.match(/<script id="dictation-script">([\s\S]*?)<\/script>/)[1],prefix=script.split("\n$$('[data-view]').forEach")[0];
const ctx={document:{getElementById:()=>({textContent:JSON.stringify(data)})},localStorage:{getItem:()=>null},console,setTimeout,clearTimeout};vm.createContext(ctx);vm.runInContext(prefix,ctx);
const run=s=>vm.runInContext(s,ctx);let count=0;const check=(s,e)=>{assert.equal(run(s),e,s);count++};
check("normalize('ｶｲｼｬ')",'かいしゃ');check("normalize(' あ イ て ')",'あいて');
check("isCorrect('相手',BASE_WORDS[0])",true);check("isCorrect('あいて',BASE_WORDS[0])",true);check("isCorrect('アイテ',BASE_WORDS[0])",true);check("isCorrect('あいてする',BASE_WORDS[0])",false);check("isCorrect('客户',BASE_WORDS[0])",false);check("isCorrect('',BASE_WORDS[0])",false);check("isCorrect('あいで',BASE_WORDS[0])",false);
run('state.settings.allowKana=false');check("isCorrect('あいて',BASE_WORDS[0])",false);check("isCorrect('相手',BASE_WORDS[0])",true);run('state.settings.allowKana=true');
check("isCorrect('委託する',BASE_WORDS.find(w=>w.word==='委託'))",true);
ctx.testWord=data.find(w=>w.aliases?.length);check('isCorrect(testWord.aliases[0],testWord)',true);
ctx.backup={format:'kotoba-bjt-backup',version:1,data:{favorites:[data[0].id],notes:{[data[0].id]:'test'},edits:{},history:{}}};check('validateBackup(backup).favorites.length',1);
check('validateBackup({...backup,data:{...backup.data,recognitionMistakes:[BASE_WORDS[0].id]}}).recognitionMistakes[0]',data[0].id);
for(const expr of ['validateBackup({format:"wrong"})','validateBackup({...backup,data:{...backup.data,favorites:["missing"]}})','validateBackup({...backup,data:{...backup.data,session:{queue:["missing"],index:0,results:[]}}})']){assert.throws(()=>run(expr));count++}
for(const malformed of [
  '{...backup.data,settings:{rate:"0.85"}}',
  '{...backup.data,history:{[BASE_WORDS[0].id]:null}}',
  '{...backup.data,session:{queue:[BASE_WORDS[0].id],index:0,results:[],revealed:true}}',
  '{...backup.data,session:{queue:[],index:0,results:[null]}}',
  '{...backup.data,edits:{[BASE_WORDS[0].id]:{word:"",kana:"あ",meaning:"字"}}}',
]){
  assert.throws(()=>run(`validateBackup({...backup,data:${malformed}})`));
  count++;
}
assert.throws(()=>run('validateBackup({...backup,data:{...backup.data,recognitionMistakes:["missing"]}})'));count++;
check('validateBackup({...backup,data:{...backup.data,recognitionSchedule:{[BASE_WORDS[0].id]:{step:1,dueDay:20000,updatedAt:100}}}}).recognitionSchedule[BASE_WORDS[0].id].step',1);
check('validateBackup({...backup,data:{...backup.data,familiar:[BASE_WORDS[0].id]}}).familiar[0]',data[0].id);
assert.throws(()=>run('validateBackup({...backup,data:{...backup.data,familiar:["missing"]}})'));count++;
run('setFamiliarIds([BASE_WORDS[0].id, BASE_WORDS[0].id])');
check('familiarIds.size',1);
check('filteredDictationQueue(BASE_WORDS.slice(0,2).map(word=>word.id),0,false).join()',data[1].id);
check('filteredDictationQueue(BASE_WORDS.slice(0,2).map(word=>word.id),0,true).length',2);
check('(() => { const duplicate=[...familiarCanonical].find(([id, canonical])=>id!==canonical); setFamiliarIds([duplicate[0]]); return isFamiliar(duplicate[1]); })()',true);
assert.throws(()=>run('validateBackup({...backup,data:{...backup.data,recognitionSchedule:{[BASE_WORDS[0].id]:{step:-1,dueDay:20000,updatedAt:100}}}})'));count++;
run('state.recognitionSchedule[BASE_WORDS[0].id]={step:2,dueDay:20002,updatedAt:200};mergeRecognitionProgress({recognitionSchedule:{[BASE_WORDS[0].id]:{step:1,dueDay:20000,updatedAt:100}}})');
check('state.recognitionSchedule[BASE_WORDS[0].id].step',2);
let serialized=null;
const favoriteEvents=[];
ctx.localStorage={getItem:()=>serialized,setItem:(key,value)=>{
  assert.equal(key,'kotoba-bjt-v1');
  serialized=value;
}};
ctx.window={dispatchEvent:event=>favoriteEvents.push(event.type)};
ctx.Event=Event;
run('state.favorites=[BASE_WORDS[1].id];state.notes[BASE_WORDS[1].id]="existing note";save()');
const beforeFavorite=JSON.parse(serialized);
run('toggleFavorite(BASE_WORDS[0].id)');
assert.deepEqual(JSON.parse(serialized),{...beforeFavorite,favorites:[data[1].id,data[0].id]});
run('toggleFavorite(BASE_WORDS[0].id);toggleFavorite("missing")');
assert.deepEqual(JSON.parse(serialized),beforeFavorite);
assert.deepEqual(favoriteEvents,['favorites-changed','favorites-changed']);
count+=3;
assert.equal(data.length,1500);assert.equal(new Set(data.map(w=>w.id)).size,1500);assert.equal(new Set(data.map(w=>w.page)).size,27);for(const w of data)for(const k of ['word','kana','meaning'])assert(w[k].trim());
console.log(`${count} behavior checks passed; all 1500 records and 27 source pages validated.`);

const web = fs.readFileSync('dist/index.html', 'utf8');
assert.equal(web.replace(/(?:<(?:link rel="(?:manifest|apple-touch-icon|icon)"|meta name="apple-mobile-web-app)[^>]*>\n)+/g,'\n')
  .replace(/<script id="pwa-script"[^>]*>[\s\S]*?<\/script>/,'')
  .replace(/\.webp\?v=[a-f0-9]+/g,'.webp'), html.replace('data-source-pdf="dist/source.pdf"', 'data-source-pdf="source.pdf"')
  .replaceAll("url('dist/assets/", "url('assets/"));
const manifest = JSON.parse(fs.readFileSync('dist/manifest.webmanifest', 'utf8'));
const scope = 'https://example.com/business-japanese-word/';
assert.equal(manifest.display,'standalone');
for(const key of ['id','scope','start_url'])assert.equal(new URL(manifest[key],scope).href,scope);
assert(manifest.icons.some(icon=>icon.purpose==='maskable'));
for(const icon of [...manifest.icons,{src:'assets/apple-touch-icon.png',sizes:'180x180'}]){
  const png=fs.readFileSync('dist/'+icon.src);
  const size=Number(icon.sizes.split('x')[0]);
  assert.equal(png.readUInt32BE(16),size);
  assert.equal(png.readUInt32BE(20),size);
}
const worker=fs.readFileSync('dist/sw.js','utf8');
const core=JSON.parse(worker.match(/const CORE = (\{[\s\S]*?\});/)[1]);
const {createHash}=require('crypto');
for(const [url,integrity] of Object.entries(core)){
  const hash=createHash('sha256').update(fs.readFileSync('dist/'+url.split('?')[0])).digest('base64');
  assert.equal(integrity,'sha256-'+hash,url);
}
assert(!Object.hasOwn(core,'source.pdf'));
assert.equal(worker.match(/const VERSION = '([a-f0-9]+)'/)[1],web.match(/data-release="([a-f0-9]+)"/)[1]);
const publicFiles = [...Object.keys(core).map(url => url.split('?')[0]), 'source.pdf', 'sw.js', 'vocab.json'];
const distEntries = fs.readdirSync('dist', {recursive:true, withFileTypes:true});
assert(distEntries.every(entry => entry.isFile() || entry.isDirectory()), 'dist must contain only regular files and directories');
const actualFiles = distEntries.filter(entry => entry.isFile()).map(entry =>
  path.relative('dist', path.join(entry.parentPath, entry.name)).split(path.sep).join('/')
);
assert.deepEqual(actualFiles.sort(), publicFiles.sort(), 'Review the public file list before adding files to dist');
console.log(`Pages inventory checked for ${actualFiles.length} public files.`);
assert(fs.existsSync('dist/assets/learning-desk.webp'));
assert(fs.existsSync('dist/assets/review-flashcards.webp'));
assert.match(html, /data-view="practice">听写练习<\/button>/);
assert.match(html, /<section id="practice" hidden>/);
assert.match(html, /data-view="home" aria-current="page"/);
assert.match(html, /<section id="recognition-panel" hidden>/);
assert.match(html, /<button type="button"[^>]*id="recognition-favorite"[^>]*aria-pressed="false"/);
assert.deepEqual(data, JSON.parse(fs.readFileSync('dist/vocab.json', 'utf8')));

const recognitionLogic = html.split('<script>').at(-1).split('\nconst ROUND_SIZE')[0].replace(/\r?\n\{\r?\n/, '\n');
const studyContent = html.match(/<script id="study-content" type="application\/json">([\s\S]*?)<\/script>/)[1];
vm.runInContext(`${recognitionLogic}
  const firstReview = nextReview(null, true, 20000, 100);
  assert.equal(firstReview.dueDay, 20001);
  assert.equal(nextReview(firstReview, true, 20000, 200), firstReview);
  const secondReview = nextReview(firstReview, true, 20001, 200);
  assert.equal(secondReview.dueDay, 20003);
  const missed = nextReview(secondReview, false, 20003, 300);
  assert.equal(missed.dueDay, 20003);
  assert.equal(nextReview(missed, true, 20003, 400).dueDay, 20004);
  const payment = wordsById.get('bjt-227-013');
  const approval = wordsById.get('bjt-227-014');
  const filtered = makeQuestion(payment, new Set([approval.id]));
  assert(!filtered.wordOptions.includes(approval));
  assert(!filtered.meanings.includes(approval.meaning));
  assert.equal(filtered.context, '');
  const onlyPayment = makeQuestion(payment, new Set(questionPool.filter(entry => entry !== payment).map(entry => entry.id)));
  assert.equal(onlyPayment.wordOptions.length, 1);
  assert.equal(onlyPayment.meanings.length, 1);
  const duplicate = vocabulary.find(entry => canonicalById.get(entry.id).id !== entry.id);
  const canonical = canonicalById.get(duplicate.id);
  const studied = studiedWordTimes({[canonical.id]: {updatedAt: 100}}, {
    [duplicate.id]: {attempts: 1, last: 200}, [vocabulary[0].id]: {attempts: 0},
  }, [canonical.id, vocabulary[1].id, 'unknown']);
  assert.equal(studied.size, 2);
  assert.equal(studied.get(canonical.id), 200);
  assert.equal(studied.get(vocabulary[1].id), 0);
  assert(!studied.has(vocabulary[0].id));
  for (const [id, example] of Object.entries(studyContent)) {
    assert(wordsById.has(id), id);
    for (const field of ['scene', 'collocation', 'ja', 'zh']) assert(example[field].trim(), id);
    if (example.printedPage) assert.equal(example.printedPage, wordsById.get(id).page - 8);
  }
  for (const entry of questionPool) {
    const question = makeQuestion(entry);
    const spellings = question.wordOptions.map(option => option.word);
    for (const [options, answer] of [[spellings, entry.word], [question.meanings, entry.meaning]]) {
      assert.equal(options.length, 4, entry.id);
      assert.equal(new Set(options).size, 4, entry.id);
      assert(options.includes(answer), entry.id);
    }
    for (const option of question.wordOptions) {
      assert.equal(option, wordsById.get(option.id));
      assert(option.kana.trim(), option.id);
      if (studyContent[entry.id]) assert(studyContent[option.id], option.id);
    }
    assert.equal(question.wordOptions.find(option => option.word === entry.word), entry);
    const reading = readingKey(entry.kana);
    const offered = lexicon.filter(item => item.reading === reading && item.entry.word !== entry.word &&
      spellings.includes(item.entry.word));
    if (question.context) {
      assert.equal(offered.length, 1, entry.id);
      assert(question.wordOptions.includes(offered[0].entry), entry.id);
      assert(question.meanings.includes(offered[0].entry.meaning), entry.id);
      assert(question.context.includes('＿＿'), entry.id);
    } else {
      assert.equal(offered.length, 0, entry.id);
    }
  }
  console.log(\`Recognition checked for \${questionPool.length} distinct questions and \${homophones.size} context prompts.\`);
`, vm.createContext({document: {getElementById: id => id === 'study-content' ? {textContent: studyContent} : ctx.document.getElementById(id)}, assert, console}));
