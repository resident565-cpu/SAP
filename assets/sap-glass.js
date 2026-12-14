/* САП — общий скрипт внутренних страниц: шторка меню, «туман» и плавный подъём карточек, появление, фильтр блога. */
(function(){
  'use strict';
  var d=document, root=d.documentElement;
  root.classList.add('js');

  /* Шторка меню */
  var btn=d.getElementById('sapBurgerBtn'), nav=d.getElementById('sapMobileNav'), bd=d.getElementById('sapNavBackdrop');
  var mq=window.matchMedia('(max-width: 1024px)');
  function setNav(open){
    if(!btn||!nav) return;
    btn.classList.toggle('active',open); nav.classList.toggle('active',open);
    if(bd) bd.classList.toggle('active',open);
    btn.setAttribute('aria-expanded',open?'true':'false');
    btn.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');
    nav.inert=mq.matches?!open:false;
    d.body.classList.toggle('nav-open',open); d.body.style.overflow=open?'hidden':'';
    if(open) requestAnimationFrame(layoutDrawer);
  }
  function sync(){ if(!nav) return; if(mq.matches){nav.inert=!nav.classList.contains('active');} else {setNav(false); nav.inert=false;} }

  /* Геометрия шторки: измеряем логотип в исходном (закрытом) положении,
     чтобы анимация translateX не влияла на повторные расчёты. */
  var navRoot=d.documentElement, navShift=0, drawerMetrics=null;
  function measureDrawerBase(){
    if(window.innerWidth>600){ drawerMetrics=null; return; }
    var svg=d.querySelector('.header-logo-svg');
    var txt=d.querySelector('.logo-text');
    if(!svg||!txt) return;
    var oldTransform=txt.style.transform;
    var oldTransition=txt.style.transition;
    txt.style.transition='none';
    txt.style.transform='none';
    var emblemRight=svg.getBoundingClientRect().right;
    var textLeft=txt.getBoundingClientRect().left;
    txt.style.transform=oldTransform;
    txt.style.transition=oldTransition;
    var edge=(emblemRight+textLeft)/2;
    var width=Math.round(Math.min(304,Math.max(224,window.innerWidth-edge))*0.95);
    drawerMetrics={width:Math.round(width),textLeft:textLeft};
  }
  function layoutDrawer(){
    if(window.innerWidth>600){
      navRoot.style.removeProperty('--nav-w');
      navRoot.style.removeProperty('--logo-shift');
      navShift=0; drawerMetrics=null;
      return;
    }
    if(!drawerMetrics) measureDrawerBase();
    if(!drawerMetrics) return;
    var width=drawerMetrics.width;
    /* Одинаковая геометрия на всех внутренних страницах; без локальной
       поправки блога, которая давала расхождение с главной. */
    navShift=Math.max(0,Math.round((window.innerWidth-width)+18-drawerMetrics.textLeft));
    navRoot.style.setProperty('--nav-w',width+'px');
    navRoot.style.setProperty('--logo-shift',navShift+'px');
  }
  function refreshDrawer(){ drawerMetrics=null; layoutDrawer(); }
  window.addEventListener('resize',refreshDrawer);
  window.addEventListener('orientationchange',refreshDrawer);
  window.addEventListener('load',refreshDrawer);
  if(d.fonts&&d.fonts.ready) d.fonts.ready.then(refreshDrawer);

  if(btn&&nav){
    sync(); mq.addEventListener?mq.addEventListener('change',sync):mq.addListener(sync);
    btn.addEventListener('click',function(){setNav(!nav.classList.contains('active'));});
    if(bd) bd.addEventListener('click',function(){setNav(false);});
    nav.addEventListener('click',function(e){ if(e.target.closest('a')) setNav(false); });
    d.addEventListener('keydown',function(e){ if(e.key==='Escape'&&nav.classList.contains('active')){setNav(false);btn.focus();} });
  }

  /* Туман и плавный подъём/опускание стеклянных карточек (как на главной) */
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduce){
    var LIFT=7;
    d.querySelectorAll('.glass.fog').forEach(function(card){
      var fogTimer=0, fogLeave=null, hover=false, focused=false, touchActive=false, touchPointerId=null;
      function inStableRect(x,y){
        var r=card.getBoundingClientRect();
        return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom+LIFT;
      }
      function stopWatch(){d.removeEventListener('pointermove',onDocMove);}
      function onDocMove(e){
        if(e.pointerType==='touch') return;
        if(inStableRect(e.clientX,e.clientY)) return;
        stopWatch(); hover=false; render();
      }
      function render(){
        if(hover||focused||touchActive){
          if(fogLeave){fogLeave(false);}
          card.classList.add('is-lift','fog-run');
        } else {
          card.classList.remove('is-lift');
          if(!fogLeave&&card.classList.contains('fog-run')){
            var done={b:false,o:false};
            var finish=function(removeRun){
              card.removeEventListener('animationiteration',onIt);
              clearTimeout(fogTimer);
              card.classList.remove('fog-end-b','fog-end-o');
              if(removeRun!==false) card.classList.remove('fog-run');
              fogLeave=null;
            };
            var onIt=function(e){
              if(e.target!==card) return;
              if(e.pseudoElement==='::before'){done.b=true;card.classList.add('fog-end-b');}
              else if(e.pseudoElement==='::after'){done.o=true;card.classList.add('fog-end-o');}
              if(done.b&&done.o) finish(true);
            };
            fogLeave=finish;
            card.addEventListener('animationiteration',onIt);
            fogTimer=setTimeout(function(){finish(true);},6500);
          }
        }
      }
      card.addEventListener('pointerenter',function(e){
        if(e.pointerType==='touch') return;
        stopWatch(); hover=true; render();
      });
      card.addEventListener('pointerleave',function(e){
        if(e.pointerType==='touch') return;
        if(hover&&inStableRect(e.clientX,e.clientY)){
          d.addEventListener('pointermove',onDocMove);
          return;
        }
        stopWatch(); hover=false; render();
      });
      /* На сенсорных экранах нет hover: включаем тот же объёмный отклик
         только на время реального нажатия, не реагируя на прокрутку страницы. */
      card.addEventListener('pointerdown',function(e){
        if(e.pointerType!=='touch'||e.isPrimary===false) return;
        touchActive=true; touchPointerId=e.pointerId; render();
      },{passive:true});
      function endTouch(e){
        if(!touchActive) return;
        if(e&&touchPointerId!==null&&e.pointerId!==undefined&&e.pointerId!==touchPointerId) return;
        touchActive=false; touchPointerId=null; render();
      }
      card.addEventListener('pointerup',endTouch,{passive:true});
      card.addEventListener('pointercancel',endTouch,{passive:true});
      card.addEventListener('lostpointercapture',endTouch,{passive:true});
      card.addEventListener('focusin',function(){if(touchActive) return;focused=true;render();});
      card.addEventListener('focusout',function(){focused=false;render();});
    });
  }

  /* Появление при прокрутке */
  var items=d.querySelectorAll('.reveal');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.08});
    var blogGrid=d.querySelector('.blog-grid');
    if(blogGrid){
      var cols=getComputedStyle(blogGrid).gridTemplateColumns.split(' ').length;
      blogGrid.querySelectorAll(':scope > .reveal').forEach(function(el,i){el.style.transitionDelay=((i%Math.max(1,cols))*.09)+'s';});
    }
    items.forEach(function(el){io.observe(el);});
  } else items.forEach(function(el){el.classList.add('visible');});

  /* Фильтр по рубрикам в каталоге */
  var filter=d.querySelector('[data-blog-filter]');
  if(filter){
    filter.addEventListener('click',function(e){
      var b=e.target.closest('button[data-cat]'); if(!b) return;
      filter.querySelectorAll('button').forEach(function(x){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b?'true':'false');});
      var c=b.getAttribute('data-cat');
      d.querySelectorAll('.blog-card[data-cat]').forEach(function(card){var cc=card.getAttribute('data-cat')||'';var g=cc.indexOf('Запчасти')===0?'Спецтехника':(/^(Масла|Смазки)/.test(cc)?'Масла и смазки':cc);card.hidden=!(c==='all'||cc===c||g===c||g.indexOf(c)===0);});
    });
  }

  /* Мессенджеры (как на главной) */
  var msgBtn=d.getElementById('sapMessengersBtn'), msgList=d.getElementById('sapMessengersList');
  if(msgBtn&&msgList){
    var setMessengers=function(open){
      msgList.classList.toggle('active',open);
      msgList.inert=!open;
      msgBtn.classList.toggle('is-open',open);
      msgBtn.setAttribute('aria-expanded',open?'true':'false');
      msgBtn.setAttribute('aria-label',open?'Закрыть мессенджеры':'Открыть мессенджеры');
    };
    msgBtn.addEventListener('click',function(){setMessengers(!msgList.classList.contains('active'));});

    var msgScrollMq=window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)');
    var msgScrollTimer=0;
    window.addEventListener('scroll',function(){
      if(!msgScrollMq.matches) return;
      if(!d.body.classList.contains('is-scrolling')){
        d.body.classList.add('is-scrolling');
        if(msgList.classList.contains('active')) setMessengers(false);
      }
      clearTimeout(msgScrollTimer);
      msgScrollTimer=setTimeout(function(){d.body.classList.remove('is-scrolling');},250);
    },{passive:true});

    var footerLegal=d.querySelector('.footer-legal');
    if('IntersectionObserver' in window&&footerLegal){
      var zoneIo=new IntersectionObserver(function(es){
        var hide=es.some(function(en){return en.isIntersecting;});
        d.body.classList.toggle('messengers-hidden',hide);
        if(hide&&msgList.classList.contains('active')) setMessengers(false);
      },{rootMargin:'0px 0px -60px 0px'});
      zoneIo.observe(footerLegal);
    }

    d.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&msgList.classList.contains('active')){setMessengers(false);msgBtn.focus();}
    });
    d.addEventListener('click',function(e){
      if(msgList.classList.contains('active')&&!msgList.contains(e.target)&&!msgBtn.contains(e.target)) setMessengers(false);
    });
    msgList.addEventListener('click',function(e){
      if(!e.target.closest('.messenger-btn')) return;
      setMessengers(false);
      if(e.detail===0) msgBtn.focus();
    });
  }
})();

