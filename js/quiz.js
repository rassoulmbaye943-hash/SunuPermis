/* SunuPermis — moteur de quiz thématique */
var SPQuiz = (function(){
  var state = { list: [], i: 0, score: 0, theme: 'tous', answered:false, best:0 };
  function isWo(){return typeof spGetLang==='function' && spGetLang()==='wo';}
  function qText(q){return isWo() && q.woQ ? q.woQ : q.q;}
  function qAnswers(q){return isWo() && q.woRep ? q.woRep : q.rep;}
  function qExplanation(q){return isWo() && q.woExp ? q.woExp : q.exp;}
  function shuffle(arr){var a=arr.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function scrollToQuiz(){var target=document.querySelector('#quizArea .quiz-card, #quizArea .quiz-progress');if(!target)return;var top=target.getBoundingClientRect().top+window.pageYOffset-105;window.scrollTo({top:Math.max(0,top),behavior:'smooth'});}
  function start(theme,count){
    state.theme=theme; var pool=theme==='tous'?QUIZ_BANK:QUIZ_BANK.filter(function(q){return q.theme===theme;});
    state.list=shuffle(pool).slice(0,count||pool.length); state.i=0; state.score=0; state.answered=false;
    if(!state.list.length){document.getElementById('quizArea').innerHTML='<div class="quiz-card center"><h3>Aucune question disponible</h3><p>Cette catégorie ne contient pas encore de questions.</p></div>';return;}
    render(true);
  }
  function render(shouldScroll){
    var shell=document.getElementById('quizArea'); if(state.i>=state.list.length){renderResult();return;}
    var q=state.list[state.i], answers=shuffle(qAnswers(q).map(function(r,idx){return {text:r,idx:idx};}));
    shell.innerHTML='<div class="quiz-progress"><div><strong>Question '+(state.i+1)+' / '+state.list.length+'</strong><span class="quiz-progress-label"> · '+state.score+' bonne'+(state.score>1?'s':'')+' réponse'+(state.score>1?'s':'')+'</span></div><span class="badge badge-accent">'+q.theme+'</span></div>'+
      '<div class="quiz-progress-line"><span style="width:'+Math.round(state.i/state.list.length*100)+'%"></span></div>'+
      '<div class="quiz-card">'+mediaFor(q)+'<div class="quiz-question-head"><span class="badge">Défi '+(state.i+1)+'</span><span class="quiz-status">Une seule réponse</span></div><h3 class="quiz-title" id="quizQuestionTitle" tabindex="-1">'+qText(q)+'</h3>'+
      '<ul class="answer-list">'+answers.map(function(a,i){return '<li><button type="button" data-idx="'+a.idx+'"><span class="answer-letter">'+String.fromCharCode(65+i)+'</span><span>'+a.text+'</span></button></li>';}).join('')+'</ul>'+
      '<div class="quiz-explain" id="quizExplain" aria-live="polite"></div>'+
      '<div class="quiz-nav"><button class="btn btn-outline btn-sm" id="quizQuit">Quitter</button><button class="btn btn-primary btn-sm" id="quizNext" style="display:none;">'+(state.i===state.list.length-1?'Voir le résultat':'Question suivante →')+'</button></div></div>';
    document.getElementById('quizQuit').addEventListener('click',function(){shell.innerHTML='<div class="quiz-card center"><h3>Quiz interrompu</h3><p>Tu peux reprendre un nouveau quiz en choisissant un thème.</p></div>';});
    shell.querySelectorAll('.answer-list button').forEach(function(button){button.addEventListener('click',function(){if(!button.disabled)answer(Number(button.dataset.idx));});});
    document.getElementById('quizNext').addEventListener('click',function(){if(!state.answered)return;state.i++;state.answered=false;render(true);});
    if(shouldScroll)requestAnimationFrame(function(){setTimeout(function(){scrollToQuiz();var title=document.getElementById('quizQuestionTitle');if(title){try{title.focus({preventScroll:true});}catch(e){title.focus();}}},40);});
  }
  function mediaFor(q){
    if(q.image)return '<figure class="quiz-media"><img src="'+q.image+'" alt="'+(q.imageAlt||'Panneau de signalisation à identifier')+'" loading="lazy"><figcaption>'+(isWo()?'Màndarga bii la war a ràññee.':'Observe le panneau et choisis son nom exact.')+'</figcaption></figure>';
    var text=(q.q||'').toLowerCase(),image='';
    if(q.theme==='panneaux'){if(text.indexOf('stop')!==-1)image='assets/panneaux/pdf-145.png';else if(text.indexOf('cédez')!==-1)image='assets/panneaux/pdf-143.png';else if(text.indexOf('losange')!==-1)image='assets/panneaux/pdf-146.png';else if(text.indexOf('chaussée glissante')!==-1)image='assets/panneaux/pdf-172.png';}
    if(image)return '<figure class="quiz-media"><img src="'+image+'" alt="Illustration du panneau associé à la question" loading="lazy"><figcaption>Illustration issue de la banque de panneaux du PDF fourni.</figcaption></figure>';
    return '';
  }
  function answer(idx){
    if(state.answered)return; state.answered=true; var q=state.list[state.i],shell=document.getElementById('quizArea');
    shell.querySelectorAll('.answer-list button').forEach(function(b){b.disabled=true;if(+b.dataset.idx===q.correct)b.classList.add('correct');else if(+b.dataset.idx===idx)b.classList.add('incorrect');});
    if(idx===q.correct)state.score++;
    var exp=document.getElementById('quizExplain');exp.innerHTML='<strong>'+ (idx===q.correct?'Bonne réponse.':'Réponse à revoir.')+'</strong> '+qExplanation(q)+(q.verified?' <span class="badge badge-verified">Vérifié</span>':' <span class="badge badge-accent">À confirmer</span>');exp.classList.add('show');
    var next=document.getElementById('quizNext');next.style.display='inline-flex';
  }
  function renderResult(){
    var shell=document.getElementById('quizArea'),total=state.list.length,pct=total?Math.round(state.score/total*100):0;
    if(window.SPProgress)SPProgress.addQuizScore(state.theme,state.score,total);
    var message=pct>=80?'Très bon rythme : consolide les questions encore hésitantes.':pct>=60?'Bonne base : revois les explications puis refais un quiz.':'Reprends les notions du thème avant de retenter l’exercice.';
    shell.innerHTML='<div class="quiz-card center quiz-result"><span class="badge badge-accent">Quiz terminé</span><h3>Ton résultat</h3>'+(window.spScoreRing?spScoreRing(pct,150):'')+'<p class="result-score">'+state.score+' / '+total+' · '+pct+' %</p><p>'+message+'</p><div class="hero-ctas center" style="justify-content:center"><button class="btn btn-primary" id="quizRestart">Recommencer</button><a href="examen.html" class="btn btn-outline">Passer à l’examen blanc</a></div></div>';
    if(window.spAnimateScoreRing)spAnimateScoreRing(shell);
    document.getElementById('quizRestart').addEventListener('click',function(){start(state.theme,state.list.length);});
  }
  function startSignQuiz(count){
    if(typeof PANNEAUX==='undefined'||!PANNEAUX.length){start('panneaux',count||10);return;}
    var bank=PANNEAUX.filter(function(p){return p.image&&p.nom&&p.nom.trim();});
    var chosen=shuffle(bank).slice(0,Math.min(count||10,bank.length));
    var questions=chosen.map(function(p){
      var others=shuffle(bank.filter(function(x){return x.id!==p.id&&x.nom!==p.nom;})).slice(0,3);
      var options=shuffle([p].concat(others));
      return {theme:'panneaux',q:'Quel est le nom de ce panneau ?',woQ:'Lan mooy turu màndarga bii?',image:p.image,imageAlt:'Panneau '+p.code,rep:options.map(function(x){return x.nom;}),correct:options.findIndex(function(x){return x.id===p.id;}),exp:'Ce panneau porte le nom : '+p.nom,woExp:'Turu màndarga bii mooy: '+(p.woNom||p.nom),verified:!!p.verified,source:'pdf-signaux-routiers'};
    });
    state.theme='panneaux';state.list=questions;state.i=0;state.score=0;state.answered=false;render(true);
  }
  var lastRenderedLang = isWo() ? 'wo' : 'fr';
  function refresh(){
    var currentLang = isWo() ? 'wo' : 'fr';
    // L'observateur i18n déclenche aussi cet événement après de simples
    // changements du DOM (clic, classes, explication). Ne reconstruire le
    // quiz que si la langue a réellement changé, sinon les réponses se
    // mélangent à nouveau et l'utilisateur perd son clic.
    if(currentLang === lastRenderedLang) return;
    lastRenderedLang = currentLang;
    if(state.list.length) render(false);
  }
  document.addEventListener('sp:language-changed', refresh);
  return {start:start, startSignQuiz:startSignQuiz, refresh:refresh};
})();
