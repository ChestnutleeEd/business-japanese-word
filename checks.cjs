const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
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
assert.throws(()=>run('validateBackup({...backup,data:{...backup.data,recognitionMistakes:["missing"]}})'));count++;
check('validateBackup({...backup,data:{...backup.data,recognitionSchedule:{[BASE_WORDS[0].id]:{step:1,dueDay:20000,updatedAt:100}}}}).recognitionSchedule[BASE_WORDS[0].id].step',1);
assert.throws(()=>run('validateBackup({...backup,data:{...backup.data,recognitionSchedule:{[BASE_WORDS[0].id]:{step:-1,dueDay:20000,updatedAt:100}}}})'));count++;
run('state.recognitionSchedule[BASE_WORDS[0].id]={step:2,dueDay:20002,updatedAt:200};mergeRecognitionProgress({recognitionSchedule:{[BASE_WORDS[0].id]:{step:1,dueDay:20000,updatedAt:100}}})');
check('state.recognitionSchedule[BASE_WORDS[0].id].step',2);
assert.equal(data.length,1500);assert.equal(new Set(data.map(w=>w.id)).size,1500);assert.equal(new Set(data.map(w=>w.page)).size,27);for(const w of data)for(const k of ['word','kana','meaning'])assert(w[k].trim());
console.log(`${count} behavior checks passed; all 1500 records and 27 source pages validated.`);

const web = fs.readFileSync('dist/index.html', 'utf8');
assert.equal(web, html.replace('data-source-pdf="dist/source.pdf"', 'data-source-pdf="source.pdf"'));
assert.match(html, /data-view="practice">听写练习<\/button>/);
assert.match(html, /<section id="practice" hidden>/);
assert.match(html, /data-view="home" aria-current="page"/);
assert.match(html, /<section id="recognition-panel" hidden>/);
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