/* TOC + FAQ accordion */
(function(){
  var d=document;
  function slug(t,i){return 'sec-'+(i+1)+'-'+t.toLowerCase().replace(/[^a-zа-яё0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,40);}
  var tocs=d.querySelectorAll('[data-article-toc]');
  var body=d.querySelector('.article-body');
  if(tocs.length&&body){
    var hs=[].slice.call(body.querySelectorAll('h2')).filter(function(h){return !h.closest('[data-toc-skip]');});
    if(hs.length){
      var links=[];
      hs.forEach(function(h,i){if(!h.id)h.id=slug(h.textContent,i);});
      tocs.forEach(function(toc){
        var ol=d.createElement('ol');
        hs.forEach(function(h){var li=d.createElement('li'),a=d.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;li.appendChild(a);ol.appendChild(li);links.push(a);});
        toc.appendChild(ol);
      });
      var activeId=null;
      var setActive=function(id){
        if(!id)return;
        activeId=id;
        links.forEach(function(a){
          var on=a.getAttribute('href')==='#'+id;
          a.classList.toggle('is-active',on);
          if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
          if(on){
            var list=a.closest('ol');
            if(list){
              /* Compare viewport rectangles rather than offsetTop: the list may
                 sit inside several wrappers and have its own scroll container. */
              var listRect=list.getBoundingClientRect();
              var linkRect=a.getBoundingClientRect();
              var safeTop=listRect.top+8;
              var safeBottom=listRect.bottom-8;
              if(linkRect.top<safeTop){
                list.scrollTop-=safeTop-linkRect.top;
              }else if(linkRect.bottom>safeBottom){
                list.scrollTop+=linkRect.bottom-safeBottom;
              }
            }
          }
        });
      };
      var updateActive=function(){
        var line=window.innerHeight*0.35,cur=hs[0].id;
        for(var i=0;i<hs.length;i++){
          if(hs[i].getBoundingClientRect().top<line)cur=hs[i].id;
          else break;
        }
        setActive(cur);
      };
      var ticking=false;
      var scheduleUpdate=function(){
        if(ticking)return;
        ticking=true;
        window.requestAnimationFrame(function(){ticking=false;updateActive();});
      };
      window.addEventListener('scroll',scheduleUpdate,{passive:true});
      window.addEventListener('resize',scheduleUpdate,{passive:true});
      updateActive();
    }
  }
  d.querySelectorAll('.faq-q').forEach(function(btn){
    var panel=d.getElementById(btn.getAttribute('aria-controls'));
    if(!panel) return;
    btn.addEventListener('click',function(){
      var open=btn.getAttribute('aria-expanded')==='true';
      btn.setAttribute('aria-expanded',open?'false':'true');
      panel.hidden=open;
      var item=btn.closest('.faq-item'); if(item) item.classList.toggle('is-open',!open);
    });
  });
  d.querySelectorAll('form[data-quick-request]').forEach(function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var g=function(n){var el=f.elements[n];return el?el.value.trim():'';};
      var text='Техника: '+g('machine')+'\nНомер / маркировка: '+g('part')+'\nТелефон: '+g('phone')+'\nСтраница: '+location.href;
      location.href='mailto:sales@specagropartner.ru?subject='+encodeURIComponent('Заявка на подбор: '+d.title)+'&body='+encodeURIComponent(text);
    });
  });
})();
